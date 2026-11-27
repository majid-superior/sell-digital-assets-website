import { describe, it, expect, vi, beforeEach } from "vitest";
import { assetService } from "./assetService.ts";
import { apiClient } from "@/services/api.ts";
import type { DigitalAsset } from "@/types/asset.ts";

//ToDo: Check File: src/services/v1/assetService.test.ts

describe("assetService.getFeaturedAssets Integration & Contract", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("extracts items array from standard API envelope { success: true, data: [...] }", async () => {
    const mockAsset: Partial<DigitalAsset> = {
      id: "test-asset-1",
      title: "Featured UI Kit",
      slug: "featured-ui-kit",
      status: "published",
      media: [
        {
          id: "m1",
          asset_id: "test-asset-1",
          storage_key: "public/media/thumb.png",
          media_type: "thumbnail",
          url: "https://example.com/thumb.png",
          display_order: 1,
        },
      ],
      tiers: [
        {
          id: "t1",
          tier_type: "personal",
          price: 19,
          license_terms_summary: "Single app",
        },
      ],
    };

    vi.spyOn(apiClient, "get").mockResolvedValueOnce({
      success: true,
      data: [mockAsset as DigitalAsset],
      message: "Featured assets retrieved successfully",
    });

    const result = await assetService.getFeaturedAssets();
    expect(apiClient.get).toHaveBeenCalledWith("/api/v1/assets/featured");
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("Featured UI Kit");
  });

  it("handles empty array results safely without throwing", async () => {
    vi.spyOn(apiClient, "get").mockResolvedValueOnce({
      success: true,
      data: [],
      message: "Featured assets retrieved successfully",
    });

    const result = await assetService.getFeaturedAssets();
    expect(result).toEqual([]);
  });

  it("handles direct array response payload fallback", async () => {
    const mockAsset: Partial<DigitalAsset> = {
      id: "test-asset-2",
      title: "3D Cyber Asset",
      slug: "3d-cyber-asset",
      status: "published",
    };

    vi.spyOn(apiClient, "get").mockResolvedValueOnce([
      mockAsset as DigitalAsset,
    ]);

    const result = await assetService.getFeaturedAssets();
    expect(result).toHaveLength(1);
    expect(result[0].slug).toBe("3d-cyber-asset");
  });

  it("passes custom limit query parameter when provided", async () => {
    vi.spyOn(apiClient, "get").mockResolvedValueOnce({
      success: true,
      data: [],
    });

    await assetService.getFeaturedAssets(6);
    expect(apiClient.get).toHaveBeenCalledWith("/api/v1/assets/featured", {
      params: { limit: 6 },
    });
  });

  describe("assetService.getCuratedAssets Integration & Contract", () => {
    it("extracts curated items from API envelope and supports category filtering", async () => {
      const mockCuratedAsset: Partial<DigitalAsset> = {
        id: "curated-asset-1",
        title: "Curated Neon Pack",
        slug: "curated-neon-pack",
        status: "published",
        is_curated: true,
        category: { id: 1, name: "3D Models", slug: "3d-models" },
      };

      vi.spyOn(apiClient, "get").mockResolvedValueOnce({
        success: true,
        data: [mockCuratedAsset as DigitalAsset],
        message: "Curated assets retrieved successfully",
      });

      const result = await assetService.getCuratedAssets("3d-models", 12);
      expect(apiClient.get).toHaveBeenCalledWith("/api/v1/assets/curated", {
        params: { limit: 12, categorySlug: "3d-models" },
      });
      expect(result).toHaveLength(1);
      expect(result[0].is_curated).toBe(true);
      expect(result[0].title).toBe("Curated Neon Pack");
    });

    it("handles empty curated assets without throwing", async () => {
      vi.spyOn(apiClient, "get").mockResolvedValueOnce({
        success: true,
        data: [],
      });

      const result = await assetService.getCuratedAssets();
      expect(apiClient.get).toHaveBeenCalledWith("/api/v1/assets/curated", {
        params: { limit: 24 },
      });
      expect(result).toEqual([]);
    });
  });

  describe("assetService Storefront Endpoints", () => {
    it("getSellerStorefrontConfig normalizes empty initial config with url: '' and isVisible: false", async () => {
      vi.spyOn(apiClient, "get").mockResolvedValueOnce({
        url: "",
        title: "",
        description: "",
        bannerUrl: "",
        featuredAssetId: "",
        isVisible: true,
      });

      const config = await assetService.getSellerStorefrontConfig();
      expect(apiClient.get).toHaveBeenCalledWith("/seller/storefront");
      expect(config).toEqual({
        url: "",
        title: "",
        description: "",
        bannerUrl: "",
        featuredAssetId: "",
        isVisible: false,
        updatedAt: undefined,
      });
    });

    it("updateSellerStorefrontConfig sends PUT /seller/storefront and returns updated config", async () => {
      const payload = {
        url: "seller01",
        title: "PixelCraft Studio",
        description: "Premium UI kits and design systems",
        bannerUrl: "https://assets.selldigitalassets.com/banners/store-banner.webp",
        featuredAssetId: "asset-1",
        isVisible: true,
      };

      vi.spyOn(apiClient, "put").mockResolvedValueOnce({
        ...payload,
        updatedAt: "2026-10-26T00:00:00.000Z",
      });

      const updated = await assetService.updateSellerStorefrontConfig(payload);
      expect(apiClient.put).toHaveBeenCalledWith("/seller/storefront", payload);
      expect(updated.url).toBe("seller01");
      expect(updated.isVisible).toBe(true);
    });

    it("getPublicStorefrontByUrl fetches /catalog/storefronts/:sellerUrl", async () => {
      const mockStorefront = {
        sellerId: "seller-id-1",
        url: "seller01",
        displayName: "PixelCraft",
        title: "PixelCraft Studio",
        description: "Premium digital assets",
        bannerUrl: "https://assets.selldigitalassets.com/banners/store-banner.webp",
        isVisible: true,
        featuredAsset: null,
        assets: [],
        rating: 4.9,
        reviewCount: 42,
        joinedAt: "2026-01-01T00:00:00.000Z",
      };

      vi.spyOn(apiClient, "get").mockResolvedValueOnce(mockStorefront);

      const result = await assetService.getPublicStorefrontByUrl("seller01");
      expect(apiClient.get).toHaveBeenCalledWith("/catalog/storefronts/seller01");
      expect(result.url).toBe("seller01");
      expect(result.isVisible).toBe(true);
    });

    it("uploadStorefrontBanner requests a presigned URL and streams binary directly via PUT", async () => {
      const mockBlob = new Blob(["image-bytes"], { type: "image/webp" });
      vi.spyOn(apiClient, "post").mockResolvedValueOnce({
        success: true,
        data: {
          uploadUrl: "/api/v1/storage/upload?key=public/media/storefront/banner.webp&token=abc&expires=999",
          storageKey: "public/media/storefront/banner.webp",
          bannerUrl: "/api/v1/storage/download?key=public/media/storefront/banner.webp&token=xyz&expires=999",
          expiresAt: "2026-10-27T02:00:00.000Z",
        },
      });
      const uploadBinarySpy = vi
        .spyOn(assetService, "uploadBinary")
        .mockResolvedValueOnce();

      const res = await assetService.uploadStorefrontBanner(mockBlob, "my-banner.webp");

      expect(apiClient.post).toHaveBeenCalledWith(
        "/seller/storefront/banner/presign",
        {
          fileName: "my-banner.webp",
          contentType: "image/webp",
          fileSizeBytes: mockBlob.size,
        }
      );
      expect(uploadBinarySpy).toHaveBeenCalledWith(
        "/api/v1/storage/upload?key=public/media/storefront/banner.webp&token=abc&expires=999",
        mockBlob,
        undefined
      );
      expect(res.url).toBe(
        "/api/v1/storage/download?key=public/media/storefront/banner.webp&token=xyz&expires=999"
      );
    });

    it("checkStorefrontUrlAvailability calls GET /seller/storefront/check-url with url query param", async () => {
      vi.spyOn(apiClient, "get").mockResolvedValueOnce({
        success: true,
        data: {
          available: false,
          url: "dgarts",
          reason:
            "This custom storefront URL is already in use by another creator. Please choose a different URL.",
        },
      });

      const res = await assetService.checkStorefrontUrlAvailability("dgarts");
      expect(apiClient.get).toHaveBeenCalledWith("/seller/storefront/check-url", {
        params: { url: "dgarts" },
      });
      expect(res.available).toBe(false);
      expect(res.reason).toContain("already in use");
    });
  });

  describe("assetService One-Click Smart Upload Endpoints", () => {
    it("requestUploadIntent sends POST /v1/seller/assets/upload-intent and auto-computes 20MB part count when > 100MB", async () => {
      const largeSize = 150 * 1024 * 1024; // 150 MB -> 8 parts of 20 MB
      vi.spyOn(apiClient, "post").mockResolvedValueOnce({
        success: true,
        data: {
          assetId: "draft-asset-99",
          uploadStrategy: "MULTIPART",
          uploadId: "mp-123",
          multipartUrls: Array.from({ length: 8 }, (_, idx) => `https://r2.example.com/part-${idx + 1}`),
        },
      });

      const intent = await assetService.requestUploadIntent({
        fileName: "sci-fi-pack-v2.unitypackage",
        mimeType: "application/octet-stream",
        fileSize: largeSize,
        category: "UNITY",
      });

      expect(apiClient.post).toHaveBeenCalledWith("/v1/seller/assets/upload-intent", {
        fileName: "sci-fi-pack-v2.unitypackage",
        mimeType: "application/octet-stream",
        fileSize: largeSize,
        category: "UNITY",
        partSizeBytes: 20 * 1024 * 1024,
        partCount: 8,
      });
      expect(intent.assetId).toBe("draft-asset-99");
      expect(intent.uploadStrategy).toBe("MULTIPART");
    });

    it("uploadMultipartFile limits concurrency to max 3 chunks and completes via POST /v1/seller/assets/{assetId}/complete-multipart", async () => {
      let activeUploads = 0;
      let maxObservedConcurrency = 0;

      vi.spyOn(assetService, "uploadFileDirect").mockImplementation(
        async (_url, _chunk, onProgress) => {
          activeUploads += 1;
          maxObservedConcurrency = Math.max(maxObservedConcurrency, activeUploads);
          await new Promise((resolve) => setTimeout(resolve, 10));
          onProgress?.(100);
          activeUploads -= 1;
          return { etag: `etag-${_url}` };
        }
      );

      const postSpy = vi.spyOn(apiClient, "post").mockResolvedValueOnce({
        success: true,
        data: { storageKey: "vault/assets/draft-asset-99/bundle.zip" },
      });

      const fakeLargeBlob = new Blob([new Uint8Array(60)], { type: "application/zip" });
      const urls = [
        "https://r2.example.com/p1",
        "https://r2.example.com/p2",
        "https://r2.example.com/p3",
        "https://r2.example.com/p4",
        "https://r2.example.com/p5",
        "https://r2.example.com/p6",
      ];

      const progressUpdates: number[] = [];
      await assetService.uploadMultipartFile({
        assetId: "draft-asset-99",
        uploadId: "mp-123",
        file: fakeLargeBlob,
        multipartUrls: urls,
        chunkSizeBytes: 10,
        onProgress: (pct) => progressUpdates.push(pct),
      });

      expect(maxObservedConcurrency).toBeLessThanOrEqual(3);
      expect(maxObservedConcurrency).toBeGreaterThan(1);
      expect(postSpy).toHaveBeenCalledWith(
        "/v1/seller/assets/draft-asset-99/complete-multipart",
        {
          uploadId: "mp-123",
          parts: urls.map((u, idx) => ({
            partNumber: idx + 1,
            etag: `etag-${u}`,
          })),
        }
      );
      expect(progressUpdates[progressUpdates.length - 1]).toBe(100);
    });

    it("publishDraftAsset sends PATCH /v1/seller/assets/{assetId} with title, price, category, and metadata", async () => {
      const mockPublished = {
        id: "draft-asset-99",
        title: "Sci Fi Pack v2",
        slug: "sci-fi-pack-v2",
        status: "published",
      } as DigitalAsset;

      const patchSpy = vi.spyOn(apiClient, "patch").mockResolvedValueOnce({
        success: true,
        data: mockPublished,
      });

      const result = await assetService.publishDraftAsset("draft-asset-99", {
        title: "Sci Fi Pack v2",
        price: 29,
        category: "UNITY",
        metadata: {
          engineVersion: "Unity 6 LTS",
          renderPipeline: "URP",
        },
      });

      expect(patchSpy).toHaveBeenCalledWith("/v1/seller/assets/draft-asset-99", {
        title: "Sci Fi Pack v2",
        price: 29,
        category: "UNITY",
        metadata: {
          engineVersion: "Unity 6 LTS",
          renderPipeline: "URP",
        },
      });
      expect(result.title).toBe("Sci Fi Pack v2");
    });
  });
});
