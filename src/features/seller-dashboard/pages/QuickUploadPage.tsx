// src/features/seller-dashboard/pages/QuickUploadPage.tsx
import React from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { assetService } from "../../../services/v1/assetService.ts";
import { queryKeys } from "../../../services/queryKeys.ts";
import { Icons } from "../../../lib/icons/index.ts";
import { Skeleton } from "../../../components/ui/index.ts";
import type { DigitalAsset } from "../../../types/asset.ts";
import { useFastAssetUpload } from "../hooks/useFastAssetUpload.ts";
import { QuickUploadDropzone } from "../components/QuickUploadDropzone.tsx";

interface QuickUploadWorkspaceProps {
  initialAsset?: DigitalAsset | null;
}

const QuickUploadWorkspace: React.FC<QuickUploadWorkspaceProps> = ({
  initialAsset = null,
}) => {
  const navigate = useNavigate();
  const location = useLocation();

  const catalogPath = location.pathname.startsWith("/dashboard")
    ? "/dashboard/seller/assets/all"
    : "/seller/assets";
  const completeDetailsBasePath = location.pathname.startsWith("/dashboard")
    ? "/dashboard/seller/assets/complete"
    : "/seller/assets/complete";

  const uploadState = useFastAssetUpload({
    initialAsset,
    onPublishSuccess: () => {
      void navigate(catalogPath);
    },
  });

  const completeTargetUrl = uploadState.assetId
    ? `${completeDetailsBasePath}/${uploadState.assetId}`
    : completeDetailsBasePath;

  return (
    <div className="max-w-3xl mx-auto w-full space-y-6 pb-12">
      {/* Polite Live Region for Accessible Upload & Publish Status Announcements */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {uploadState.statusAnnouncement}
      </div>

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface-container-lowest border border-outline-variant/50 rounded-2xl p-4 sm:p-6">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-headline-md text-on-surface">
              {initialAsset ? "Update Digital Asset" : "Quick Smart Upload"}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-primary-container/15 text-primary text-badge-caption uppercase">
              One-Click Workflow
            </span>
          </div>
          <p className="text-body-sm sm:text-body-md text-on-surface-variant">
            Drop your asset bundle and previews together. We upload in the background while you
            set your price and publish—or complete full details anytime.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void navigate(completeTargetUrl)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-secondary-container text-on-secondary-container text-label-md hover:opacity-90 transition-colors duration-150 cursor-pointer"
          >
            <Icons.FileText size={15} aria-hidden="true" />
            <span>{uploadState.assetId ? "Complete Full Info" : "Complete Existing Asset"}</span>
          </button>

          <button
            type="button"
            onClick={() => void navigate(catalogPath)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-outline-variant text-label-md text-on-surface hover:bg-surface-container-high transition-colors duration-150 cursor-pointer"
          >
            <Icons.ChevronLeft size={16} aria-hidden="true" />
            <span>Back to Assets</span>
          </button>
        </div>
      </div>

      {/* Smart Dropzone + Minimal Publish Form */}
      <QuickUploadDropzone
        initialAsset={initialAsset}
        assetId={uploadState.assetId}
        mainFile={uploadState.mainFile}
        mainPreviewUrl={uploadState.mainPreviewUrl}
        detectedTitle={uploadState.detectedTitle}
        detectedCategory={uploadState.detectedCategory}
        detectedFormatLabel={uploadState.detectedFormatLabel}
        detectedResolution={uploadState.detectedResolution}
        status={uploadState.status}
        progress={uploadState.progress}
        thumbnail={uploadState.thumbnail}
        screenshots={uploadState.screenshots}
        pendingCoverCrop={uploadState.pendingCoverCrop}
        isUploadingThumbnail={uploadState.isUploadingThumbnail}
        isUploadingScreenshots={uploadState.isUploadingScreenshots}
        onFilesDrop={uploadState.handleFilesDrop}
        onSelectThumbnail={uploadState.setCustomThumbnail}
        onOpenCoverCropper={uploadState.openCoverCropper}
        onCloseCoverCropper={uploadState.closeCoverCropper}
        onApplyCoverCrop={uploadState.applyCoverCrop}
        onAddScreenshots={uploadState.addCustomScreenshots}
        onRemoveScreenshot={uploadState.removeCustomScreenshot}
        onRetryUpload={uploadState.retryUpload}
        onResetUpload={uploadState.resetUpload}
        onOpenCompleteDetails={() => void navigate(completeTargetUrl)}
        onPublish={uploadState.publishAsset}
      />
    </div>
  );
};

export const QuickUploadPage: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const isEditMode = Boolean(id);

  const { data: existingAsset, isLoading } = useQuery({
    queryKey: queryKeys.assets.sellerDetail(id || ""),
    queryFn: () => assetService.getAssetById(id || ""),
    enabled: isEditMode,
  });

  if (isEditMode && isLoading) {
    return (
      <div className="max-w-3xl mx-auto w-full space-y-6 pb-12" aria-hidden="true">
        <div className="bg-surface-container-lowest border border-outline-variant/50 rounded-2xl p-4 sm:p-6 space-y-3">
          <Skeleton className="h-7 w-56 rounded-lg" />
          <Skeleton className="h-5 w-96 max-w-full rounded-lg" />
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/50 rounded-2xl p-4 sm:p-6 space-y-4">
          <Skeleton className="h-44 w-full rounded-xl" />
        </div>
        <div className="bg-surface-container-lowest border border-outline-variant/50 rounded-2xl p-4 sm:p-6 space-y-4">
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-14 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <QuickUploadWorkspace
      key={existingAsset?.id ?? "new-quick-upload"}
      initialAsset={existingAsset ?? null}
    />
  );
};

export default QuickUploadPage;
