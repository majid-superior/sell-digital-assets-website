// src/features/seller-dashboard/types.ts
import type { AssetCategory, AssetMetadata } from "../../types/asset.ts";

export interface SellerStorefrontConfig {
  url: string;               // "" initially, e.g., "seller01" once configured
  title: string;             // Storefront headline/title
  description: string;       // Detailed storefront description / bio
  bannerUrl: string;         // URL for hero banner image
  featuredAssetId: string;   // "" if none selected, or ID of featured DigitalAsset
  isVisible: boolean;        // Controls whether selldigitalassets.com/<url> is publicly live
  updatedAt?: string;
}

export type UpdateStorefrontPayload = Omit<SellerStorefrontConfig, "updatedAt">;

export type FastUploadStatus =
  | "IDLE"
  | "UPLOADING"
  | "READY"
  | "PUBLISHING"
  | "ERROR";

export type PreviewItemStatus = "READY" | "UPLOADING" | "UPLOADED" | "ERROR";

export interface LocalPreviewItem {
  id: string;
  file?: File;
  fileName: string;
  fileSize: number;
  mimeType: string;
  previewUrl: string;
  width?: number;
  height?: number;
  progress: number;
  status: PreviewItemStatus;
  storageKey?: string;
  remoteUrl?: string;
}

export interface PendingCoverCropState {
  file: File;
  sourceUrl: string;
  width: number;
  height: number;
}

export interface SortedDropResult {
  mainFile: File | null;
  thumbnailFile: File | null;
  screenshotFiles: File[];
}

export interface QuickPublishFormValues {
  title: string;
  shortDescription?: string;
  price: number;
  category: AssetCategory;
  metadata?: AssetMetadata;
}
