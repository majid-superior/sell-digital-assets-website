// src/services/v1/assetService.ts
import { apiClient } from "@/services/api.ts";
import { resolveStorageUrl, resolveMediaUrl } from "@/utils/media.ts";
import type {
  DigitalAsset,
  AssetListResponse,
  AssetStatus,
  UploadIntentRequest,
  UploadIntentResponse,
  MultipartUploadPartTarget,
  CompletedMultipartPart,
  CompleteMultipartPayload,
  PublishAssetPayload,
  CompleteAssetUpdatePayload,
} from "@/types/asset.ts";
import type {
  SellerStorefrontConfig,
  UpdateStorefrontPayload,
} from "@/features/seller-dashboard/types.ts";
import type { PublicSellerStorefront } from "@/features/public-catalog/types.ts";

export const MULTIPART_THRESHOLD_BYTES = 100 * 1024 * 1024; // 100 MB
export const MIN_MULTIPART_CHUNK_BYTES = 10 * 1024 * 1024; // 10 MB
export const DEFAULT_MULTIPART_CHUNK_BYTES = 20 * 1024 * 1024; // 20 MB
export const MAX_MULTIPART_CHUNK_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_CONCURRENT_MULTIPART_UPLOADS = 3;

export interface AssetFilterParams {
  category?: number | string;
  categorySlug?: string;
  search?: string;
  q?: string;
  priceMin?: number;
  priceMax?: number;
  sort?: "popular" | "newest" | "price_asc" | "price_desc";
  limit?: number;
  page?: number;
  tags?: string[];
}

export interface SellerAssetQueryParams {
  status?: AssetStatus;
  search?: string;
  page?: number;
  limit?: number;
}

export interface SellerAssetStats {
  totalAssets: number;
  publishedAssets: number;
  pendingAssets?: number;
  needsUpdateAssets?: number;
  rejectedAssets?: number;
  draftAssets: number;
  archivedAssets: number;
  totalViews: number;
  totalDownloads: number;
}

