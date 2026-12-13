// src/features/seller-dashboard/pages/CompleteAssetDetailsPage.tsx
import React, { useId, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch, type FieldErrors } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  assetService,
  type CategoryTaxonomyNode,
} from "../../../services/v1/assetService.ts";
import { queryKeys } from "../../../services/queryKeys.ts";
import { useCategoryTaxonomy } from "../../../hooks/useCategoryTaxonomy.ts";
import { useDebounce } from "../../../hooks/useDebounce.ts";
import { Icons } from "../../../lib/icons/index.ts";
import { Badge, Skeleton } from "../../../components/ui/index.ts";
import { formatBytes } from "../../../utils/file.ts";
import { formatCurrency, getCurrencyInfo } from "../../../utils/currency.ts";
import { formatDate } from "../../../utils/date.ts";
import { getHumanErrorMessage } from "../../../utils/errors.ts";
import type {
  AssetCategory,
  AssetMetadata,
  AssetStatus,
  AssetTierInput,
  CompleteAssetUpdatePayload,
  CustomPreviewPayload,
  DigitalAsset,
} from "../../../types/asset.ts";
import { useFastAssetUpload } from "../hooks/useFastAssetUpload.ts";
import {
  ALL_CATEGORY_VALUES,
  CATEGORY_METADATA_CONFIG,
  CATEGORY_OPTIONS,
  SMART_UPLOAD_AUTO_SHORT_DESC_PREFIX,
} from "../utils/assetCategoryConfig.ts";
import { CoverCropModal } from "../components/CoverCropModal.tsx";

const RESERVED_SPEC_KEYS = new Set([
  "assetCategory",
  "metadata",
  "pendingUpload",
  "version",
  "engineVersion",
  "renderPipeline",
  "liveDemoUrl",
  "includedFilesCount",
]);

type EditorSectionId = "overview" | "taxonomy" | "pricing" | "specs" | "media";

const EDITOR_TABS: ReadonlyArray<{
  id: EditorSectionId;
  label: string;
}> = [
  { id: "overview", label: "1. Overview & Descriptions" },
  { id: "taxonomy", label: "2. Category & Tags" },
  { id: "pricing", label: "3. License Tiers" },
  { id: "specs", label: "4. Technical Specs" },
  { id: "media", label: "5. Files & Previews" },
];

interface FlattenedCategoryOption {
  id: number;
  label: string;
}

function flattenCategoryOptions(
  nodes: CategoryTaxonomyNode[],
  prefix = ""
): FlattenedCategoryOption[] {
  const list: FlattenedCategoryOption[] = [];
  for (const node of nodes) {
    const label = prefix ? `${prefix} › ${node.name}` : node.name;
    list.push({ id: node.id, label });
    if (node.children && node.children.length > 0) {
      list.push(...flattenCategoryOptions(node.children, label));
    }
  }
  return list;
}

function slugifyText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function splitFileName(name: string): { stem: string; ext: string } {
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

function calculateAssetCompletion(asset: DigitalAsset): {
  percent: number;
  completedCount: number;
  totalCount: number;
  missingLabels: string[];
} {
  const missingLabels: string[] = [];
  const totalCount = 6;

  // 1. Core Title & Slug
  if (!asset.title?.trim() || !asset.slug?.trim()) {
    missingLabels.push("Title & URL Slug");
  }

  // 2. Deliverable File
  const hasFile =
    (asset.file_count ?? asset.files?.length ?? 0) > 0 || Boolean(asset.storage_path);
  if (!hasFile) {
    missingLabels.push("Deliverable File");
  }

  // 3. Custom Short Description
  const shortDesc = asset.short_description?.trim() || "";
  const isAutoShortDesc =
    !shortDesc ||
    shortDesc.startsWith(SMART_UPLOAD_AUTO_SHORT_DESC_PREFIX) ||
    shortDesc.endsWith("package ready for instant download.");
  if (isAutoShortDesc) {
    missingLabels.push("Custom Short Description");
  }

  // 4. Full Description
  if (!asset.full_description || asset.full_description.trim().length < 20) {
    missingLabels.push("Full Description");
  }

  // 5. Discovery Tags (at least 2 meaningful tags)
  if (!asset.tags || asset.tags.length < 2) {
    missingLabels.push("Discovery Tags");
  }

  // 6. Gallery Screenshots or Custom Multi-Tier Licensing
  const shotCount =
    asset.screenshot_count ??
    asset.media?.filter((m) => m.media_type === "screenshot").length ??
    0;
  const tierCount = asset.tiers?.length ?? 0;
  if (shotCount === 0 && tierCount < 2) {
    missingLabels.push("Gallery Previews / License Tiers");
  }

  const completedCount = totalCount - missingLabels.length;
  const percent = Math.round((completedCount / totalCount) * 100);

  return { percent, completedCount, totalCount, missingLabels };
}

const completeAssetFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Asset title must be at least 3 characters.")
      .max(180, "Asset title cannot exceed 180 characters."),
    slug: z
      .string()
      .trim()
      .min(2, "Custom URL slug must be at least 2 characters.")
      .max(180, "URL slug cannot exceed 180 characters.")
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "URL slug may only contain lowercase letters, numbers, and single hyphens."
      ),
    categoryId: z.string().min(1, "Please select a marketplace category."),
    category: z.enum(ALL_CATEGORY_VALUES),
    shortDescription: z
      .string()
      .trim()
      .min(10, "Short description must be at least 10 characters.")
      .max(450, "Short description cannot exceed 450 characters."),
    fullDescription: z
      .string()
      .trim()
      .max(12000, "Full description cannot exceed 12,000 characters."),
    version: z
      .string()
      .trim()
      .min(1, "Release version is required (e.g., 1.0.0).")
      .max(50, "Release version cannot exceed 50 characters."),
    engineVersion: z.string().trim().max(80, "Compatibility value cannot exceed 80 characters."),
    renderPipeline: z.string().trim().max(60, "Format detail cannot exceed 60 characters."),
    liveDemoUrl: z
      .string()
      .trim()
      .refine(
        (val) => val === "" || /^https?:\/\/.+/i.test(val),
        "Preview / Demo URL must begin with http:// or https://"
      ),
    includedFilesCount: z
      .string()
      .trim()
      .refine(
        (val) => val === "" || (/^\d+$/.test(val) && Number(val) >= 1),
        "Included files count must be a whole number of 1 or more."
      ),
    personalPrice: z
      .string()
      .trim()
      .min(1, "Personal license price is required (enter 0 for free).")
      .refine((v) => {
        const n = Number(v);
        return Number.isFinite(n) && n >= 0 && n <= 100000;
      }, "Personal tier price must be between 0 and 100,000."),
    personalTerms: z.string().trim().max(500, "Personal license summary cannot exceed 500 characters."),
    enableCommercial: z.boolean(),
    commercialPrice: z.string().trim(),
    commercialTerms: z
      .string()
      .trim()
      .max(500, "Commercial license summary cannot exceed 500 characters."),
    enableExtended: z.boolean(),
    extendedPrice: z.string().trim(),
    extendedTerms: z
      .string()
      .trim()
      .max(500, "Extended license summary cannot exceed 500 characters."),
  })
  .superRefine((data, ctx) => {
    if (data.enableCommercial) {
      const n = Number(data.commercialPrice);
      if (!data.commercialPrice || !Number.isFinite(n) || n < 0 || n > 100000) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["commercialPrice"],
          message: "Enter a valid Commercial license price between 0 and 100,000.",
        });
      }
    }
    if (data.enableExtended) {
      const n = Number(data.extendedPrice);
      if (!data.extendedPrice || !Number.isFinite(n) || n < 0 || n > 100000) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["extendedPrice"],
          message: "Enter a valid Extended license price between 0 and 100,000.",
        });
      }
    }
  });

