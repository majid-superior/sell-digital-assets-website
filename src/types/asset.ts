// src/types/asset.ts

export type TierType = "personal" | "commercial" | "extended";
export type AssetStatus =
  | "draft"
  | "pending"
  | "under_review"
  | "needs_update"
  | "published"
  | "rejected"
  | "archived";
export type MediaType = "thumbnail" | "screenshot" | "preview_audio" | "preview_video";

export type AssetCategory =
  | "UNITY"
  | "BLENDER"
  | "THEME"
  | "CODE"
  | "UI_KIT"
  | "IMAGE"
  | "VIDEO"
  | "AUDIO"
  | "EBOOK"
  | "AI_PROMPT"
  | "OTHER";

export type AssetMetadataValue = string | number | boolean | undefined;
export type AssetMetadata = Record<string, AssetMetadataValue>;

export type UploadStrategy = "SINGLE" | "MULTIPART";

export interface MultipartUploadPartTarget {
  partNumber: number;
  url: string;
}

export interface CompletedMultipartPart {
  partNumber: number;
  etag: string;
}

export interface CompleteMultipartPayload {
  uploadId: string;
  parts: CompletedMultipartPart[];
}

export interface UploadIntentRequest {
  assetId?: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  category: AssetCategory;
  partCount?: number;
  partSizeBytes?: number;
}

export interface UploadIntentResponse {
  assetId: string;
  uploadStrategy: UploadStrategy;
  presignedUrl?: string;
  multipartUrls?: Array<string | MultipartUploadPartTarget>;
  uploadId?: string;
  storageKey?: string;
}

export interface CustomPreviewPayload {
  fileName: string;
  mimeType: string;
  fileSize: number;
  type: "thumbnail" | "screenshot";
  storageKey?: string;
  url?: string;
}

export interface PublishAssetPayload {
  title: string;
  shortDescription?: string;
  price: number;
  category: AssetCategory;
  metadata?: AssetMetadata;
  thumbnailUrl?: string;
  screenshotUrls?: string[];
  customPreviews?: CustomPreviewPayload[];
}

export interface AssetTierInput {
  tierType: TierType;
  price: number;
  licenseTermsSummary?: string;
}

export interface CompleteAssetUpdatePayload {
  title: string;
  slug?: string;
  categoryId?: number;
  category?: AssetCategory;
  shortDescription: string;
  fullDescription?: string | null;
  tags?: string[];
  tiers?: AssetTierInput[];
  price?: number;
  metadata?: AssetMetadata;
  technicalSpecs?: Record<string, unknown>;
  replaceTechnicalSpecs?: boolean;
  version?: string;
  status?: "draft" | "published" | "pending" | "archived";
  thumbnailUrl?: string;
  screenshotUrls?: string[];
  customPreviews?: CustomPreviewPayload[];
}

export interface AssetTier {
  id: string;
  asset_id?: string;
  tier_type: TierType;
  price: number | string;
  license_terms_summary?: string;
}

export interface AssetMedia {
  id: string;
  asset_id: string;
  media_type: MediaType;
  storage_key: string;
  display_order: number;
  file_name?: string;
  file_size_bytes?: number;
  mime_type?: string;
  url?: string;
}

export interface AssetFile {
  id: string;
  asset_id: string;
  version: string;
  file_name: string;
  file_size_bytes?: number;
  file_checksum_sha256?: string;
  manifest_tree?: unknown[];
  created_at?: string;
}

export interface DigitalAsset {
  id: string;
  seller_id: string;
  category_id: number;
  asset_category?: AssetCategory;
  title: string;
  slug: string;
  short_description: string;
  full_description: string | null;
  preview_url?: string;
  storage_path?: string;
  status: AssetStatus;
  admin_feedback?: string | null;
  seller_feedback?: string | null;
  reviewed_at?: string | null;
  submitted_at?: string | null;
  thumbnail_url?: string;
  screenshot_count?: number;
  file_count?: number;
  tags: string[];
  technical_specs: Record<string, unknown>;
  metadata?: AssetMetadata;
  view_count: number;
  download_count: number;
  weekly_download_count?: number;
  is_curated?: boolean;
  is_featured?: boolean;
  created_at: string;
  updated_at: string;
  category?: {
    id: number;
    name: string;
    slug: string;
  };
  seller?: {
    id: string;
    name: string;
    email: string;
    avatarUrl?: string;
    storeName?: string;
    headline?: string;
    rating?: number;
    totalSales?: number;
    verified?: boolean;
  };
  tiers: AssetTier[];
  media?: AssetMedia[];
  files?: AssetFile[];
  min_price?: number;

  // Compatibility helpers
  sellerProfile?: import("@/types/user.ts").SellerProfile;
  thumbnailUrl?: string;
  coverImageUrl?: string;
  previewUrls?: string[];
  price?: number;
  priceCents?: number;
  currency?: string;
  description?: string;
  rating?: number;
  reviewCount?: number;
  ratingAverage?: number;
  reviewsCount?: number;
  salesCount?: number;
  fileFormat?: string;
  fileSizeInBytes?: number;
  version?: string;
}

export interface AssetListResponse {
  items: DigitalAsset[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Aliases for backward compatibility
export type LicenseType = TierType;