export interface SellerAssetListResponse {
  items: DigitalAsset[];
  stats?: SellerAssetStats;
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface PublicLicenseTier {
  tier_type: "personal" | "commercial" | "extended";
  name: string;
  default_price: number;
  description: string | null;
  license_terms_summary: string;
  max_activations: number;
  display_order: number;
}

export interface FeaturedCreator {
  id: string;
  sellerId: string;
  url: string;
  title: string;
  description: string;
  bannerUrl: string | null;
  creatorName: string;
  publishedAssetCount: number;
  totalDownloads: number;
}

export interface MarketplaceStats {
  publishedAssets: number;
  activeCreators: number;
  totalDownloads: number;
  activeCategories: number;
}

export interface CategoryTaxonomyNode {
  id: number;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  parentId?: number | null;
  children?: CategoryTaxonomyNode[];
  assetCount?: number;
}

export interface DirectUploadResult {
  etag?: string;
}

export interface MultipartUploadOptions {
  assetId: string;
  uploadId: string;
  file: File | Blob;
  multipartUrls: Array<string | MultipartUploadPartTarget>;
  chunkSizeBytes?: number;
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

export interface PreviewUploadIntentRequest {
  fileName: string;
  mimeType: string;
  fileSize: number;
  previewType: "thumbnail" | "screenshot";
}

export interface PreviewUploadIntentResponse {
  presignedUrl: string;
  storageKey: string;
  publicUrl?: string;
}

interface ApiResponseEnvelope<T> {
  success: boolean;
  data: T;
  message?: string;
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  stats?: SellerAssetStats;
}

function unwrapEnvelope<T>(res: ApiResponseEnvelope<T> | T): T {
  if (res && typeof res === "object" && "data" in res && res.data !== undefined) {
    return res.data;
  }
  return res as T;
}

function clampMultipartChunkSize(bytes?: number): number {
  const target = bytes ?? DEFAULT_MULTIPART_CHUNK_BYTES;
  return Math.min(
    MAX_MULTIPART_CHUNK_BYTES,
    Math.max(MIN_MULTIPART_CHUNK_BYTES, target)
  );
}

function extractStorageErrorMessage(xhr: XMLHttpRequest): string {
  const text = xhr.responseText?.trim();
  if (text) {
    try {
      const parsed = JSON.parse(text) as Record<string, unknown>;
      if (typeof parsed.message === "string" && parsed.message.trim()) {
        return parsed.message.trim();
      }
      if (typeof parsed.error === "string" && parsed.error.trim()) {
        return parsed.error.trim();
      }
    } catch {
      // Response is XML or plain text from S3/R2
    }

    const xmlMatch = text.match(/<Message>([^<]+)<\/Message>/i);
    if (xmlMatch?.[1]) {
      return xmlMatch[1].trim();
    }
  }

  switch (xhr.status) {
    case 413:
      return "The file exceeds the maximum allowed storage size limit. Please compress the file or choose a smaller package.";
    case 400:
      return "The storage server rejected the upload request. Please verify the file format and try again.";
    case 401:
      return "Your session has expired. Please sign in again to upload files.";
    case 403:
      return "The secure upload link expired or is no longer valid. Please retry the upload.";
    case 404:
      return "The storage upload destination could not be found. Please retry the upload.";
    case 415:
      return "This file format is not supported by the storage server.";
    case 429:
      return "Too many concurrent upload requests. Please wait a moment and retry.";
    case 500:
    case 502:
    case 503:
    case 504:
      return "The storage server encountered a temporary issue. Please retry your upload in a few moments.";
    default:
      return "File upload could not be completed by the storage server. Please check your connection and try again.";
  }
}

class AssetService {
  /**
   * Fetch paginated and filtered digital asset catalog for public discovery.
   */
  async getAssets(params?: AssetFilterParams): Promise<AssetListResponse> {
    const cleanParams: Record<string, string | number | boolean> = {};
    if (params) {
      if (params.category !== undefined) cleanParams.category = params.category;
      if (params.categorySlug) cleanParams.categorySlug = params.categorySlug;
      if (params.search) cleanParams.search = params.search;
      else if (params.q) cleanParams.search = params.q;
      if (params.priceMin !== undefined) cleanParams.priceMin = params.priceMin;
      if (params.priceMax !== undefined) cleanParams.priceMax = params.priceMax;
      if (params.sort) cleanParams.sort = params.sort;
      if (params.limit !== undefined) cleanParams.limit = params.limit;
      if (params.page !== undefined) cleanParams.page = params.page;
    }

    const res = await apiClient.get<ApiResponseEnvelope<DigitalAsset[]> | DigitalAsset[]>(
      "/api/v1/assets",
      { params: cleanParams }
    );

    if (Array.isArray(res)) {
      return {
        items: res,
        total: res.length,
        page: Number(params?.page || 1),
        limit: Number(params?.limit || 12),
        totalPages: 1,
      };
    }

    const envelope = res;
    const items = envelope.data || [];
    const pagination = envelope.pagination || {
      total: items.length,
      page: Number(params?.page || 1),
      limit: Number(params?.limit || 12),
      totalPages: 1,
    };

    return {
      items,
      total: pagination.total,
      page: pagination.page,
      limit: pagination.limit,
      totalPages: pagination.totalPages,
    };
  }

  /**
   * Retrieve single digital asset by unique URL slug.
   */
  async getAssetBySlug(slug: string): Promise<DigitalAsset> {
    const res = await apiClient.get<ApiResponseEnvelope<DigitalAsset> | DigitalAsset>(
      `/api/v1/assets/${encodeURIComponent(slug)}`
    );
    return unwrapEnvelope(res);
  }