type CompleteAssetFormValues = z.infer<typeof completeAssetFormSchema>;

interface CustomSpecRow {
  id: string;
  key: string;
  value: string;
}

function readSpecString(asset: DigitalAsset, key: string): string {
  const fromMeta = asset.metadata?.[key];
  if (fromMeta !== undefined) return String(fromMeta);
  const fromSpecs = asset.technical_specs?.[key];
  if (
    typeof fromSpecs === "string" ||
    typeof fromSpecs === "number" ||
    typeof fromSpecs === "boolean"
  ) {
    return String(fromSpecs);
  }
  return "";
}

function extractCustomSpecRows(asset: DigitalAsset): CustomSpecRow[] {
  const rows: CustomSpecRow[] = [];
  if (!asset.technical_specs || typeof asset.technical_specs !== "object") {
    return rows;
  }
  for (const [key, val] of Object.entries(asset.technical_specs)) {
    if (RESERVED_SPEC_KEYS.has(key)) continue;
    if (
      typeof val === "string" ||
      typeof val === "number" ||
      typeof val === "boolean"
    ) {
      rows.push({
        id: `spec-${key}-${rows.length}`,
        key,
        value: String(val),
      });
    }
  }
  return rows;
}

interface AssetCompleteEditorWorkspaceProps {
  asset: DigitalAsset;
  categoryOptions: FlattenedCategoryOption[];
  onSwitchAssetClick: () => void;
  onSaved: (updated: DigitalAsset) => void;
}

