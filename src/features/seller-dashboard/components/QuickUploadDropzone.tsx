// src/features/seller-dashboard/components/QuickUploadDropzone.tsx
import React, { useEffect, useId, useRef, useState } from "react";
import { useForm, useWatch, type FieldErrors } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Icons } from "../../../lib/icons/index.ts";
import { formatBytes } from "../../../utils/file.ts";
import { getCurrencyInfo } from "../../../utils/currency.ts";
import type {
  AssetCategory,
  AssetMetadata,
  DigitalAsset,
} from "../../../types/asset.ts";
import type {
  FastUploadStatus,
  LocalPreviewItem,
  PendingCoverCropState,
  QuickPublishFormValues,
} from "../types.ts";
import { CoverCropModal } from "./CoverCropModal.tsx";
import {
  ALL_CATEGORY_VALUES,
  CATEGORY_METADATA_CONFIG,
  CATEGORY_OPTIONS,
  SMART_UPLOAD_AUTO_SHORT_DESC_PREFIX,
  type OptionalFieldKey,
} from "../utils/assetCategoryConfig.ts";

const quickUploadFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Asset title must be at least 3 characters.")
    .max(160, "Asset title cannot exceed 160 characters."),
  shortDescription: z
    .string()
    .trim()
    .max(450, "Short description cannot exceed 450 characters.")
    .refine(
      (val) => val.length === 0 || val.length >= 10,
      "Short description must be at least 10 characters (or leave blank to auto-generate)."
    ),
  priceInput: z
    .string()
    .trim()
    .min(1, "Please enter a price for this asset (enter 0 for free).")
    .refine((val) => {
      const parsed = Number(val);
      return Number.isFinite(parsed) && parsed >= 0;
    }, "Price must be a valid non-negative number.")
    .refine((val) => Number(val) <= 100000, "Price cannot exceed 100,000."),
  category: z.enum(ALL_CATEGORY_VALUES),
  engineVersion: z.string().trim().max(80, "Metadata value cannot exceed 80 characters."),
  renderPipeline: z.string().trim().max(60, "Format detail cannot exceed 60 characters."),
  liveDemoUrl: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^https?:\/\/.+/i.test(val),
      "Preview URL must begin with http:// or https://"
    ),
  includedFilesCount: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || (/^\d+$/.test(val) && Number(val) >= 1),
      "Included count must be a whole number of 1 or more."
    ),
});

type QuickUploadFormSchemaValues = z.infer<typeof quickUploadFormSchema>;

export interface QuickUploadDropzoneProps {
  initialAsset?: DigitalAsset | null;
  assetId: string | null;
  mainFile: File | null;
  mainPreviewUrl: string | null;
  detectedTitle: string;
  detectedCategory: AssetCategory;
  detectedFormatLabel?: string;
  detectedResolution?: string;
  status: FastUploadStatus;
  progress: number;
  thumbnail: LocalPreviewItem | null;
  screenshots: LocalPreviewItem[];
  pendingCoverCrop: PendingCoverCropState | null;
  isUploadingThumbnail: boolean;
  isUploadingScreenshots: boolean;
  onFilesDrop: (files: FileList | File[]) => void;
  onSelectThumbnail: (file: File | null) => void;
  onOpenCoverCropper: () => void;
  onCloseCoverCropper: () => void;
  onApplyCoverCrop: (croppedFile: File) => void;
  onAddScreenshots: (files: FileList | File[]) => void;
  onRemoveScreenshot: (id: string) => void;
  onRetryUpload: () => void;
  onResetUpload: () => void;
  onOpenCompleteDetails?: () => void;
  onPublish: (values: QuickPublishFormValues) => Promise<DigitalAsset>;
}

function getInitialShortDescription(asset?: DigitalAsset | null): string {
  const raw = asset?.short_description?.trim() || "";
  if (!raw || raw.startsWith(SMART_UPLOAD_AUTO_SHORT_DESC_PREFIX)) {
    return "";
  }
  return raw;
}

function splitFileNameForOverflow(name: string): { stem: string; ext: string } {
  const trimmed = name.trim();
  const dotIdx = trimmed.lastIndexOf(".");
  if (dotIdx <= 0 || dotIdx === trimmed.length - 1) {
    return { stem: trimmed, ext: "" };
  }
  return {
    stem: trimmed.slice(0, dotIdx),
    ext: trimmed.slice(dotIdx),
  };
}