  /**
   * Retrieve single digital asset by ID or unique identifier.
   * Uses the authenticated seller endpoint first so draft, pending, needs_update, and rejected assets load in edit mode.
   */
  async getAssetById(id: string): Promise<DigitalAsset> {
    try {
      const sellerRes = await apiClient.get<ApiResponseEnvelope<DigitalAsset> | DigitalAsset>(
        `/api/v1/assets/seller/${encodeURIComponent(id)}`
      );
      return unwrapEnvelope(sellerRes);
    } catch {
      const res = await apiClient.get<ApiResponseEnvelope<DigitalAsset> | DigitalAsset>(
        `/api/v1/assets/${encodeURIComponent(id)}`
      );
      return unwrapEnvelope(res);
    }
  }

  /**
   * Retrieve category taxonomy hierarchy.
   */
  async getCategoryTaxonomy(): Promise<CategoryTaxonomyNode[]> {
    const res = await apiClient.get<
      ApiResponseEnvelope<CategoryTaxonomyNode[]> | CategoryTaxonomyNode[]
    >("/api/v1/assets/categories");
    if (!Array.isArray(res) && "data" in res && res.data) {
      return res.data;
    }
    return Array.isArray(res) ? res : [];
  }

  /**
   * Retrieve curated assets for homepage curated collections section.
   */
  async getCuratedAssets(categorySlug?: string, limit = 24): Promise<DigitalAsset[]> {
    const params: Record<string, string | number> = { limit };
    if (categorySlug && categorySlug !== "all") {
      params.categorySlug = categorySlug;
    }
    const res = await apiClient.get<ApiResponseEnvelope<DigitalAsset[]> | DigitalAsset[]>(
      "/api/v1/assets/curated",
      { params }
    );

    if (!Array.isArray(res) && "data" in res && res.data) {
      return res.data;
    }
    return Array.isArray(res) ? res : [];
  }

  /**
   * Retrieve active public license tiers (Personal, Commercial, Extended).
   */
  async getLicenseTiers(signal?: AbortSignal): Promise<PublicLicenseTier[]> {
    const res = await apiClient.get<
      ApiResponseEnvelope<PublicLicenseTier[]> | PublicLicenseTier[]
    >("/api/v1/assets/tiers", { signal });

    const items =
      res && typeof res === "object" && "data" in res && Array.isArray(res.data)
        ? res.data
        : Array.isArray(res)
          ? res
          : [];

    return items
      .map((tier) => ({
        tier_type: tier.tier_type,
        name: tier.name,
        default_price: Number(tier.default_price) || 0,
        description: tier.description ?? null,
        license_terms_summary: tier.license_terms_summary || "",
        max_activations: Number(tier.max_activations) || 1,
        display_order: Number(tier.display_order) || 0,
      }))
      .sort((a, b) => a.display_order - b.display_order);
  }

  /**
   * Retrieve featured public creator storefronts ranked by downloads and published inventory.
   */
  async getFeaturedCreators(limit = 4, signal?: AbortSignal): Promise<FeaturedCreator[]> {
    const res = await apiClient.get<
      ApiResponseEnvelope<FeaturedCreator[]> | FeaturedCreator[]
    >("/api/v1/catalog/storefronts/featured", { params: { limit }, signal });

    const items =
      res && typeof res === "object" && "data" in res && Array.isArray(res.data)
        ? res.data
        : Array.isArray(res)
          ? res
          : [];

    return items.map((item) => ({
      id: item.id,
      sellerId: item.sellerId,
      url: item.url,
      title: item.title,
      description: item.description ?? "",
      bannerUrl: item.bannerUrl || null,
      creatorName: item.creatorName,
      publishedAssetCount: Number(item.publishedAssetCount) || 0,
      totalDownloads: Number(item.totalDownloads) || 0,
    }));
  }