const AssetCompleteEditorWorkspace: React.FC<AssetCompleteEditorWorkspaceProps> = ({
  asset,
  categoryOptions,
  onSwitchAssetClick,
  onSaved,
}) => {
  const baseId = useId();
  const queryClient = useQueryClient();
  const tabRefs = useRef<Record<EditorSectionId, HTMLButtonElement | null>>({
    overview: null,
    taxonomy: null,
    pricing: null,
    specs: null,
    media: null,
  });
  const mainFileInputRef = useRef<HTMLInputElement | null>(null);
  const thumbInputRef = useRef<HTMLInputElement | null>(null);
  const shotsInputRef = useRef<HTMLInputElement | null>(null);

  const [activeSection, setActiveSection] = useState<EditorSectionId>("overview");
  const [tags, setTags] = useState<string[]>(() =>
    Array.isArray(asset.tags) ? asset.tags.filter(Boolean) : []
  );
  const [tagDraft, setTagDraft] = useState("");
  const [customSpecs, setCustomSpecs] = useState<CustomSpecRow[]>(() =>
    extractCustomSpecRows(asset)
  );
  const [targetSaveStatus, setTargetSaveStatus] = useState<"draft" | "published">(
    asset.status === "draft" ? "published" : asset.status === "published" ? "published" : "draft"
  );

  const uploadState = useFastAssetUpload({
    initialAsset: asset,
  });

  const currency = getCurrencyInfo();

  const personalTier = asset.tiers?.find((t) => t.tier_type === "personal") ?? asset.tiers?.[0];
  const commercialTier = asset.tiers?.find((t) => t.tier_type === "commercial");
  const extendedTier = asset.tiers?.find((t) => t.tier_type === "extended");

  const initialVersion =
    asset.files?.[0]?.version ||
    readSpecString(asset, "version") ||
    "1.0.0";

  const {
    register,
    handleSubmit,
    control,
    setValue,
    setFocus,
    formState: { errors },
  } = useForm<CompleteAssetFormValues>({
    resolver: zodResolver(completeAssetFormSchema),
    defaultValues: {
      title: asset.title || "",
      slug: asset.slug || slugifyText(asset.title || ""),
      categoryId: String(asset.category_id || categoryOptions[0]?.id || 1),
      category:
        asset.asset_category ||
        ((asset.technical_specs?.assetCategory as AssetCategory | undefined) ?? "OTHER"),
      shortDescription: asset.short_description || "",
      fullDescription: asset.full_description || "",
      version: initialVersion,
      engineVersion: readSpecString(asset, "engineVersion"),
      renderPipeline: readSpecString(asset, "renderPipeline"),
      liveDemoUrl: readSpecString(asset, "liveDemoUrl"),
      includedFilesCount: readSpecString(asset, "includedFilesCount"),
      personalPrice:
        personalTier !== undefined
          ? String(personalTier.price)
          : typeof asset.min_price === "number"
          ? String(asset.min_price)
          : "0",
      personalTerms:
        personalTier?.license_terms_summary ||
        "Permits use in 1 personal non-commercial project or portfolio display.",
      enableCommercial: Boolean(commercialTier),
      commercialPrice: commercialTier ? String(commercialTier.price) : "",
      commercialTerms:
        commercialTier?.license_terms_summary ||
        "Permits use in 1 commercial or client project. Sublicensing prohibited.",
      enableExtended: Boolean(extendedTier),
      extendedPrice: extendedTier ? String(extendedTier.price) : "",
      extendedTerms:
        extendedTier?.license_terms_summary ||
        "Permits unlimited commercial distribution, SaaS integration, and broadcast rights.",
    },
  });

  const watchedTitle = useWatch({ control, name: "title" }) || "";
  const watchedShortDesc = useWatch({ control, name: "shortDescription" }) || "";
  const watchedFullDesc = useWatch({ control, name: "fullDescription" }) || "";
  const watchedCategory = useWatch({ control, name: "category" }) || "OTHER";
  const watchedPersonalPrice = useWatch({ control, name: "personalPrice" }) || "0";
  const watchedEnableCommercial = useWatch({ control, name: "enableCommercial" });
  const watchedEnableExtended = useWatch({ control, name: "enableExtended" });

  const categoryFields =
    CATEGORY_METADATA_CONFIG[watchedCategory] || CATEGORY_METADATA_CONFIG.OTHER;
  const activeCategoryOption =
    CATEGORY_OPTIONS.find((c) => c.value === watchedCategory) ||
    CATEGORY_OPTIONS[CATEGORY_OPTIONS.length - 1];

  const selectSection = (sectionId: EditorSectionId) => {
    setActiveSection(sectionId);
    const btn = tabRefs.current[sectionId];
    btn?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  const handleAddTag = (rawTag?: string) => {
    const candidate = (rawTag ?? tagDraft)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_ ]+/g, "")
      .replace(/\s+/g, "-");
    if (!candidate) return;
    if (tags.length >= 15) {
      toast.info("Maximum Tags Reached", {
        description: "Each digital asset can have up to 15 discovery tags.",
      });
      return;
    }
    if (tags.includes(candidate)) {
      setTagDraft("");
      return;
    }
    setTags((prev) => [...prev, candidate]);
    setTagDraft("");
  };

  const handleRemoveTag = (target: string) => {
    setTags((prev) => prev.filter((t) => t !== target));
  };

  const handleAddCustomSpec = () => {
    if (customSpecs.length >= 12) {
      toast.info("Specification Limit Reached", {
        description: "You can add up to 12 custom technical specification rows.",
      });
      return;
    }
    setCustomSpecs((prev) => [
      ...prev,
      { id: `spec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, key: "", value: "" },
    ]);
  };

  const saveCompleteMutation = useMutation({
    mutationFn: async ({
      values,
      desiredStatus,
    }: {
      values: CompleteAssetFormValues;
      desiredStatus: "draft" | "published";
    }) => {
      if (uploadState.status === "UPLOADING") {
        throw new Error(
          `Main deliverable upload is still in progress (${uploadState.progress}%). Please wait for it to finish.`
        );
      }
      if (uploadState.isUploadingThumbnail || uploadState.isUploadingScreenshots) {
        throw new Error(
          "Preview images are still uploading. Please wait a moment for transfer completion."
        );
      }

      const tiers: AssetTierInput[] = [
        {
          tierType: "personal",
          price: Number(Number(values.personalPrice).toFixed(2)),
          ...(values.personalTerms.trim()
            ? { licenseTermsSummary: values.personalTerms.trim() }
            : {}),
        },
      ];

      if (values.enableCommercial) {
        tiers.push({
          tierType: "commercial",
          price: Number(Number(values.commercialPrice).toFixed(2)),
          ...(values.commercialTerms.trim()
            ? { licenseTermsSummary: values.commercialTerms.trim() }
            : {}),
        });
      }

      if (values.enableExtended) {
        tiers.push({
          tierType: "extended",
          price: Number(Number(values.extendedPrice).toFixed(2)),
          ...(values.extendedTerms.trim()
            ? { licenseTermsSummary: values.extendedTerms.trim() }
            : {}),
        });
      }

      const metadata: AssetMetadata = {};
      if (values.engineVersion.trim()) metadata.engineVersion = values.engineVersion.trim();
      if (values.renderPipeline.trim()) metadata.renderPipeline = values.renderPipeline.trim();
      if (values.liveDemoUrl.trim()) metadata.liveDemoUrl = values.liveDemoUrl.trim();
      if (values.includedFilesCount.trim()) {
        metadata.includedFilesCount = Number(values.includedFilesCount.trim());
      }

      const technicalSpecs: Record<string, unknown> = {};
      for (const row of customSpecs) {
        const cleanKey = row.key.trim();
        const cleanVal = row.value.trim();
        if (cleanKey && cleanVal && !RESERVED_SPEC_KEYS.has(cleanKey)) {
          technicalSpecs[cleanKey] = cleanVal;
        }
      }

      const customPreviews: CustomPreviewPayload[] = [];
      if (uploadState.thumbnail) {
        customPreviews.push({
          fileName: uploadState.thumbnail.fileName,
          mimeType: uploadState.thumbnail.mimeType,
          fileSize: uploadState.thumbnail.fileSize,
          type: "thumbnail",
          storageKey: uploadState.thumbnail.storageKey,
          url: uploadState.thumbnail.remoteUrl,
        });
      }
      for (const shot of uploadState.screenshots) {
        customPreviews.push({
          fileName: shot.fileName,
          mimeType: shot.mimeType,
          fileSize: shot.fileSize,
          type: "screenshot",
          storageKey: shot.storageKey,
          url: shot.remoteUrl,
        });
      }

      const screenshotUrls = uploadState.screenshots
        .map((s) => s.remoteUrl)
        .filter((u): u is string => Boolean(u));

      const payload: CompleteAssetUpdatePayload = {
        title: values.title.trim(),
        slug: values.slug.trim(),
        categoryId: Number(values.categoryId),
        category: values.category,
        shortDescription: values.shortDescription.trim(),
        fullDescription: values.fullDescription.trim() || null,
        tags,
        tiers,
        metadata,
        technicalSpecs,
        replaceTechnicalSpecs: true,
        version: values.version.trim(),
        status: desiredStatus,
        ...(uploadState.thumbnail?.remoteUrl
          ? { thumbnailUrl: uploadState.thumbnail.remoteUrl }
          : {}),
        screenshotUrls,
        ...(customPreviews.length > 0 ? { customPreviews } : {}),
      };

      return assetService.updateAssetComplete(asset.id, payload);
    },
    onSuccess: async (updatedAsset, vars) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.assets.all }),
        queryClient.invalidateQueries({ queryKey: ["seller", "assets"] }),
      ]);
      const isPendingApproval = updatedAsset.status === "pending";
      toast.success(
        isPendingApproval
          ? "Asset Submitted for Admin Review!"
          : vars.desiredStatus === "published"
          ? "Complete Asset Information Published!"
          : "Draft Asset Information Saved",
        {
          description: isPendingApproval
            ? `"${updatedAsset.title}" has been submitted and is awaiting administrator approval.`
            : `"${updatedAsset.title}" has been updated with all product details.`,
        }
      );
      onSaved(updatedAsset);
    },
    onError: (err) => {
      const msg = getHumanErrorMessage(
        err,
        "Unable to save complete asset details right now. Please try again."
      );
      toast.error("Save Failed", { description: msg });
    },
  });

  const handleFormInvalid = (fieldErrors: FieldErrors<CompleteAssetFormValues>) => {
    const fieldToTab: Array<{
      key: keyof CompleteAssetFormValues;
      tab: EditorSectionId;
    }> = [
      { key: "title", tab: "overview" },
      { key: "slug", tab: "overview" },
      { key: "shortDescription", tab: "overview" },
      { key: "fullDescription", tab: "overview" },
      { key: "categoryId", tab: "taxonomy" },
      { key: "category", tab: "taxonomy" },
      { key: "personalPrice", tab: "pricing" },
      { key: "personalTerms", tab: "pricing" },
      { key: "commercialPrice", tab: "pricing" },
      { key: "commercialTerms", tab: "pricing" },
      { key: "extendedPrice", tab: "pricing" },
      { key: "extendedTerms", tab: "pricing" },
      { key: "version", tab: "specs" },
      { key: "engineVersion", tab: "specs" },
      { key: "renderPipeline", tab: "specs" },
      { key: "liveDemoUrl", tab: "specs" },
      { key: "includedFilesCount", tab: "specs" },
    ];

    const firstInvalid = fieldToTab.find((entry) => Boolean(fieldErrors[entry.key]));
    if (firstInvalid) {
      setActiveSection(firstInvalid.tab);
      setTimeout(() => {
        setFocus(firstInvalid.key);
      }, 0);
    }

    const firstMsg =
      (firstInvalid && fieldErrors[firstInvalid.key]?.message) ||
      "Please review the highlighted fields before saving.";
    toast.error("Validation Error", {
      description: String(firstMsg),
    });
  };

  const activeFileName =
    uploadState.mainFile?.name || asset.files?.[0]?.file_name || asset.title;
  const splitActiveFile = splitFileName(activeFileName);
  const activeFileSize =
    uploadState.mainFile?.size ??
    (asset.files?.[0]?.file_size_bytes ? Number(asset.files[0].file_size_bytes) : 0);

  const completionInfo = calculateAssetCompletion({
    ...asset,
    title: watchedTitle,
    short_description: watchedShortDesc,
    full_description: watchedFullDesc || null,
    tags,
    screenshot_count: uploadState.screenshots.length,
    tiers: [
      { id: "p", tier_type: "personal", price: Number(watchedPersonalPrice) || 0 },
      ...(watchedEnableCommercial
        ? [{ id: "c", tier_type: "commercial" as const, price: 0 }]
        : []),
      ...(watchedEnableExtended
        ? [{ id: "e", tier_type: "extended" as const, price: 0 }]
        : []),
    ],
  });

  const suggestedTags = useMemo(() => {
    const map: Record<AssetCategory, string[]> = {
      UNITY: ["unity", "gamedev", "urp", "hdrp", "prefabs", "3d-game"],
      BLENDER: ["blender", "3d-model", "pbr", "cycles", "fbx", "glb"],
      VIDEO: ["video", "4k", "motion-graphics", "footage", "after-effects", "luts"],
      AUDIO: ["royalty-free", "sfx", "wav", "loops", "ambient", "soundtrack"],
      THEME: ["react", "nextjs", "tailwind", "responsive", "landing-page", "saas"],
      CODE: ["typescript", "nodejs", "boilerplate", "api", "automation", "plugin"],
      UI_KIT: ["figma", "ui-kit", "design-system", "wireframe", "icons", "typography"],
      IMAGE: ["4k-uhd", "illustration", "textures", "wallpaper", "vector", "print-ready"],
      EBOOK: ["ebook", "pdf-guide", "notion-template", "pitch-deck", "spreadsheet"],
      AI_PROMPT: ["prompts", "chatgpt", "midjourney", "lora", "n8n-workflow", "comfyui"],
      OTHER: ["digital-pack", "bundle", "creator-toolkit", "instant-download"],
    };
    return (map[watchedCategory] || map.OTHER).filter((t) => !tags.includes(t));
  }, [tags, watchedCategory]);

  return (
    <>
      <form
        aria-labelledby={`${baseId}-editor-heading`}
        onSubmit={handleSubmit(
          (values) =>
            saveCompleteMutation.mutate({
              values,
              desiredStatus: targetSaveStatus,
            }),
          handleFormInvalid
        )}
        noValidate
        className="space-y-5"
      >
        {/* Selected Asset Summary & Live Completion Meter */}
        <div className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {uploadState.thumbnail?.previewUrl ? (
              <img
                src={uploadState.thumbnail.previewUrl}
                alt={asset.title}
                className="w-14 h-14 rounded-xl object-cover border border-outline-variant shrink-0 bg-surface-container"
              />
            ) : (
              <div className="w-14 h-14 rounded-xl bg-primary-container/15 text-primary flex items-center justify-center shrink-0 border border-outline-variant/40">
                <Icons.Package size={24} aria-hidden="true" />
              </div>
            )}
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id={`${baseId}-editor-heading`}
                  className="text-headline-sm text-on-surface truncate"
                >
                  {watchedTitle || asset.title}
                </h2>
                <Badge variant={asset.status === "published" ? "primary" : "outline"} size="sm">
                  {asset.status.replace(/_/g, " ")}
                </Badge>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-body-sm text-on-surface-variant">
                <span>Completeness: <strong className="text-on-surface">{completionInfo.percent}%</strong></span>
                <span>•</span>
                <span>Updated {formatDate(asset.updated_at || asset.created_at)}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onSwitchAssetClick}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-outline-variant bg-surface-container-low text-label-md text-on-surface hover:bg-surface-container-high transition-colors duration-150 cursor-pointer shrink-0"
          >
            <Icons.Layers size={15} aria-hidden="true" />
            <span>Select Another Asset</span>
          </button>
        </div>

        {/* Accessible Single-Row Horizontal Scrolling Section Tabs */}
        <div
          role="tablist"
          aria-label="Complete asset detail sections"
          className="flex overflow-x-auto overscroll-x-contain border-b border-outline-variant/40 bg-surface-container-lowest rounded-t-2xl px-2 sm:px-4 gap-1"
        >
          {EDITOR_TABS.map((tab) => {
            const isSelected = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                id={`${baseId}-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => selectSection(tab.id)}
                className="relative flex-none px-3.5 py-3 text-label-md whitespace-nowrap cursor-pointer transition-colors duration-150 text-on-surface-variant hover:text-on-surface aria-selected:text-primary aria-selected:after:content-[''] aria-selected:after:absolute aria-selected:after:inset-x-2 aria-selected:after:bottom-0 aria-selected:after:border-b-[3px] aria-selected:after:border-primary"
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Panel 1: Overview & Descriptions */}
        <div
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-overview`}
          hidden={activeSection !== "overview" ? true : undefined}
        >
          <div className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-4 sm:p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 min-w-0">
                <label
                  htmlFor={`${baseId}-title`}
                  className="block text-label-lg text-on-surface"
                >
                  Asset Title <span aria-hidden="true">*</span>
                </label>
                <input
                  id={`${baseId}-title`}
                  type="text"
                  required
                  aria-invalid={Boolean(errors.title)}
                  {...register("title")}
                  className={`w-full min-w-0 px-3.5 py-2.5 rounded-xl border bg-surface-container-low text-body-md text-on-surface transition-colors duration-150 ${
                    errors.title ? "border-error" : "border-outline-variant"
                  }`}
                />
              </div>

              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`${baseId}-slug`}
                    className="block text-label-lg text-on-surface"
                  >
                    Public URL Slug <span aria-hidden="true">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setValue("slug", slugifyText(watchedTitle || asset.title), {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                    className="text-badge-caption text-primary hover:underline cursor-pointer"
                  >
                    Generate from Title
                  </button>
                </div>
                <input
                  id={`${baseId}-slug`}
                  type="text"
                  required
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  aria-invalid={Boolean(errors.slug)}
                  {...register("slug")}
                  className={`w-full min-w-0 px-3.5 py-2.5 rounded-xl border bg-surface-container-low font-mono text-body-sm text-on-surface transition-colors duration-150 ${
                    errors.slug ? "border-error" : "border-outline-variant"
                  }`}
                />
              </div>
            </div>

            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`${baseId}-short-desc`}
                  className="block text-label-lg text-on-surface"
                >
                  Short Summary Description <span aria-hidden="true">*</span>
                </label>
                <span className="text-label-md text-on-surface-variant font-mono tabular-nums">
                  {watchedShortDesc.trim().length}/450
                </span>
              </div>
              <textarea
                id={`${baseId}-short-desc`}
                rows={3}
                required
                maxLength={450}
                placeholder="Concise 1–2 sentence elevator pitch shown on catalog cards and search results (10–450 characters)..."
                aria-invalid={Boolean(errors.shortDescription)}
                {...register("shortDescription")}
                className={`[field-sizing:content] h-auto w-full min-h-[3lh] max-h-[8lh] min-w-0 px-3.5 py-2.5 rounded-xl border bg-surface-container-low text-body-md text-on-surface placeholder:text-on-surface-variant/60 transition-colors duration-150 ${
                  errors.shortDescription ? "border-error" : "border-outline-variant"
                }`}
              />
            </div>

            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`${baseId}-full-desc`}
                  className="block text-label-lg text-on-surface"
                >
                  Full Product Description &amp; Documentation
                </label>
                <span className="text-label-md text-on-surface-variant font-mono tabular-nums">
                  {watchedFullDesc.trim().length}/12000
                </span>
              </div>
              <textarea
                id={`${baseId}-full-desc`}
                rows={7}
                maxLength={12000}
                placeholder="Write complete product details: key features, what's included inside the package, software/system requirements, setup instructions, and changelog..."
                aria-invalid={Boolean(errors.fullDescription)}
                {...register("fullDescription")}
                className={`[field-sizing:content] h-auto w-full min-h-[8lh] max-h-[20lh] min-w-0 px-3.5 py-2.5 rounded-xl border bg-surface-container-low text-body-md text-on-surface placeholder:text-on-surface-variant/60 transition-colors duration-150 ${
                  errors.fullDescription ? "border-error" : "border-outline-variant"
                }`}
              />
            </div>
          </div>
        </div>

        {/* Panel 2: Category & Discovery Tags */}
        <div
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-taxonomy`}
          hidden={activeSection !== "taxonomy" ? true : undefined}
        >
          <div className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-4 sm:p-6 space-y-5">
            <div className="space-y-1.5 min-w-0">
              <label
                htmlFor={`${baseId}-category-id`}
                className="block text-label-lg text-on-surface"
              >
                Marketplace Taxonomy Category <span aria-hidden="true">*</span>
              </label>
              <select
                id={`${baseId}-category-id`}
                aria-invalid={Boolean(errors.categoryId)}
                {...register("categoryId")}
                className={`w-full min-w-0 px-3.5 py-2.5 rounded-xl border bg-surface-container-low text-body-md text-on-surface transition-colors duration-150 ${
                  errors.categoryId ? "border-error" : "border-outline-variant"
                }`}
              >
                {categoryOptions.length > 0 ? (
                  categoryOptions.map((opt) => (
                    <option key={opt.id} value={String(opt.id)}>
                      {opt.label}
                    </option>
                  ))
                ) : (
                  <option value={String(asset.category_id || 1)}>
                    {asset.category?.name || "Default Category"}
                  </option>
                )}
              </select>
            </div>

            <div className="space-y-2">
              <span className="block text-label-lg text-on-surface">
                Upload Format Classification
              </span>
              <div
                role="radiogroup"
                aria-label="Upload format classification"
                className="flex flex-wrap gap-2"
              >
                {CATEGORY_OPTIONS.map((opt) => {
                  const isSelected = watchedCategory === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() =>
                        setValue("category", opt.value, {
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
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              {activeCategoryOption && (
                <p className="text-body-sm text-on-surface-variant">
                  {activeCategoryOption.extensionsHint}
                </p>
              )}
            </div>

            {/* Interactive Discovery Tags Builder */}
            <div className="space-y-3 pt-2 border-t border-outline-variant/30">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`${baseId}-tag-input`}
                  className="block text-label-lg text-on-surface"
                >
                  Search &amp; Discovery Tags ({tags.length}/15)
                </label>
                <span className="text-body-sm text-on-surface-variant">
                  Press Enter or click Add
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id={`${baseId}-tag-input`}
                  name="tagDraft"
                  type="text"
                  value={tagDraft}
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  onChange={(e) => setTagDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.nativeEvent.isComposing) return;
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      handleAddTag();
                    }
                  }}
                  placeholder="e.g., 4k-footage, islamic, motion-pack, royalty-free"
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-outline-variant bg-surface-container-low text-body-md text-on-surface placeholder:text-on-surface-variant/60"
                />
                <button
                  type="button"
                  onClick={() => handleAddTag()}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-secondary-container text-on-secondary-container text-label-md hover:opacity-90 transition-colors duration-150 cursor-pointer shrink-0"
                >
                  <Icons.Plus size={15} aria-hidden="true" />
                  <span>Add Tag</span>
                </button>
              </div>

              {tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-container/15 text-primary text-label-md border border-primary/25"
                    >
                      <span>#{tag}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        aria-label={`Remove tag ${tag}`}
                        className="hover:text-error cursor-pointer"
                      >
                        <Icons.Close size={13} aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {suggestedTags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-body-sm text-on-surface-variant mr-1">
                    Suggestions:
                  </span>
                  {suggestedTags.map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => handleAddTag(sug)}
                      className="px-2.5 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant hover:text-on-surface text-badge-caption cursor-pointer"
                    >
                      + {sug}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Panel 3: Multi-Tier Licensing & Custom Pricing */}
        <div
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-pricing`}
          hidden={activeSection !== "pricing" ? true : undefined}
        >
          <div className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-4 sm:p-6 space-y-4">
            {/* Personal Tier */}
            <div className="p-4 rounded-xl border border-outline-variant/50 bg-surface-container-low space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-label-lg text-on-surface">Personal License (Base Tier)</h3>
                  <p className="text-body-sm text-on-surface-variant">
                    Required base tier for individual &amp; portfolio usage.
                  </p>
                </div>
                <Badge variant="primary" size="sm">Required</Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1 min-w-0">
                  <label
                    htmlFor={`${baseId}-personal-price`}
                    className="block text-label-md text-on-surface"
                  >
                    Price ({currency.code})
                  </label>
                  <div className="flex items-center rounded-xl border border-outline-variant bg-surface-container-lowest overflow-hidden">
                    <span className="px-3 py-2 bg-surface-container text-label-md text-on-surface-variant border-r border-outline-variant/50">
                      {currency.symbol}
                    </span>
                    <input
                      id={`${baseId}-personal-price`}
                      type="text"
                      inputMode="decimal"
                      aria-invalid={Boolean(errors.personalPrice)}
                      {...register("personalPrice")}
                      className="w-full min-w-0 px-3 py-2 bg-transparent text-body-md text-on-surface focus:outline-none"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2 space-y-1 min-w-0">
                  <label
                    htmlFor={`${baseId}-personal-terms`}
                    className="block text-label-md text-on-surface"
                  >
                    License Terms Summary
                  </label>
                  <textarea
                    id={`${baseId}-personal-terms`}
                    rows={2}
                    {...register("personalTerms")}
                    className="[field-sizing:content] h-auto w-full min-h-[2.5lh] max-h-[6lh] min-w-0 px-3 py-2 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-sm text-on-surface"
                  />
                </div>
              </div>
            </div>

            {/* Commercial Tier */}
            <div className="p-4 rounded-xl border border-outline-variant/50 bg-surface-container-low space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <input
                    id={`${baseId}-enable-commercial`}
                    type="checkbox"
                    {...register("enableCommercial")}
                    className="w-4 h-4 accent-primary cursor-pointer"
                  />
                  <label
                    htmlFor={`${baseId}-enable-commercial`}
                    className="text-label-lg text-on-surface cursor-pointer"
                  >
                    Enable Commercial License Tier
                  </label>
                </div>
                {watchedEnableCommercial && Number(watchedPersonalPrice) > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setValue(
                        "commercialPrice",
                        String(Number((Number(watchedPersonalPrice) * 2.5).toFixed(2))),
                        { shouldDirty: true, shouldValidate: true }
                      )
                    }
                    className="text-badge-caption text-primary hover:underline cursor-pointer"
                  >
                    Auto-fill 2.5× ({formatCurrency(Number(watchedPersonalPrice) * 2.5)})
                  </button>
                )}
              </div>

              {watchedEnableCommercial && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div className="space-y-1 min-w-0">
                    <label
                      htmlFor={`${baseId}-commercial-price`}
                      className="block text-label-md text-on-surface"
                    >
                      Commercial Price ({currency.code})
                    </label>
                    <div className="flex items-center rounded-xl border border-outline-variant bg-surface-container-lowest overflow-hidden">
                      <span className="px-3 py-2 bg-surface-container text-label-md text-on-surface-variant border-r border-outline-variant/50">
                        {currency.symbol}
                      </span>
                      <input
                        id={`${baseId}-commercial-price`}
                        type="text"
                        inputMode="decimal"
                        aria-invalid={Boolean(errors.commercialPrice)}
                        {...register("commercialPrice")}
                        className="w-full min-w-0 px-3 py-2 bg-transparent text-body-md text-on-surface focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-2 space-y-1 min-w-0">
                    <label
                      htmlFor={`${baseId}-commercial-terms`}
                      className="block text-label-md text-on-surface"
                    >
                      Commercial Terms Summary
                    </label>
                    <textarea
                      id={`${baseId}-commercial-terms`}
                      rows={2}
                      {...register("commercialTerms")}
                      className="[field-sizing:content] h-auto w-full min-h-[2.5lh] max-h-[6lh] min-w-0 px-3 py-2 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-sm text-on-surface"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Extended Tier */}
            <div className="p-4 rounded-xl border border-outline-variant/50 bg-surface-container-low space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <input
                    id={`${baseId}-enable-extended`}
                    type="checkbox"
                    {...register("enableExtended")}
                    className="w-4 h-4 accent-primary cursor-pointer"
                  />
                  <label
                    htmlFor={`${baseId}-enable-extended`}
                    className="text-label-lg text-on-surface cursor-pointer"
                  >
                    Enable Extended / Unlimited License Tier
                  </label>
                </div>
                {watchedEnableExtended && Number(watchedPersonalPrice) > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setValue(
                        "extendedPrice",
                        String(Number((Number(watchedPersonalPrice) * 5).toFixed(2))),
                        { shouldDirty: true, shouldValidate: true }
                      )
                    }
                    className="text-badge-caption text-primary hover:underline cursor-pointer"
                  >
                    Auto-fill 5× ({formatCurrency(Number(watchedPersonalPrice) * 5)})
                  </button>
                )}
              </div>

              {watchedEnableExtended && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <div className="space-y-1 min-w-0">
                    <label
                      htmlFor={`${baseId}-extended-price`}
                      className="block text-label-md text-on-surface"
                    >
                      Extended Price ({currency.code})
                    </label>
                    <div className="flex items-center rounded-xl border border-outline-variant bg-surface-container-lowest overflow-hidden">
                      <span className="px-3 py-2 bg-surface-container text-label-md text-on-surface-variant border-r border-outline-variant/50">
                        {currency.symbol}
                      </span>
                      <input
                        id={`${baseId}-extended-price`}
                        type="text"
                        inputMode="decimal"
                        aria-invalid={Boolean(errors.extendedPrice)}
                        {...register("extendedPrice")}
                        className="w-full min-w-0 px-3 py-2 bg-transparent text-body-md text-on-surface focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-2 space-y-1 min-w-0">
                    <label
                      htmlFor={`${baseId}-extended-terms`}
                      className="block text-label-md text-on-surface"
                    >
                      Extended Terms Summary
                    </label>
                    <textarea
                      id={`${baseId}-extended-terms`}
                      rows={2}
                      {...register("extendedTerms")}
                      className="[field-sizing:content] h-auto w-full min-h-[2.5lh] max-h-[6lh] min-w-0 px-3 py-2 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-sm text-on-surface"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Panel 4: Technical Specs & Release Version */}
        <div
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-specs`}
          hidden={activeSection !== "specs" ? true : undefined}
        >
          <div className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-4 sm:p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 min-w-0">
                <label
                  htmlFor={`${baseId}-version`}
                  className="block text-label-lg text-on-surface"
                >
                  Deliverable Release Version <span aria-hidden="true">*</span>
                </label>
                <input
                  id={`${baseId}-version`}
                  type="text"
                  placeholder="1.0.0"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  aria-invalid={Boolean(errors.version)}
                  {...register("version")}
                  className="w-full min-w-0 px-3.5 py-2.5 rounded-xl border border-outline-variant bg-surface-container-low text-body-md text-on-surface"
                />
              </div>

              {categoryFields.map((field) => (
                <div key={field.key} className="space-y-1.5 min-w-0">
                  <label
                    htmlFor={`${baseId}-spec-${field.key}`}
                    className="block text-label-lg text-on-surface"
                  >
                    {field.inputLabel}
                  </label>
                  <input
                    id={`${baseId}-spec-${field.key}`}
                    type={field.key === "liveDemoUrl" ? "url" : "text"}
                    inputMode={field.key === "includedFilesCount" ? "numeric" : "text"}
                    placeholder={field.placeholder}
                    aria-invalid={Boolean(errors[field.key])}
                    {...register(field.key)}
                    className="w-full min-w-0 px-3.5 py-2.5 rounded-xl border border-outline-variant bg-surface-container-low text-body-md text-on-surface placeholder:text-on-surface-variant/60"
                  />
                </div>
              ))}
            </div>

            {/* Custom Key-Value Technical Specs */}
            <div className="space-y-3 pt-3 border-t border-outline-variant/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-label-lg text-on-surface">
                    Custom Technical Specifications
                  </h3>
                  <p className="text-body-sm text-on-surface-variant">
                    Add extra product attributes (e.g., Duration, Polygon Count, Bitrate, License Included).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddCustomSpec}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-secondary-container text-on-secondary-container text-label-md hover:opacity-90 transition-colors duration-150 cursor-pointer"
                >
                  <Icons.Plus size={14} aria-hidden="true" />
                  <span>Add Specification</span>
                </button>
              </div>

              {customSpecs.length > 0 && (
                <div className="space-y-2.5">
                  {customSpecs.map((row, idx) => (
                    <div
                      key={row.id}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                    >
                      <div className="sm:col-span-5 min-w-0">
                        <label htmlFor={`${baseId}-ckey-${row.id}`} className="sr-only">
                          Specification Name {idx + 1}
                        </label>
                        <input
                          id={`${baseId}-ckey-${row.id}`}
                          name={`customSpecKey_${idx}`}
                          type="text"
                          value={row.key}
                          onChange={(e) =>
                            setCustomSpecs((prev) =>
                              prev.map((r) =>
                                r.id === row.id ? { ...r, key: e.target.value } : r
                              )
                            )
                          }
                          placeholder="Attribute (e.g., Duration)"
                          className="w-full min-w-0 px-3 py-2 rounded-xl border border-outline-variant bg-surface-container-low text-body-sm text-on-surface"
                        />
                      </div>
                      <div className="sm:col-span-6 min-w-0">
                        <label htmlFor={`${baseId}-cval-${row.id}`} className="sr-only">
                          Specification Value {idx + 1}
                        </label>
                        <input
                          id={`${baseId}-cval-${row.id}`}
                          name={`customSpecVal_${idx}`}
                          type="text"
                          value={row.value}
                          onChange={(e) =>
                            setCustomSpecs((prev) =>
                              prev.map((r) =>
                                r.id === row.id ? { ...r, value: e.target.value } : r
                              )
                            )
                          }
                          placeholder="Value (e.g., 00:45 Loopable)"
                          className="w-full min-w-0 px-3 py-2 rounded-xl border border-outline-variant bg-surface-container-low text-body-sm text-on-surface"
                        />
                      </div>
                      <div className="sm:col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            setCustomSpecs((prev) => prev.filter((r) => r.id !== row.id))
                          }
                          aria-label={`Remove specification row ${idx + 1}`}
                          className="p-2 rounded-xl text-on-surface-variant hover:bg-error-container hover:text-on-error-container cursor-pointer"
                        >
                          <Icons.Trash2 size={15} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Panel 5: Deliverable File & Showcase Media */}
        <div
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-media`}
          hidden={activeSection !== "media" ? true : undefined}
        >
          <div className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-4 sm:p-6 space-y-5">
            {/* Active Deliverable Package */}
            <div className="p-4 rounded-xl border border-outline-variant/50 bg-surface-container-low space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <span className="text-badge-caption uppercase text-primary">
                    Private Vault Deliverable
                  </span>
                  <p className="text-label-lg text-on-surface flex whitespace-nowrap min-w-0">
                    <span className="overflow-hidden text-ellipsis">{splitActiveFile.stem}</span>
                    {splitActiveFile.ext}
                  </p>
                  <p className="text-body-sm text-on-surface-variant">
                    {activeFileSize > 0 ? formatBytes(activeFileSize) : "Uploaded binary"} •{" "}
                    {uploadState.status === "UPLOADING"
                      ? `Uploading replacement (${uploadState.progress}%)`
                      : "Stored securely in private vault"}
                  </p>
                </div>

                <input
                  ref={mainFileInputRef}
                  id={`${baseId}-replace-deliverable`}
                  type="file"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      uploadState.handleFilesDrop(e.target.files);
                      e.target.value = "";
                    }
                  }}
                  className="sr-only"
                />

                <button
                  type="button"
                  onClick={() => mainFileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface-container-high text-on-surface text-label-md hover:bg-surface-container-highest transition-colors duration-150 cursor-pointer shrink-0"
                >
                  <Icons.Upload size={14} aria-hidden="true" />
                  <span>Replace Deliverable File</span>
                </button>
              </div>
            </div>

            {/* Decoupled Cover Thumbnail & Parallel Gallery Screenshots */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-outline-variant/50 bg-surface-container-low space-y-3 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-label-lg text-on-surface">
                    Cover Thumbnail (16:10 • Max 5 MB)
                  </span>
                  {uploadState.isUploadingThumbnail && (
                    <span className="text-badge-caption text-primary">
                      Uploading {uploadState.thumbnail?.progress ?? 0}%
                    </span>
                  )}
                </div>

                <input
                  ref={thumbInputRef}
                  id={`${baseId}-complete-thumb`}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      uploadState.setCustomThumbnail(file);
                      e.target.value = "";
                    }
                  }}
                  className="sr-only"
                />

                {uploadState.thumbnail ? (
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={uploadState.thumbnail.previewUrl}
                      alt="Cover thumbnail"
                      className="w-24 aspect-16/10 rounded-lg object-cover border border-outline-variant shrink-0 bg-surface-container"
                    />
                    <div className="min-w-0 flex-1 space-y-2">
                      <p className="text-body-sm text-on-surface truncate">
                        {uploadState.thumbnail.fileName}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={uploadState.openCoverCropper}
                          className="px-2.5 py-1 rounded-lg bg-surface-container-high text-on-surface text-badge-caption cursor-pointer"
                        >
                          Crop
                        </button>
                        <button
                          type="button"
                          onClick={() => thumbInputRef.current?.click()}
                          className="px-2.5 py-1 rounded-lg bg-surface-container-high text-on-surface text-badge-caption cursor-pointer"
                        >
                          Replace
                        </button>
                        <button
                          type="button"
                          onClick={() => uploadState.setCustomThumbnail(null)}
                          className="px-2.5 py-1 rounded-lg bg-error-container text-on-error-container text-badge-caption cursor-pointer"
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
                    className="w-full py-4 px-3 rounded-xl border border-dashed border-outline-variant hover:border-primary text-body-sm text-on-surface-variant hover:text-on-surface flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Icons.Image size={16} aria-hidden="true" className="text-primary" />
                    <span>Upload Custom Cover Image</span>
                  </button>
                )}
              </div>

              <div className="p-4 rounded-xl border border-outline-variant/50 bg-surface-container-low space-y-3 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-label-lg text-on-surface">
                    Gallery Screenshots ({uploadState.screenshots.length})
                  </span>
                  {uploadState.isUploadingScreenshots && (
                    <span className="text-badge-caption text-primary">
                      Uploading in parallel...
                    </span>
                  )}
                </div>

                <input
                  ref={shotsInputRef}
                  id={`${baseId}-complete-shots`}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      uploadState.addCustomScreenshots(e.target.files);
                      e.target.value = "";
                    }
                  }}
                  className="sr-only"
                />

                <button
                  type="button"
                  onClick={() => shotsInputRef.current?.click()}
                  className="w-full py-3 px-3 rounded-xl border border-dashed border-outline-variant hover:border-primary text-body-sm text-on-surface-variant hover:text-on-surface flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Icons.Plus size={16} aria-hidden="true" className="text-primary" />
                  <span>Add Gallery Screenshots</span>
                </button>

                {uploadState.screenshots.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {uploadState.screenshots.map((shot) => (
                      <div
                        key={shot.id}
                        className="relative aspect-square rounded-lg overflow-hidden border border-outline-variant/50 bg-surface-container"
                      >
                        <img
                          src={shot.previewUrl}
                          alt={shot.fileName}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => uploadState.removeCustomScreenshot(shot.id)}
                          aria-label={`Remove screenshot ${shot.fileName}`}
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-inverse-surface/85 text-inverse-on-surface flex items-center justify-center hover:bg-error hover:text-on-error cursor-pointer"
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
        </div>

        {/* Save / Publish Footer Bar */}
        <div className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-4 sm:px-6 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-body-sm text-on-surface-variant">
            {completionInfo.missingLabels.length > 0 ? (
              <span>
                Optional remaining:{" "}
                <strong className="text-on-surface">
                  {completionInfo.missingLabels.join(", ")}
                </strong>
              </span>
            ) : (
              <span className="text-primary font-medium">
                100% of product catalog fields are filled!
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <button
              type="submit"
              disabled={saveCompleteMutation.isPending}
              onClick={() => setTargetSaveStatus("draft")}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-low text-on-surface text-label-lg hover:bg-surface-container-high disabled:opacity-50 transition-colors duration-150 cursor-pointer"
            >
              <span>Save as Draft</span>
            </button>

            <button
              type="submit"
              disabled={saveCompleteMutation.isPending}
              onClick={() => setTargetSaveStatus("published")}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-primary-container text-on-primary text-label-lg hover:opacity-95 disabled:opacity-50 transition-colors duration-150 cursor-pointer"
            >
              <Icons.Check size={16} aria-hidden="true" />
              <span>
                {saveCompleteMutation.isPending
                  ? "Saving Details..."
                  : "Save & Publish Complete Asset"}
              </span>
            </button>
          </div>
        </div>
      </form>

      <CoverCropModal
        isOpen={Boolean(uploadState.pendingCoverCrop)}
        imageSrc={uploadState.pendingCoverCrop?.sourceUrl ?? null}
        fileName={uploadState.pendingCoverCrop?.file.name}
        originalDimensions={
          uploadState.pendingCoverCrop
            ? {
                width: uploadState.pendingCoverCrop.width,
                height: uploadState.pendingCoverCrop.height,
              }
            : null
        }
        onClose={uploadState.closeCoverCropper}
        onCropComplete={uploadState.applyCoverCrop}
      />
    </>
  );
};

export const CompleteAssetDetailsPage: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const searchId = useId();

  const isDashboardShell = location.pathname.startsWith("/dashboard");
  const completeBasePath = isDashboardShell
    ? "/dashboard/seller/assets/complete"
    : "/seller/assets/complete";
  const catalogPath = isDashboardShell ? "/dashboard/seller/assets/all" : "/seller/assets";
  const uploadPath = isDashboardShell ? "/dashboard/seller/upload" : "/seller/upload";

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<AssetStatus | "all">("all");
  const [expandedForId, setExpandedForId] = useState<string | null>(null);
  const isPickerExpanded = !id || expandedForId === id;
  const debouncedSearch = useDebounce(searchQuery, 300);

  const { categories: taxonomyTree } = useCategoryTaxonomy();
  const categoryOptions = useMemo(
    () => flattenCategoryOptions(taxonomyTree),
    [taxonomyTree]
  );

  const sellerListQuery = useQuery({
    queryKey: queryKeys.assets.sellerList({
      status: statusFilter === "all" ? undefined : statusFilter,
      search: debouncedSearch.trim() || undefined,
      page: 1,
      limit: 50,
    }),
    queryFn: () =>
      assetService.getSellerAssets({
        status: statusFilter === "all" ? undefined : statusFilter,
        search: debouncedSearch.trim() || undefined,
        page: 1,
        limit: 50,
      }),
  });

  const selectedAssetQuery = useQuery({
    queryKey: queryKeys.assets.sellerDetail(id || ""),
    queryFn: () => assetService.getAssetById(id || ""),
    enabled: Boolean(id),
  });

  const sellerAssets = sellerListQuery.data?.items ?? [];

  const handleSelectIndividualAsset = (assetId: string) => {
    setExpandedForId(null);
    void navigate(`${completeBasePath}/${assetId}`);
  };

  return (
    <div className="max-w-4xl mx-auto w-full space-y-6 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-surface-container-lowest border border-outline-variant/50 rounded-2xl p-4 sm:p-6">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-headline-md text-on-surface">
              Complete Asset Information
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-badge-caption uppercase">
              Full Studio Editor
            </span>
          </div>
          <p className="text-body-sm sm:text-body-md text-on-surface-variant">
            Select any individual uploaded asset below to fill in full descriptions, discovery
            tags, custom multi-tier licensing, technical specs, and gallery previews.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void navigate(uploadPath)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary-container text-on-primary text-label-md hover:opacity-95 transition-colors duration-150 cursor-pointer"
          >
            <Icons.UploadCloud size={15} aria-hidden="true" />
            <span>Quick Upload</span>
          </button>
          <button
            type="button"
            onClick={() => void navigate(catalogPath)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-outline-variant text-label-md text-on-surface hover:bg-surface-container-high transition-colors duration-150 cursor-pointer"
          >
            <Icons.ChevronLeft size={16} aria-hidden="true" />
            <span>All Assets</span>
          </button>
        </div>
      </div>

      {/* Individual Asset Selector Drawer / Panel */}
      {(!id || isPickerExpanded) && (
        <div className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-headline-sm text-on-surface">
                Select an Individual Asset to Complete
              </h2>
              <p className="text-body-sm text-on-surface-variant">
                Choose any draft or published asset to enrich all database fields.
              </p>
            </div>
            {id && (
              <button
                type="button"
                onClick={() => setExpandedForId(null)}
                className="px-3 py-1.5 rounded-xl border border-outline-variant text-label-md text-on-surface hover:bg-surface-container-high cursor-pointer"
              >
                Close Selector
              </button>
            )}
          </div>

          <search className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 min-w-0">
              <label htmlFor={`${searchId}-asset-query`} className="sr-only">
                Search your assets
              </label>
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-on-surface-variant">
                <Icons.Search size={15} aria-hidden="true" />
              </span>
              <input
                id={`${searchId}-asset-query`}
                name="assetSearch"
                type="search"
                value={searchQuery}
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by asset title or summary..."
                className="w-full min-w-0 pl-10 pr-3.5 py-2 rounded-xl border border-outline-variant bg-surface-container-low text-body-sm text-on-surface placeholder:text-on-surface-variant/60"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(["all", "draft", "published", "pending", "needs_update"] as const).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-xl text-badge-caption capitalize border transition-colors duration-150 cursor-pointer ${
                      statusFilter === st
                        ? "bg-primary-container text-on-primary border-primary-container"
                        : "bg-surface-container-low text-on-surface-variant border-outline-variant/50 hover:text-on-surface"
                    }`}
                  >
                    {st.replace(/_/g, " ")}
                  </button>
                )
              )}
            </div>
          </search>

          {sellerListQuery.isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Array.from({ length: 4 }, (_, idx) => (
                <Skeleton key={idx} className="h-24 w-full rounded-xl" />
              ))}
            </div>
          ) : sellerAssets.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-96 overflow-y-auto pr-1">
              {sellerAssets.map((item) => {
                const thumb =
                  item.media?.find((m) => m.media_type === "thumbnail")?.url ||
                  item.thumbnail_url ||
                  item.thumbnailUrl;
                const comp = calculateAssetCompletion(item);
                const isCurrent = item.id === id;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectIndividualAsset(item.id)}
                    className={`text-left p-3.5 rounded-xl border transition-colors duration-150 cursor-pointer flex items-center gap-3 min-w-0 ${
                      isCurrent
                        ? "border-primary bg-primary-container/10"
                        : "border-outline-variant/50 bg-surface-container-low hover:bg-surface-container-high"
                    }`}
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={item.title}
                        loading="lazy"
                        className="w-12 h-12 rounded-xl object-cover border border-outline-variant/40 shrink-0 bg-surface-container"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center shrink-0 text-primary border border-outline-variant/40">
                        <Icons.Package size={20} aria-hidden="true" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-label-lg text-on-surface truncate">
                          {item.title}
                        </span>
                        <span
                          className={`text-badge-caption px-2 py-0.5 rounded-full shrink-0 ${
                            comp.percent === 100
                              ? "bg-secondary-container text-on-secondary-container"
                              : "bg-surface-container-highest text-on-surface-variant"
                          }`}
                        >
                          {comp.percent}% Info
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-body-sm text-on-surface-variant">
                        <span className="capitalize">{item.status.replace(/_/g, " ")}</span>
                        <span>•</span>
                        <span className="truncate">
                          {comp.missingLabels.length > 0
                            ? `Needs: ${comp.missingLabels[0]}`
                            : "All info complete"}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="py-8 text-center space-y-3">
              <p className="text-body-md text-on-surface-variant">
                No matching digital assets found. Upload a file first using Quick Smart Upload.
              </p>
              <button
                type="button"
                onClick={() => void navigate(uploadPath)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary-container text-on-primary text-label-md cursor-pointer"
              >
                <Icons.Plus size={15} aria-hidden="true" />
                <span>Upload New Asset</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Selected Asset Editor Loading / Active Form */}
      {id && selectedAssetQuery.isLoading && (
        <div className="rounded-2xl border border-outline-variant/50 bg-surface-container-lowest p-6 space-y-4">
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
      )}

      {id && selectedAssetQuery.data && (
        <AssetCompleteEditorWorkspace
          key={`${selectedAssetQuery.data.id}-${selectedAssetQuery.data.updated_at}`}
          asset={selectedAssetQuery.data}
          categoryOptions={categoryOptions}
          onSwitchAssetClick={() =>
            setExpandedForId((prev) => (prev === id ? null : id))
          }
          onSaved={() => {
            void selectedAssetQuery.refetch();
            void sellerListQuery.refetch();
          }}
        />
      )}
    </div>
  );
};

export default CompleteAssetDetailsPage;