function getInitialPriceString(asset?: DigitalAsset | null): string {
  if (!asset) return "";
  if (typeof asset.min_price === "number") return String(asset.min_price);
  if (typeof asset.price === "number") return String(asset.price);
  const firstTier = asset.tiers?.[0]?.price;
  if (firstTier !== undefined) return String(firstTier);
  return "";
}

function readInitialMetaString(
  asset: DigitalAsset | null | undefined,
  key: OptionalFieldKey
): string {
  const fromMetadata = asset?.metadata?.[key];
  if (fromMetadata !== undefined) return String(fromMetadata);
  const fromSpecs = asset?.technical_specs?.[key];
  if (
    typeof fromSpecs === "string" ||
    typeof fromSpecs === "number" ||
    typeof fromSpecs === "boolean"
  ) {
    return String(fromSpecs);
  }
  return "";
}

export const QuickUploadDropzone: React.FC<QuickUploadDropzoneProps> = ({
  initialAsset = null,
  assetId,
  mainFile,
  mainPreviewUrl,
  detectedTitle,
  detectedCategory,
  detectedFormatLabel = "",
  detectedResolution = "",
  status,
  progress,
  thumbnail,
  screenshots,
  pendingCoverCrop,
  isUploadingThumbnail,
  isUploadingScreenshots,
  onFilesDrop,
  onSelectThumbnail,
  onOpenCoverCropper,
  onCloseCoverCropper,
  onApplyCoverCrop,
  onAddScreenshots,
  onRemoveScreenshot,
  onRetryUpload,
  onResetUpload,
  onOpenCompleteDetails,
  onPublish,
}) => {
  const baseId = useId();
  const mainInputRef = useRef<HTMLInputElement | null>(null);
  const thumbInputRef = useRef<HTMLInputElement | null>(null);
  const shotsInputRef = useRef<HTMLInputElement | null>(null);

  const [isDragActive, setIsDragActive] = useState(false);
  const [openChips, setOpenChips] = useState<Record<OptionalFieldKey, boolean>>(() => ({
    engineVersion: Boolean(readInitialMetaString(initialAsset, "engineVersion")),
    renderPipeline: Boolean(readInitialMetaString(initialAsset, "renderPipeline")),
    liveDemoUrl: Boolean(readInitialMetaString(initialAsset, "liveDemoUrl")),
    includedFilesCount: Boolean(readInitialMetaString(initialAsset, "includedFilesCount")),
  }));

  const currency = getCurrencyInfo();

  const {
    register,
    handleSubmit,
    control,
    setValue,
    setFocus,
    reset,
    formState: { errors, dirtyFields },
  } = useForm<QuickUploadFormSchemaValues>({
    resolver: zodResolver(quickUploadFormSchema),
    mode: "onBlur",
    defaultValues: {
      title: initialAsset?.title || detectedTitle || "",
      shortDescription: getInitialShortDescription(initialAsset),
      priceInput: getInitialPriceString(initialAsset),
      category: initialAsset?.asset_category || detectedCategory || "OTHER",
      engineVersion: readInitialMetaString(initialAsset, "engineVersion"),
      renderPipeline: readInitialMetaString(initialAsset, "renderPipeline"),
      liveDemoUrl: readInitialMetaString(initialAsset, "liveDemoUrl"),
      includedFilesCount: readInitialMetaString(initialAsset, "includedFilesCount"),
    },
  });

  // Sync auto-detected title & category when a new file is dropped unless user manually edited title
  useEffect(() => {
    if (detectedTitle && !dirtyFields.title) {
      setValue("title", detectedTitle, { shouldValidate: true });
    }
  }, [detectedTitle, dirtyFields.title, setValue]);

  useEffect(() => {
    if (mainFile && !dirtyFields.category) {
      setValue("category", detectedCategory, { shouldValidate: true });
    }
  }, [detectedCategory, dirtyFields.category, mainFile, setValue]);

  useEffect(() => {
    if (detectedCategory === "IMAGE" && detectedResolution && !dirtyFields.engineVersion) {
      setValue("engineVersion", detectedResolution, { shouldValidate: true });
    }
  }, [detectedCategory, detectedResolution, dirtyFields.engineVersion, setValue]);

  const activeCategory = useWatch({ control, name: "category" }) || detectedCategory;
  const watchedTitle = useWatch({ control, name: "title" }) || "";
  const watchedShortDescription = useWatch({ control, name: "shortDescription" }) || "";
  const watchedEngineVersion = useWatch({ control, name: "engineVersion" });
  const watchedRenderPipeline = useWatch({ control, name: "renderPipeline" });
  const watchedLiveDemoUrl = useWatch({ control, name: "liveDemoUrl" });
  const watchedIncludedCount = useWatch({ control, name: "includedFilesCount" });

  const watchedMetaMap: Record<OptionalFieldKey, string> = {
    engineVersion: watchedEngineVersion || "",
    renderPipeline: watchedRenderPipeline || "",
    liveDemoUrl: watchedLiveDemoUrl || "",
    includedFilesCount: watchedIncludedCount || "",
  };

  const categoryFields = CATEGORY_METADATA_CONFIG[activeCategory] || CATEGORY_METADATA_CONFIG.OTHER;
  const activeCategoryOption =
    CATEGORY_OPTIONS.find((opt) => opt.value === activeCategory) ||
    CATEGORY_OPTIONS[CATEGORY_OPTIONS.length - 1];

  const hasActiveAsset = Boolean(mainFile || assetId);
  const customPreviewCount = (thumbnail ? 1 : 0) + screenshots.length;

  const toggleMetadataChip = (key: OptionalFieldKey) => {
    setOpenChips((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleClearAll = () => {
    onResetUpload();
    reset({
      title: "",
      shortDescription: "",
      priceInput: "",
      category: "OTHER",
      engineVersion: "",
      renderPipeline: "",
      liveDemoUrl: "",
      includedFilesCount: "",
    });
    setOpenChips({
      engineVersion: false,
      renderPipeline: false,
      liveDemoUrl: false,
      includedFilesCount: false,
    });
    if (mainInputRef.current) mainInputRef.current.value = "";
    if (thumbInputRef.current) thumbInputRef.current.value = "";
    if (shotsInputRef.current) shotsInputRef.current.value = "";
  };

  const handleFormInvalid = (fieldErrors: FieldErrors<QuickUploadFormSchemaValues>) => {
    const orderedKeys: Array<keyof QuickUploadFormSchemaValues> = [
      "title",
      "priceInput",
      "shortDescription",
      "category",
      "liveDemoUrl",
      "engineVersion",
      "renderPipeline",
      "includedFilesCount",
    ];
    const firstInvalidKey = orderedKeys.find((k) => Boolean(fieldErrors[k]));
    if (firstInvalidKey) {
      setFocus(firstInvalidKey);
    }

    const firstMessage =
      fieldErrors.title?.message ||
      fieldErrors.priceInput?.message ||
      fieldErrors.shortDescription?.message ||
      fieldErrors.category?.message ||
      fieldErrors.liveDemoUrl?.message ||
      fieldErrors.engineVersion?.message ||
      fieldErrors.renderPipeline?.message ||
      fieldErrors.includedFilesCount?.message ||
      "Please review the highlighted fields before publishing.";

    toast.error("Validation Error", {
      description: String(firstMessage),
    });
  };

  const handleValidSubmit = async (values: QuickUploadFormSchemaValues) => {
    if (!hasActiveAsset) {
      toast.error("Asset File Required", {
        description: "Drop your main digital asset package into the upload zone first.",
      });
      return;
    }

    if (status === "UPLOADING") {
      toast.info("Upload Still in Progress", {
        description: `Your asset package is ${progress}% uploaded. Please wait a moment for it to finish.`,
      });
      return;
    }

    if (status === "ERROR") {
      toast.error("Upload Incomplete", {
        description: "Please retry the failed file upload before publishing.",
      });
      return;
    }

    const metadata: AssetMetadata = {};
    if (values.engineVersion.trim()) {
      metadata.engineVersion = values.engineVersion.trim();
    }
    if (values.renderPipeline.trim()) {
      metadata.renderPipeline = values.renderPipeline.trim();
    }
    if (values.liveDemoUrl.trim()) {
      metadata.liveDemoUrl = values.liveDemoUrl.trim();
    }
    if (values.includedFilesCount.trim()) {
      metadata.includedFilesCount = Number(values.includedFilesCount.trim());
    }

    const cleanShort = values.shortDescription.trim();

    await onPublish({
      title: values.title.trim(),
      ...(cleanShort ? { shortDescription: cleanShort } : {}),
      price: Number(values.priceInput),
      category: values.category,
      metadata,
    });
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragActive) {
      setIsDragActive(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFilesDrop(e.dataTransfer.files);
    }
  };

  const categoryLabel = activeCategoryOption.label;
  const rawDisplayFileName =
    mainFile?.name || initialAsset?.files?.[0]?.file_name || initialAsset?.title || "";
  const splitDisplayFile = splitFileNameForOverflow(rawDisplayFileName);

  const progressStateAttr =
    status === "READY" || status === "PUBLISHING"
      ? "ready"
      : status === "ERROR"
      ? "error"
      : "uploading";

  return (
    <>
      <form
        onSubmit={handleSubmit(handleValidSubmit, handleFormInvalid)}
        noValidate
        className="space-y-6"
      >
        {/* Hidden Multi-File Input */}
        <input
          ref={mainInputRef}
          id={`${baseId}-smart-files`}
          name="smartAssetFiles"
          type="file"
          multiple
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onFilesDrop(e.target.files);
              e.target.value = "";
            }
          }}
          className="sr-only"
        />

        {/* Smart Dropzone & Instant File Summary Card */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`rounded-2xl border-2 border-dashed p-4 sm:p-6 transition-colors duration-150 ${
            isDragActive
              ? "border-primary-container bg-primary-container/10"
              : status === "ERROR"
              ? "border-error bg-error-container/15"
              : "border-outline-variant bg-surface-container-lowest hover:border-primary/60"
          }`}
        >
          {!hasActiveAsset ? (
            <button
              type="button"
              onClick={() => mainInputRef.current?.click()}
              className="w-full py-6 sm:py-10 px-4 flex flex-col items-center justify-center text-center gap-3 cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-primary-container"
            >
              <span className="w-14 h-14 rounded-2xl bg-primary-container/15 text-primary flex items-center justify-center shrink-0">
                <Icons.UploadCloud size={28} aria-hidden="true" />
              </span>

              <span className="space-y-1 max-w-xl">
                <span className="block text-headline-sm text-on-surface">
                  Drop any digital asset here, or click to browse
                </span>
                <span className="block text-body-sm text-on-surface-variant">
                  Auto-detects all formats — Video (`.mp4`, `.mov`, `.aep`), Audio (`.mp3`, `.wav`),
                  3D (`.blend`, `.fbx`, `.glb`), Unity, Code, UI Kits, Images, E-Books (`.pdf`,
                  `.epub`), AI Models &amp; ZIP bundles, plus optional `cover.*` and screenshots.
                </span>
              </span>

              <span className="mt-1 inline-flex flex-wrap items-center justify-center gap-2">
                <span className="px-3 py-1 rounded-full bg-surface-container text-on-surface-variant text-badge-caption">
                  Up to 500 MB Package / Media
                </span>
                <span className="px-3 py-1 rounded-full bg-surface-container text-on-surface-variant text-badge-caption">
                  Images: Min 1280×720 px • 4–50 MB
                </span>
                <span className="px-3 py-1 rounded-full bg-surface-container text-on-surface-variant text-badge-caption">
                  Covers &amp; Shots: Min 640×400 px • Max 5 MB
                </span>
              </span>
            </button>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {mainPreviewUrl || thumbnail?.previewUrl ? (
                    <img
                      src={thumbnail?.previewUrl || mainPreviewUrl || ""}
                      alt="Selected asset preview"
                      className="w-12 h-12 rounded-xl object-cover border border-outline-variant shrink-0 bg-surface-container"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-primary-container/15 text-primary flex items-center justify-center shrink-0 border border-outline-variant/50">
                      <Icons.Package size={22} aria-hidden="true" />
                    </div>
                  )}

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary text-badge-caption uppercase">
                        {categoryLabel}
                      </span>
                      {detectedFormatLabel && (
                        <span className="px-2 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant text-badge-caption">
                          {detectedFormatLabel}
                        </span>
                      )}
                      {mainFile && (
                        <span className="text-label-md text-on-surface-variant">
                          {formatBytes(mainFile.size)}
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-full text-badge-caption ${
                          status === "READY" || status === "PUBLISHING"
                            ? "bg-secondary-container text-on-secondary-container"
                            : status === "ERROR"
                            ? "bg-error-container text-on-error-container"
                            : "bg-tertiary-container text-on-tertiary-container"
                        }`}
                      >
                        {status === "UPLOADING"
                          ? `Uploading ${progress}%`
                          : status === "READY"
                          ? "Uploaded & Ready"
                          : status === "PUBLISHING"
                          ? "Publishing..."
                          : "Upload Failed"}
                      </span>
                    </div>

                    <p className="text-label-lg text-on-surface flex whitespace-nowrap min-w-0">
                      <span className="overflow-hidden text-ellipsis">{splitDisplayFile.stem}</span>
                      {splitDisplayFile.ext}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {status === "ERROR" && (
                    <button
                      type="button"
                      onClick={onRetryUpload}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-primary-container text-on-primary text-label-md hover:opacity-90 transition-colors duration-150 cursor-pointer"
                    >
                      <Icons.RotateCcw size={14} aria-hidden="true" />
                      <span>Retry Upload</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => mainInputRef.current?.click()}
                    disabled={status === "PUBLISHING"}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-container-high text-on-surface text-label-md hover:bg-surface-container-highest disabled:opacity-50 transition-colors duration-150 cursor-pointer"
                  >
                    <Icons.Upload size={14} aria-hidden="true" />
                    <span>Replace File</span>
                  </button>

                  {!initialAsset && (
                    <button
                      type="button"
                      onClick={handleClearAll}
                      disabled={status === "PUBLISHING"}
                      aria-label="Clear selected files"
                      className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-surface-container text-on-surface-variant hover:bg-error-container hover:text-on-error-container disabled:opacity-50 transition-colors duration-150 cursor-pointer"
                    >
                      <Icons.Trash2 size={15} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              {/* Semantic Native Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-label-md text-on-surface-variant">
                  <label htmlFor={`${baseId}-upload-progress`}>
                    {status === "UPLOADING"
                      ? "Streaming directly to cloud storage..."
                      : status === "READY" || status === "PUBLISHING"
                      ? "Cloud storage transfer complete"
                      : "Transfer interrupted — click Retry Upload to resume"}
                  </label>
                  <span className="font-semibold text-on-surface">{progress}%</span>
                </div>
                <progress
                  id={`${baseId}-upload-progress`}
                  max={100}
                  value={progress}
                  data-state={progressStateAttr}
                  className="smart-upload-progress w-full h-2.5 block"
                />
              </div>
            </div>
          )}
        </div>

        {/* Minimal Required Fields + Short Description + Dynamic Format Category Card */}
        <div className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-4 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Pre-filled Asset Title */}
            <div className="sm:col-span-2 space-y-1.5 min-w-0">
              <label
                htmlFor={`${baseId}-title`}
                className="block text-label-lg text-on-surface"
              >
                Asset Title <span aria-hidden="true" className="text-primary">*</span>
              </label>
              <input
                id={`${baseId}-title`}
                type="text"
                required
                placeholder="e.g., Sci Fi Pack v2"
                aria-invalid={Boolean(errors.title)}
                {...register("title")}
                className={`w-full min-w-0 px-3.5 py-2.5 rounded-xl border bg-surface-container-low text-body-md text-on-surface placeholder:text-on-surface-variant/60 transition-colors duration-150 ${
                  errors.title ? "border-error" : "border-outline-variant"
                }`}
              />
            </div>

            {/* Price Input */}
            <div className="space-y-1.5 min-w-0">
              <label
                htmlFor={`${baseId}-price`}
                className="block text-label-lg text-on-surface"
              >
                Price ({currency.code}) <span aria-hidden="true" className="text-primary">*</span>
              </label>
              <div
                className={`flex items-center rounded-xl border bg-surface-container-low overflow-hidden transition-colors duration-150 ${
                  errors.priceInput ? "border-error" : "border-outline-variant"
                }`}
              >
                <span className="px-3 py-2.5 bg-surface-container text-label-lg text-on-surface-variant border-r border-outline-variant/50 select-none shrink-0">
                  {currency.symbol}
                </span>
                <input
                  id={`${baseId}-price`}
                  type="text"
                  inputMode="decimal"
                  required
                  placeholder="19.00"
                  aria-invalid={Boolean(errors.priceInput)}
                  {...register("priceInput")}
                  className="w-full min-w-0 px-3 py-2.5 bg-transparent text-body-md text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Short Description Field (Auto-growing Textarea) */}
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor={`${baseId}-short-description`}
                className="block text-label-lg text-on-surface"
              >
                Short Description
              </label>
              <span
                id={`${baseId}-short-desc-hint`}
                className="text-body-sm text-on-surface-variant tabular-nums"
              >
                {watchedShortDescription.trim().length}/450 • Optional (auto-generated if blank)
              </span>
            </div>
            <textarea
              id={`${baseId}-short-description`}
              rows={2}
              maxLength={450}
              placeholder={
                watchedTitle.trim()
                  ? `Briefly summarize what buyers get in "${watchedTitle.trim()}" (10–450 characters)...`
                  : "Briefly summarize what buyers get in this digital asset (10–450 characters, or leave blank to auto-generate)..."
              }
              aria-describedby={`${baseId}-short-desc-hint`}
              aria-invalid={Boolean(errors.shortDescription)}
              {...register("shortDescription")}
              className={`[field-sizing:content] h-auto w-full min-h-[3lh] max-h-[8lh] min-w-0 px-3.5 py-2.5 rounded-xl border bg-surface-container-low text-body-md text-on-surface placeholder:text-on-surface-variant/60 transition-colors duration-150 ${
                errors.shortDescription ? "border-error" : "border-outline-variant"
              }`}
            />
          </div>

          {/* Comprehensive Detected Format Category Selector Pills */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="block text-label-md text-on-surface-variant">
                Detected Format Category (All Upload Types)
              </span>
              {detectedFormatLabel && (
                <span className="text-body-sm text-primary font-medium">
                  Auto-detected: {detectedFormatLabel}
                </span>
              )}
            </div>
            <div
              role="radiogroup"
              aria-label="Asset format category"
              className="flex flex-wrap gap-2"
            >
              {CATEGORY_OPTIONS.map((option) => {
                const isSelected = activeCategory === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() =>
                      setValue("category", option.value, {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                    className={`px-3 py-1.5 rounded-full text-label-md border transition-colors duration-150 cursor-pointer ${
                      isSelected
                        ? "bg-primary-container text-on-primary border-primary-container"
                        : "bg-surface-container-low text-on-surface-variant border-outline-variant/60 hover:bg-surface-container-high hover:text-on-surface"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            <p className="text-body-sm text-on-surface-variant">
              <strong className="text-on-surface">{activeCategoryOption.label}:</strong>{" "}
              {activeCategoryOption.extensionsHint}
            </p>
          </div>

          {/* Dynamic Optional Metadata Chips (Tailored per Upload Category) */}
          <div className="space-y-3 pt-2 border-t border-outline-variant/30">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-label-md text-on-surface-variant">
                Optional {categoryLabel} Details
              </span>
              <span className="text-body-sm text-on-surface-variant">
                Click a chip to add quick specs
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {categoryFields.map((field) => {
                const hasValue = Boolean(watchedMetaMap[field.key].trim());
                const isExpanded = Boolean(openChips[field.key] || hasValue);
                return (
                  <button
                    key={field.key}
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => toggleMetadataChip(field.key)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-label-md border transition-colors duration-150 cursor-pointer ${
                      isExpanded
                        ? "bg-secondary-container text-on-secondary-container border-secondary/40"
                        : "bg-surface-container-low text-on-surface border-outline-variant/60 hover:bg-surface-container-high"
                    }`}
                  >
                    {isExpanded ? (
                      <Icons.Check size={13} aria-hidden="true" />
                    ) : (
                      <Icons.Plus size={13} aria-hidden="true" />
                    )}
                    <span>{field.chipLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Expanded Optional Metadata Inputs */}
            {categoryFields.some(
              (f) => openChips[f.key] || Boolean(watchedMetaMap[f.key].trim())
            ) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                {categoryFields.map((field) => {
                  const isVisible =
                    openChips[field.key] || Boolean(watchedMetaMap[field.key].trim());
                  if (!isVisible) return null;

                  const fieldError = errors[field.key];
                  const inputId = `${baseId}-meta-${field.key}`;

                  return (
                    <div
                      key={field.key}
                      className="p-3.5 rounded-xl bg-surface-container-low border border-outline-variant/40 space-y-2 min-w-0"
                    >
                      <label
                        htmlFor={inputId}
                        className="block text-label-md text-on-surface"
                      >
                        {field.inputLabel}
                      </label>

                      <input
                        id={inputId}
                        type={field.key === "liveDemoUrl" ? "url" : "text"}
                        inputMode={field.key === "includedFilesCount" ? "numeric" : "text"}
                        autoCorrect={field.key === "liveDemoUrl" ? "off" : undefined}
                        autoCapitalize={field.key === "liveDemoUrl" ? "none" : undefined}
                        spellCheck={field.key === "liveDemoUrl" ? false : undefined}
                        placeholder={field.placeholder}
                        aria-invalid={Boolean(fieldError)}
                        {...register(field.key)}
                        className={`w-full min-w-0 px-3 py-2 rounded-lg border bg-surface-container-lowest text-body-sm text-on-surface placeholder:text-on-surface-variant/60 transition-colors duration-150 ${
                          fieldError ? "border-error" : "border-outline-variant/70"
                        }`}
                      />

                      {field.presets && field.presets.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {field.presets.map((preset) => {
                            const isPresetActive = watchedMetaMap[field.key] === preset;
                            return (
                              <button
                                key={preset}
                                type="button"
                                onClick={() =>
                                  setValue(field.key, preset, {
                                    shouldDirty: true,
                                    shouldValidate: true,
                                  })
                                }
                                className={`px-2.5 py-0.5 rounded-full text-badge-caption transition-colors duration-150 cursor-pointer ${
                                  isPresetActive
                                    ? "bg-primary-container text-on-primary"
                                    : "bg-surface-container-high text-on-surface-variant hover:text-on-surface"
                                }`}
                              >
                                {preset}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Collapsible Override Drawer using native <details>/<summary> */}
          <details className="group rounded-xl border border-outline-variant/50 bg-surface-container-low">
            <summary className="list-none [&::-webkit-details-marker]:hidden flex flex-wrap items-center justify-between gap-2 p-3.5 sm:px-4 cursor-pointer select-none text-label-lg text-on-surface hover:bg-surface-container/60 rounded-xl transition-colors duration-150">
              <span className="inline-flex items-center gap-2 min-w-0">
                <Icons.ChevronDown
                  size={16}
                  aria-hidden="true"
                  className="-rotate-90 group-open:rotate-0 transition-transform duration-150 text-primary shrink-0"
                />
                <span className="truncate">Customize Previews (Optional)</span>
                {customPreviewCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-primary-container text-on-primary text-badge-caption">
                    {customPreviewCount} selected
                  </span>
                )}
              </span>
              <span className="text-body-sm text-on-surface-variant">
                Auto-generated from package if left blank
              </span>
            </summary>

            <div className="p-4 pt-2 border-t border-outline-variant/30 space-y-4">
              <p className="text-body-sm text-on-surface-variant">
                Cover thumbnails and showcase screenshots are automatically generated if you skip
                this section. Custom PNG, JPG, or WebP images require at least{" "}
                <strong className="text-on-surface">640 × 400 px</strong> and{" "}
                <strong className="text-on-surface">max 5 MB</strong> each (non-16:10/16:9 covers
                open the interactive cropper automatically).
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Decoupled Cover Thumbnail Override */}
                <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 space-y-3 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={`${baseId}-custom-thumb`}
                      className="text-label-md text-on-surface"
                    >
                      Cover Thumbnail (16:10 • Max 5 MB)
                    </label>
                    {isUploadingThumbnail && (
                      <span className="text-badge-caption text-primary">
                        Uploading {thumbnail?.progress ?? 0}%
                      </span>
                    )}
                  </div>

                  <input
                    ref={thumbInputRef}
                    id={`${baseId}-custom-thumb`}
                    name="customThumbnail"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        onSelectThumbnail(file);
                        e.target.value = "";
                      }
                    }}
                    className="sr-only"
                  />

                  {thumbnail ? (
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={thumbnail.previewUrl}
                        alt="Custom cover thumbnail preview"
                        width={160}
                        height={100}
                        className="w-20 aspect-16/10 rounded-lg object-cover border border-outline-variant shrink-0 bg-surface-container"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-body-sm text-on-surface truncate">
                          {thumbnail.fileName}
                        </p>
                        {thumbnail.fileSize > 0 && (
                          <p className="text-label-md text-on-surface-variant">
                            {formatBytes(thumbnail.fileSize)}
                            {thumbnail.width && thumbnail.height
                              ? ` • ${thumbnail.width}×${thumbnail.height}`
                              : ""}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          <button
                            type="button"
                            onClick={onOpenCoverCropper}
                            className="px-2.5 py-1 rounded-lg bg-surface-container-high text-on-surface text-badge-caption hover:bg-surface-container-highest transition-colors duration-150 cursor-pointer"
                          >
                            Crop
                          </button>
                          <button
                            type="button"
                            onClick={() => thumbInputRef.current?.click()}
                            className="px-2.5 py-1 rounded-lg bg-surface-container-high text-on-surface text-badge-caption hover:bg-surface-container-highest transition-colors duration-150 cursor-pointer"
                          >
                            Replace
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectThumbnail(null)}
                            className="px-2.5 py-1 rounded-lg bg-error-container text-on-error-container text-badge-caption hover:opacity-90 transition-colors duration-150 cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => thumbInputRef.current?.click()}
                      className="w-full py-4 px-3 rounded-xl border border-dashed border-outline-variant hover:border-primary text-body-sm text-on-surface-variant hover:text-on-surface flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer"
                    >
                      <Icons.Image size={16} aria-hidden="true" className="text-primary" />
                      <span>Choose Cover Image</span>
                    </button>
                  )}
                </div>

                {/* Decoupled Parallel Screenshots Override */}
                <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-outline-variant/40 space-y-3 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={`${baseId}-custom-shots`}
                      className="text-label-md text-on-surface"
                    >
                      Gallery Screenshots ({screenshots.length})
                    </label>
                    {isUploadingScreenshots && (
                      <span className="text-badge-caption text-primary">
                        Uploading in parallel...
                      </span>
                    )}
                  </div>

                  <input
                    ref={shotsInputRef}
                    id={`${baseId}-custom-shots`}
                    name="customScreenshots"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    multiple
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        onAddScreenshots(e.target.files);
                        e.target.value = "";
                      }
                    }}
                    className="sr-only"
                  />

                  <button
                    type="button"
                    onClick={() => shotsInputRef.current?.click()}
                    className="w-full py-3 px-3 rounded-xl border border-dashed border-outline-variant hover:border-primary text-body-sm text-on-surface-variant hover:text-on-surface flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer"
                  >
                    <Icons.Plus size={16} aria-hidden="true" className="text-primary" />
                    <span>Add Screenshots</span>
                  </button>

                  {screenshots.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 pt-1">
                      {screenshots.map((shot) => (
                        <div
                          key={shot.id}
                          className="relative group/shot aspect-square rounded-lg overflow-hidden border border-outline-variant/50 bg-surface-container"
                        >
                          <img
                            src={shot.previewUrl}
                            alt={`Screenshot ${shot.fileName}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => onRemoveScreenshot(shot.id)}
                            aria-label={`Remove screenshot ${shot.fileName}`}
                            className="absolute top-1 right-1 w-6 h-6 rounded-full bg-inverse-surface/85 text-inverse-on-surface flex items-center justify-center hover:bg-error hover:text-on-error transition-colors duration-150 cursor-pointer"
                          >
                            <Icons.Close size={12} aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </details>

          {/* Primary Publish Action Bar + Full Details Option */}
          <div className="pt-2 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 border-t border-outline-variant/30">
            <div className="space-y-0.5 min-w-0">
              <p className="text-body-sm text-on-surface-variant">
                {status === "UPLOADING"
                  ? `Uploading asset in background (${progress}%) — fill in your details while we finish.`
                  : status === "READY"
                  ? "Ready for instant one-click publishing, or open the full editor for tags, custom tiers & full docs."
                  : status === "PUBLISHING"
                  ? "Saving metadata and publishing your asset..."
                  : "Drop your asset package above to begin automatic background upload."}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
              {onOpenCompleteDetails && assetId && (
                <button
                  type="button"
                  onClick={onOpenCompleteDetails}
                  disabled={status === "UPLOADING" || status === "PUBLISHING"}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-low text-on-surface text-label-md hover:bg-surface-container-high disabled:opacity-50 transition-colors duration-150 cursor-pointer"
                >
                  <Icons.Edit size={15} aria-hidden="true" />
                  <span>Complete All Info</span>
                </button>
              )}

              <button
                type="submit"
                disabled={!hasActiveAsset || status === "UPLOADING" || status === "PUBLISHING"}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary-container text-on-primary text-label-lg hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-150 cursor-pointer"
              >
                {status === "PUBLISHING" ? (
                  <>
                    <Icons.RotateCcw size={16} aria-hidden="true" className="animate-spin" />
                    <span>Publishing...</span>
                  </>
                ) : status === "UPLOADING" ? (
                  <>
                    <Icons.UploadCloud size={16} aria-hidden="true" />
                    <span>Uploading ({progress}%)...</span>
                  </>
                ) : (
                  <>
                    <Icons.Sparkles size={16} aria-hidden="true" />
                    <span>Publish Asset</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Interactive 16:10 Cover Thumbnail Cropper Dialog */}
      <CoverCropModal
        isOpen={Boolean(pendingCoverCrop)}
        imageSrc={pendingCoverCrop?.sourceUrl ?? null}
        fileName={pendingCoverCrop?.file.name}
        originalDimensions={
          pendingCoverCrop
            ? { width: pendingCoverCrop.width, height: pendingCoverCrop.height }
            : null
        }
        onClose={onCloseCoverCropper}
        onCropComplete={onApplyCoverCrop}
      />
    </>
  );
};

export default QuickUploadDropzone;