  /**
   * Retrieve live public aggregate marketplace metrics.
   */
  async getMarketplaceStats(signal?: AbortSignal): Promise<MarketplaceStats> {
    const res = await apiClient.get<
      ApiResponseEnvelope<MarketplaceStats> | MarketplaceStats
    >("/api/v1/assets/marketplace-stats", { signal });

    const data =
      res && typeof res === "object" && "data" in res && res.data
        ? res.data
        : (res as MarketplaceStats);

    return {
      publishedAssets: Number(data?.publishedAssets ?? 0),
      activeCreators: Number(data?.activeCreators ?? 0),
      totalDownloads: Number(data?.totalDownloads ?? 0),
      activeCategories: Number(data?.activeCategories ?? 0),
    };
  }

  /**
   * Retrieve top downloaded published assets across all categories over the last 7 days.
   */
  async getTopWeeklyDownloads(limit = 6, signal?: AbortSignal): Promise<DigitalAsset[]> {
    const res = await apiClient.get<ApiResponseEnvelope<DigitalAsset[]> | DigitalAsset[]>(
      "/api/v1/assets/top-weekly-downloads",
      { params: { limit }, signal }
    );

    if (!Array.isArray(res) && "data" in res && res.data) {
      return res.data;
    }
    return Array.isArray(res) ? res : [];
  }

  /**
   * Retrieve curated featured assets for homepage showcase.
   */
  async getFeaturedAssets(limit?: number): Promise<DigitalAsset[]> {
    const res =
      limit !== undefined
        ? await apiClient.get<ApiResponseEnvelope<DigitalAsset[]> | DigitalAsset[]>(
            "/api/v1/assets/featured",
            { params: { limit } }
          )
        : await apiClient.get<ApiResponseEnvelope<DigitalAsset[]> | DigitalAsset[]>(
            "/api/v1/assets/featured"
          );

    if (!Array.isArray(res) && "data" in res && res.data) {
      return res.data;
    }
    return Array.isArray(res) ? res : [];
  }

  /**
   * Get authenticated seller's assets and performance stats.
   */
  async getSellerAssets(params?: SellerAssetQueryParams): Promise<SellerAssetListResponse> {
    const cleanParams: Record<string, string | number | boolean> = {};
    if (params) {
      if (params.status) cleanParams.status = params.status;
      if (params.search) cleanParams.search = params.search;
      if (params.page !== undefined) cleanParams.page = params.page;
      if (params.limit !== undefined) cleanParams.limit = params.limit;
    }

    const res = await apiClient.get<ApiResponseEnvelope<DigitalAsset[]>>(
      "/api/v1/assets/seller",
      { params: cleanParams }
    );

    const items = res.data || [];
    const pagination = res.pagination || {
      total: items.length,
      page: Number(params?.page || 1),
      limit: Number(params?.limit || 20),
      totalPages: 1,
    };

    return {
      items,
      stats: res.stats,
      pagination,
    };
  }

  /**
   * Transition asset status (draft <-> pending <-> archived) with optional seller reply/revision notes.
   */
  async updateAssetStatus(
    id: string,
    status: AssetStatus,
    feedback?: string
  ): Promise<DigitalAsset> {
    const payload: { status: AssetStatus; feedback?: string } = { status };
    if (feedback && feedback.trim()) {
      payload.feedback = feedback.trim();
    }
    const res = await apiClient.post<ApiResponseEnvelope<DigitalAsset>>(
      `/api/v1/assets/seller/${encodeURIComponent(id)}/status`,
      payload
    );
    return unwrapEnvelope(res);
  }

  /**
   * Soft-delete and archive an asset.
   */
  async deleteAsset(id: string): Promise<{ id: string; deleted: boolean }> {
    const res = await apiClient.delete<ApiResponseEnvelope<{ id: string; deleted: boolean }>>(
      `/api/v1/assets/seller/${encodeURIComponent(id)}`
    );
    return unwrapEnvelope(res);
  }

  /**
   * One-Click Smart Upload Step 1: Request direct-to-storage upload intent and initialize DRAFT asset.
   * Automatically calculates 20 MB chunk metadata when file exceeds 100 MB.
   */
  async requestUploadIntent(payload: UploadIntentRequest): Promise<UploadIntentResponse> {
    const isLargeFile = payload.fileSize > MULTIPART_THRESHOLD_BYTES;
    const partSizeBytes = isLargeFile
      ? clampMultipartChunkSize(payload.partSizeBytes)
      : payload.partSizeBytes;
    const partCount =
      isLargeFile && partSizeBytes
        ? payload.partCount ?? Math.ceil(payload.fileSize / partSizeBytes)
        : payload.partCount;

    const requestBody: UploadIntentRequest = {
      ...(payload.assetId ? { assetId: payload.assetId } : {}),
      fileName: payload.fileName,
      mimeType: payload.mimeType || "application/octet-stream",
      fileSize: payload.fileSize,
      category: payload.category,
      ...(partSizeBytes ? { partSizeBytes } : {}),
      ...(partCount ? { partCount } : {}),
    };

    const res = await apiClient.post<
      ApiResponseEnvelope<UploadIntentResponse> | UploadIntentResponse
    >("/v1/seller/assets/upload-intent", requestBody);

    return unwrapEnvelope(res);
  }

  /**
   * One-Click Smart Upload Step 2a: Stream binary file or chunk directly to S3/R2 via PUT.
   * Never attaches the application's Bearer JWT header to object storage requests.
   */
  uploadFileDirect(
    url: string,
    file: File | Blob,
    onProgress?: (percent: number) => void,
    signal?: AbortSignal
  ): Promise<DirectUploadResult> {
    return new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(new DOMException("File upload was cancelled.", "AbortError"));
        return;
      }

      const targetUrl = resolveStorageUrl(url);
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", targetUrl);
      xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");

      const handleExternalAbort = () => {
        xhr.abort();
      };

      if (signal) {
        signal.addEventListener("abort", handleExternalAbort, { once: true });
      }

      const cleanup = () => {
        if (signal) {
          signal.removeEventListener("abort", handleExternalAbort);
        }
      };

      if (xhr.upload && onProgress) {
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable && event.total > 0) {
            const percent = Math.round((event.loaded / event.total) * 100);
            onProgress(percent);
          }
        };
      }

      xhr.onload = () => {
        cleanup();
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress?.(100);
          const rawEtag = xhr.getResponseHeader("ETag") ?? xhr.getResponseHeader("etag");
          const cleanEtag = rawEtag ? rawEtag.replace(/^"+|"+$/g, "") : undefined;
          resolve({ etag: cleanEtag });
        } else {
          reject(new Error(extractStorageErrorMessage(xhr)));
        }
      };

      xhr.onerror = () => {
        cleanup();
        reject(
          new Error(
            "Unable to connect to the storage server. Please check your internet connection and retry."
          )
        );
      };

      xhr.onabort = () => {
        cleanup();
        reject(new DOMException("File upload was cancelled.", "AbortError"));
      };

      xhr.send(file);
    });
  }

  /**
   * Shared direct binary upload helper used by storefront banner uploads.
   */
  async uploadBinary(
    uploadUrl: string,
    file: File | Blob,
    onProgress?: (percent: number) => void
  ): Promise<void> {
    await this.uploadFileDirect(uploadUrl, file, onProgress);
  }

  /**
   * Complete a chunked S3/R2 multipart upload on the backend.
   */
  async completeMultipartUpload(
    assetId: string,
    payload: CompleteMultipartPayload
  ): Promise<{ storageKey?: string }> {
    const res = await apiClient.post<
      ApiResponseEnvelope<{ storageKey?: string }> | { storageKey?: string }
    >(`/v1/seller/assets/${encodeURIComponent(assetId)}/complete-multipart`, payload);

    return unwrapEnvelope(res);
  }

  /**
   * One-Click Smart Upload Step 2b: Chunked parallel multipart upload for files > 100 MB.
   * Splits payload into 10 MB - 25 MB chunks and uploads up to 3 chunks concurrently.
   */
  async uploadMultipartFile(options: MultipartUploadOptions): Promise<void> {
    const {
      assetId,
      uploadId,
      file,
      multipartUrls,
      chunkSizeBytes,
      onProgress,
      signal,
    } = options;

    if (multipartUrls.length === 0) {
      throw new Error("Multipart upload could not start because no part URLs were provided.");
    }

    const normalizedTargets: MultipartUploadPartTarget[] = multipartUrls.map(
      (entry, index) =>
        typeof entry === "string"
          ? { partNumber: index + 1, url: entry }
          : { partNumber: entry.partNumber, url: entry.url }
    );

    const totalParts = normalizedTargets.length;
    const derivedChunkSize =
      chunkSizeBytes ?? Math.ceil(file.size / Math.max(1, totalParts));
    const effectiveChunkSize =
      totalParts * clampMultipartChunkSize(derivedChunkSize) >= file.size
        ? clampMultipartChunkSize(derivedChunkSize)
        : Math.ceil(file.size / totalParts);

    const loadedBytesByPart = new Array<number>(totalParts).fill(0);
    const completedParts: CompletedMultipartPart[] = [];

    const reportAggregateProgress = () => {
      if (!onProgress || file.size <= 0) return;
      const uploadedBytes = loadedBytesByPart.reduce((sum, val) => sum + val, 0);
      const percent = Math.min(99, Math.round((uploadedBytes / file.size) * 100));
      onProgress(percent);
    };

    let nextIndex = 0;

    const runWorker = async (): Promise<void> => {
      while (nextIndex < totalParts) {
        if (signal?.aborted) {
          throw new DOMException("File upload was cancelled.", "AbortError");
        }

        const currentIndex = nextIndex;
        nextIndex += 1;

        const target = normalizedTargets[currentIndex];
        const startByte = (target.partNumber - 1) * effectiveChunkSize;
        const endByte = Math.min(startByte + effectiveChunkSize, file.size);
        const chunkBlob = file.slice(startByte, endByte, file.type || "application/octet-stream");
        const chunkByteLength = chunkBlob.size;

        const result = await this.uploadFileDirect(
          target.url,
          chunkBlob,
          (partPercent) => {
            loadedBytesByPart[currentIndex] = Math.round(
              (partPercent / 100) * chunkByteLength
            );
            reportAggregateProgress();
          },
          signal
        );

        loadedBytesByPart[currentIndex] = chunkByteLength;
        reportAggregateProgress();

        completedParts.push({
          partNumber: target.partNumber,
          etag: result.etag || `part-${target.partNumber}`,
        });
      }
    };

    const concurrency = Math.min(MAX_CONCURRENT_MULTIPART_UPLOADS, totalParts);
    const workers = Array.from({ length: concurrency }, () => runWorker());
    await Promise.all(workers);

    completedParts.sort((a, b) => a.partNumber - b.partNumber);

    await this.completeMultipartUpload(assetId, {
      uploadId,
      parts: completedParts,
    });

    onProgress?.(100);
  }

  /**
   * Orchestrates either single PUT or parallel multipart upload based on file size (> 100 MB) and server intent.
   */
  async uploadAssetWithIntent(
    file: File,
    intent: UploadIntentResponse,
    onProgress?: (percent: number) => void,
    signal?: AbortSignal
  ): Promise<void> {
    const shouldUseMultipart =
      (intent.uploadStrategy === "MULTIPART" || file.size > MULTIPART_THRESHOLD_BYTES) &&
      Array.isArray(intent.multipartUrls) &&
      intent.multipartUrls.length > 0 &&
      Boolean(intent.uploadId);

    if (shouldUseMultipart && intent.multipartUrls && intent.uploadId) {
      await this.uploadMultipartFile({
        assetId: intent.assetId,
        uploadId: intent.uploadId,
        file,
        multipartUrls: intent.multipartUrls,
        onProgress,
        signal,
      });
      return;
    }

    if (!intent.presignedUrl) {
      throw new Error(
        "Unable to start upload because the storage server did not provide a valid upload URL."
      );
    }

    await this.uploadFileDirect(intent.presignedUrl, file, onProgress, signal);
  }

  /**
   * Request a direct-to-storage upload URL for optional custom thumbnail or screenshot overrides.
   */
  async requestPreviewUploadIntent(
    assetId: string,
    payload: PreviewUploadIntentRequest
  ): Promise<PreviewUploadIntentResponse> {
    const res = await apiClient.post<
      ApiResponseEnvelope<PreviewUploadIntentResponse> | PreviewUploadIntentResponse
    >(`/v1/seller/assets/${encodeURIComponent(assetId)}/preview-intent`, payload);

    return unwrapEnvelope(res);
  }

  /**
   * One-Click Smart Upload Step 3: Publish the DRAFT asset with title, price, category, previews, and metadata.
   */
  async publishDraftAsset(
    assetId: string,
    payload: PublishAssetPayload
  ): Promise<DigitalAsset> {
    const res = await apiClient.patch<ApiResponseEnvelope<DigitalAsset> | DigitalAsset>(
      `/v1/seller/assets/${encodeURIComponent(assetId)}`,
      payload
    );

    return unwrapEnvelope(res);
  }

  /**
   * Complete Asset Details Editor: Save or publish full asset metadata, descriptions, tags, tiers, and specs.
   */
  async updateAssetComplete(
    assetId: string,
    payload: CompleteAssetUpdatePayload
  ): Promise<DigitalAsset> {
    const res = await apiClient.patch<ApiResponseEnvelope<DigitalAsset> | DigitalAsset>(
      `/v1/seller/assets/${encodeURIComponent(assetId)}`,
      payload
    );

    return unwrapEnvelope(res);
  }

  /**
   * Public endpoint: Fetch a seller's live storefront by custom URL (e.g., "seller01").
   */
  getPublicStorefrontByUrl = async (sellerUrl: string): Promise<PublicSellerStorefront> => {
    const res = await apiClient.get<
      ApiResponseEnvelope<PublicSellerStorefront> | { data?: PublicSellerStorefront } | PublicSellerStorefront
    >(`/catalog/storefronts/${encodeURIComponent(sellerUrl)}`);

    const data =
      res && typeof res === "object" && "data" in res && res.data
        ? res.data
        : (res as PublicSellerStorefront);

    return {
      ...data,
      bannerUrl: data?.bannerUrl ? resolveMediaUrl(data.bannerUrl) : data?.bannerUrl,
    };
  };

  /**
   * Seller endpoint: Get current seller's storefront setup (returns url: "" initially).
   */
  getSellerStorefrontConfig = async (): Promise<SellerStorefrontConfig> => {
    const res = await apiClient.get<
      ApiResponseEnvelope<SellerStorefrontConfig> | { data?: SellerStorefrontConfig } | SellerStorefrontConfig
    >("/seller/storefront");

    const data =
      res && typeof res === "object" && "data" in res && res.data
        ? res.data
        : (res as SellerStorefrontConfig);

    return {
      url: data?.url ?? "",
      title: data?.title ?? "",
      description: data?.description ?? "",
      bannerUrl: data?.bannerUrl ? resolveMediaUrl(data.bannerUrl) : "",
      featuredAssetId: data?.featuredAssetId ?? "",
      isVisible: Boolean(data?.isVisible && data?.url),
      updatedAt: data?.updatedAt,
    };
  };

  /**
   * Seller endpoint: Check whether a custom storefront URL slug is available.
   */
  checkStorefrontUrlAvailability = async (
    url: string
  ): Promise<{ available: boolean; url: string; reason?: string }> => {
    const res = await apiClient.get<
      | ApiResponseEnvelope<{ available: boolean; url: string; reason?: string }>
      | { available: boolean; url: string; reason?: string }
    >("/seller/storefront/check-url", { params: { url } });

    if (res && typeof res === "object" && "data" in res && res.data) {
      return res.data;
    }
    return res as { available: boolean; url: string; reason?: string };
  };

  /**
   * Seller endpoint: Save/Update storefront setup & publish page.
   */
  updateSellerStorefrontConfig = async (
    payload: UpdateStorefrontPayload
  ): Promise<SellerStorefrontConfig> => {
    const res = await apiClient.put<
      ApiResponseEnvelope<SellerStorefrontConfig> | { data?: SellerStorefrontConfig } | SellerStorefrontConfig
    >("/seller/storefront", payload);

    const data =
      res && typeof res === "object" && "data" in res && res.data
        ? res.data
        : (res as SellerStorefrontConfig);

    return {
      url: data?.url ?? "",
      title: data?.title ?? "",
      description: data?.description ?? "",
      bannerUrl: data?.bannerUrl ? resolveMediaUrl(data.bannerUrl) : "",
      featuredAssetId: data?.featuredAssetId ?? "",
      isVisible: Boolean(data?.isVisible && data?.url),
      updatedAt: data?.updatedAt,
    };
  };

  /**
   * Seller endpoint: Request a presigned direct-to-storage PUT upload URL for a storefront banner.
   */
  presignStorefrontBannerUpload = async (payload: {
    fileName: string;
    contentType: "image/png" | "image/jpeg" | "image/webp";
    fileSizeBytes: number;
  }): Promise<{
    uploadUrl: string;
    storageKey: string;
    bannerUrl: string;
    expiresAt: string;
  }> => {
    const res = await apiClient.post<
      | ApiResponseEnvelope<{
          uploadUrl: string;
          storageKey: string;
          bannerUrl: string;
          expiresAt: string;
        }>
      | {
          uploadUrl: string;
          storageKey: string;
          bannerUrl: string;
          expiresAt: string;
        }
    >("/seller/storefront/banner/presign", payload);

    if (res && typeof res === "object" && "data" in res && res.data) {
      return res.data;
    }
    return res as {
      uploadUrl: string;
      storageKey: string;
      bannerUrl: string;
      expiresAt: string;
    };
  };

  /**
   * Seller endpoint: Presign & stream storefront banner directly to storage via PUT (max 3 MB, no min limit).
   */
  uploadStorefrontBanner = async (
    fileOrBlob: File | Blob,
    fileName = "storefront-banner.webp",
    onProgress?: (percent: number) => void
  ): Promise<{ url: string; storageKey: string }> => {
    const rawMime = (fileOrBlob.type || "image/webp").toLowerCase();
    const contentType: "image/png" | "image/jpeg" | "image/webp" =
      rawMime === "image/png" || rawMime === "image/jpeg" || rawMime === "image/webp"
        ? rawMime
        : "image/webp";

    const presigned = await this.presignStorefrontBannerUpload({
      fileName,
      contentType,
      fileSizeBytes: fileOrBlob.size,
    });

    await this.uploadBinary(presigned.uploadUrl, fileOrBlob, onProgress);

    return {
      url: resolveMediaUrl(presigned.bannerUrl),
      storageKey: presigned.storageKey,
    };
  };

  /**
   * Seller endpoint: Get seller's published assets to populate the Featured Asset selector.
   */
  getSellerPublishedAssets = async (): Promise<DigitalAsset[]> => {
    try {
      const res = await apiClient.get<
        ApiResponseEnvelope<DigitalAsset[]> | { data?: DigitalAsset[]; items?: DigitalAsset[] } | DigitalAsset[]
      >("/seller/assets?status=published");

      if (Array.isArray(res)) {
        return res;
      }
      if (res && typeof res === "object") {
        if ("data" in res && Array.isArray(res.data)) {
          return res.data;
        }
        if ("items" in res && Array.isArray(res.items)) {
          return res.items;
        }
      }
      return [];
    } catch {
      return [];
    }
  };
}

export const assetService = new AssetService();
export default assetService;
