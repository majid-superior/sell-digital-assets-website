// src/features/seller-dashboard/utils/assetCategoryConfig.ts
import type { AssetCategory, DigitalAsset } from "../../../types/asset.ts";

export const SMART_UPLOAD_AUTO_SHORT_DESC_PREFIX =
  "Digital asset package prepared via Quick Smart Upload";

export const ALL_CATEGORY_VALUES = [
  "UNITY",
  "BLENDER",
  "THEME",
  "CODE",
  "UI_KIT",
  "IMAGE",
  "VIDEO",
  "AUDIO",
  "EBOOK",
  "AI_PROMPT",
  "OTHER",
] as const;

export const CATEGORY_OPTIONS: ReadonlyArray<{
  value: AssetCategory;
  label: string;
  extensionsHint: string;
}> = [
  {
    value: "UNITY",
    label: "Unity / Game",
    extensionsHint: ".unitypackage, .uasset, .godot, Unreal/2D/3D game packs",
  },
  {
    value: "BLENDER",
    label: "Blender / 3D",
    extensionsHint: ".blend, .fbx, .glb, .gltf, .obj, .stl, .c4d, .max, .usdz",
  },
  {
    value: "VIDEO",
    label: "Video & Motion",
    extensionsHint: ".mp4, .mov, .webm, .mkv, .aep, .prproj, .mogrt, .cube LUTs",
  },
  {
    value: "AUDIO",
    label: "Audio & Sound",
    extensionsHint: ".mp3, .wav, .flac, .ogg, .mid, .als, .flp, Serum/Vital presets",
  },
  {
    value: "THEME",
    label: "Web Theme",
    extensionsHint: "React, Next.js, Tailwind, Vue, HTML/CSS, WordPress & Shopify themes",
  },
  {
    value: "CODE",
    label: "Code & Script",
    extensionsHint: ".ts, .js, .py, .php, .sql, .vsix, SaaS boilerplates, APIs & plugins",
  },
  {
    value: "UI_KIT",
    label: "UI Kit & Design",
    extensionsHint: ".fig, .sketch, .xd, .psd, .ai, .procreate, brushes, .otf/.ttf fonts",
  },
  {
    value: "IMAGE",
    label: "Image / Graphic",
    extensionsHint: ".png, .jpg, .webp, .svg, .tiff, .dng/.xmp Lightroom presets (4–50 MB)",
  },
  {
    value: "EBOOK",
    label: "E-Book & Docs",
    extensionsHint: ".pdf, .epub, .pptx, .xlsx, .docx, Notion, Resume & Pitch Deck kits",
  },
  {
    value: "AI_PROMPT",
    label: "AI & Prompts",
    extensionsHint: ".safetensors, .gguf, LoRAs, Midjourney/LLM prompts, n8n/ComfyUI flows",
  },
  {
    value: "OTHER",
    label: "Digital Pack",
    extensionsHint: ".zip, .rar, .7z multi-format bundles & general digital deliverables",
  },
];

export type OptionalFieldKey =
  | "engineVersion"
  | "renderPipeline"
  | "liveDemoUrl"
  | "includedFilesCount";

export interface CategoryMetadataFieldConfig {
  key: OptionalFieldKey;
  chipLabel: string;
  inputLabel: string;
  placeholder: string;
  presets?: readonly string[];
}

export const CATEGORY_METADATA_CONFIG: Record<
  AssetCategory,
  readonly CategoryMetadataFieldConfig[]
> = {
  UNITY: [
    {
      key: "engineVersion",
      chipLabel: "Engine Version",
      inputLabel: "Game Engine & Version",
      placeholder: "e.g., Unity 6000.0 LTS, UE 5.5, or Godot 4.3",
      presets: ["Unity 6 LTS", "2022.3 LTS", "UE 5.5", "Godot 4.3"],
    },
    {
      key: "renderPipeline",
      chipLabel: "Render Pipeline",
      inputLabel: "Supported Render Pipeline",
      placeholder: "e.g., URP, HDRP, Built-in, or Lumen",
      presets: ["URP", "HDRP", "Built-in", "URP + HDRP"],
    },
    {
      key: "includedFilesCount",
      chipLabel: "Included Files",
      inputLabel: "Included Prefabs / Assets Count",
      placeholder: "e.g., 45",
    },
  ],
  BLENDER: [
    {
      key: "engineVersion",
      chipLabel: "3D Software",
      inputLabel: "3D Software Compatibility",
      placeholder: "e.g., Blender 4.2 LTS+, Maya, Cinema 4D",
      presets: ["Blender 4.2 LTS", "Blender 4.0+", "FBX + GLB Universal"],
    },
    {
      key: "renderPipeline",
      chipLabel: "Render Engine",
      inputLabel: "Render Engine / Topology",
      placeholder: "e.g., Cycles, EEVEE, Octane, or PBR 4K",
      presets: ["Cycles", "EEVEE", "Cycles + EEVEE", "PBR 4K"],
    },
    {
      key: "includedFilesCount",
      chipLabel: "Included Meshes",
      inputLabel: "Included Models / Files Count",
      placeholder: "e.g., 18",
    },
  ],
  VIDEO: [
    {
      key: "engineVersion",
      chipLabel: "Resolution & FPS",
      inputLabel: "Video Resolution & Frame Rate",
      placeholder: "e.g., 4K UHD (3840×2160) • 60 FPS",
      presets: ["4K 60fps", "4K 30fps", "1080p HD 60fps", "Vertical 9:16 Reels"],
    },
    {
      key: "renderPipeline",
      chipLabel: "Codec / Software",
      inputLabel: "Codec or Editing Software",
      placeholder: "e.g., MP4 H.264, ProRes, After Effects CC",
      presets: ["MP4 (H.264)", "MOV ProRes", "After Effects", "Premiere / DaVinci"],
    },
    {
      key: "liveDemoUrl",
      chipLabel: "Video Preview URL",
      inputLabel: "External Video Preview Link",
      placeholder: "https://...",
    },
    {
      key: "includedFilesCount",
      chipLabel: "Clips Count",
      inputLabel: "Included Video Clips / Scenes",
      placeholder: "e.g., 1",
    },
  ],
  AUDIO: [
    {
      key: "engineVersion",
      chipLabel: "Audio Quality",
      inputLabel: "Format, Sample Rate & Bit Depth",
      placeholder: "e.g., 24-Bit / 48 kHz WAV + 320 kbps MP3",
      presets: ["24-Bit / 48kHz WAV", "320kbps MP3", "Lossless FLAC", "Serum / Vital"],
    },
    {
      key: "renderPipeline",
      chipLabel: "BPM / Key",
      inputLabel: "Tempo (BPM) or Musical Key",
      placeholder: "e.g., 124 BPM • C Minor (Royalty-Free)",
      presets: ["Loopable", "One-Shots + Stems", "Royalty-Free"],
    },
    {
      key: "includedFilesCount",
      chipLabel: "Tracks / SFX Count",
      inputLabel: "Included Audio Tracks / Samples",
      placeholder: "e.g., 25",
    },
  ],
  THEME: [
    {
      key: "liveDemoUrl",
      chipLabel: "Live Demo URL",
      inputLabel: "Live Preview URL",
      placeholder: "https://demo.example.com",
    },
    {
      key: "engineVersion",
      chipLabel: "Framework / Stack",
      inputLabel: "Framework & Tech Stack",
      placeholder: "e.g., React 19 + Tailwind v4",
      presets: ["React + Tailwind", "Next.js", "Astro", "HTML + CSS", "WordPress"],
    },
    {
      key: "includedFilesCount",
      chipLabel: "Templates Count",
      inputLabel: "Included Pages / Templates Count",
      placeholder: "e.g., 24",
    },
  ],
  CODE: [
    {
      key: "engineVersion",
      chipLabel: "Runtime / Language",
      inputLabel: "Language, Framework or Runtime",
      placeholder: "e.g., TypeScript, Node.js 22, Python 3.12",
      presets: ["TypeScript / Node.js", "Python", "React Native / Flutter", "Full-Stack SaaS"],
    },
    {
      key: "liveDemoUrl",
      chipLabel: "Demo / Docs URL",
      inputLabel: "Live Demo or Documentation URL",
      placeholder: "https://...",
    },
    {
      key: "includedFilesCount",
      chipLabel: "Modules Count",
      inputLabel: "Included Scripts / Modules Count",
      placeholder: "e.g., 15",
    },
  ],
  UI_KIT: [
    {
      key: "engineVersion",
      chipLabel: "Design Tool",
      inputLabel: "Primary Design Tool / Format",
      placeholder: "e.g., Figma Auto-Layout, Photoshop, OTF/WOFF2",
      presets: ["Figma", "Photoshop / Illustrator", "Procreate", "OTF + WOFF2 Font"],
    },
    {
      key: "liveDemoUrl",
      chipLabel: "Preview Link",
      inputLabel: "Interactive Prototype / Preview URL",
      placeholder: "https://figma.com/...",
    },
    {
      key: "includedFilesCount",
      chipLabel: "Screens / Items",
      inputLabel: "Included Screens, Icons or Glyphs",
      placeholder: "e.g., 120",
    },
  ],
  IMAGE: [
    {
      key: "engineVersion",
      chipLabel: "Resolution",
      inputLabel: "Resolution / Aspect Ratio",
      placeholder: "e.g., 4096 × 4096 px (300 DPI)",
      presets: ["4K UHD", "8K Ultra", "300 DPI Print", "Vector Scalable"],
    },
    {
      key: "renderPipeline",
      chipLabel: "Color Profile",
      inputLabel: "Color Space / Format Details",
      placeholder: "e.g., sRGB, CMYK, Transparent PNG",
      presets: ["Transparent PNG", "sRGB", "Lightroom XMP + DNG"],
    },
    {
      key: "includedFilesCount",
      chipLabel: "Pack Count",
      inputLabel: "Included Image Variations",
      placeholder: "e.g., 12",
    },
  ],
  EBOOK: [
    {
      key: "engineVersion",
      chipLabel: "Document Format",
      inputLabel: "File Format & Compatibility",
      placeholder: "e.g., PDF + EPUB, Notion, Excel / Google Sheets",
      presets: ["PDF + EPUB", "Notion Template", "PowerPoint / Keynote", "Excel / Sheets"],
    },
    {
      key: "liveDemoUrl",
      chipLabel: "Sample / Preview URL",
      inputLabel: "Sample Chapter or Read-Only Preview URL",
      placeholder: "https://...",
    },
    {
      key: "includedFilesCount",
      chipLabel: "Pages / Templates",
      inputLabel: "Total Pages, Slides or Sheets",
      placeholder: "e.g., 85",
    },
  ],
  AI_PROMPT: [
    {
      key: "engineVersion",
      chipLabel: "Target AI Model",
      inputLabel: "Compatible AI Model / Platform",
      placeholder: "e.g., Midjourney v6, ChatGPT / Claude, SDXL / Flux, n8n",
      presets: ["ChatGPT & Claude", "Midjourney v6", "Flux / SDXL LoRA", "n8n / ComfyUI"],
    },
    {
      key: "liveDemoUrl",
      chipLabel: "Showcase / Docs URL",
      inputLabel: "Example Outputs or Workflow Guide URL",
      placeholder: "https://...",
    },
    {
      key: "includedFilesCount",
      chipLabel: "Prompts / Workflows",
      inputLabel: "Included Prompts or Blueprints Count",
      placeholder: "e.g., 200",
    },
  ],
  OTHER: [
    {
      key: "engineVersion",
      chipLabel: "Release Version",
      inputLabel: "Package Version",
      placeholder: "e.g., v1.0.0",
    },
    {
      key: "liveDemoUrl",
      chipLabel: "Preview URL",
      inputLabel: "External Preview / Docs URL",
      placeholder: "https://...",
    },
    {
      key: "includedFilesCount",
      chipLabel: "Included Files",
      inputLabel: "Total Included Files",
      placeholder: "e.g., 10",
    },
  ],
};

export interface AssetCompletenessSummary {
  completedCount: number;
  totalCount: number;
  percent: number;
  missingLabels: string[];
}

export function computeAssetCompleteness(asset: DigitalAsset): AssetCompletenessSummary {
  const missingLabels: string[] = [];
  const totalCount = 7;

  if (!asset.title?.trim() || !asset.slug?.trim()) {
    missingLabels.push("Title & Slug");
  }

  const hasFile =
    (typeof asset.file_count === "number" && asset.file_count > 0) ||
    (Array.isArray(asset.files) && asset.files.length > 0);
  if (!hasFile) {
    missingLabels.push("Deliverable File");
  }

  const rawShort = asset.short_description?.trim() || "";
  const isAutoPlaceholder =
    !rawShort ||
    rawShort.startsWith(SMART_UPLOAD_AUTO_SHORT_DESC_PREFIX) ||
    rawShort.endsWith("package ready for instant download.");
  if (isAutoPlaceholder) {
    missingLabels.push("Short Description");
  }

  if (!asset.full_description || asset.full_description.trim().length < 20) {
    missingLabels.push("Full Description");
  }

  if (!Array.isArray(asset.tags) || asset.tags.length < 2) {
    missingLabels.push("Tags");
  }

  const tierCount = Array.isArray(asset.tiers) ? asset.tiers.length : 0;
  const hasCustomTierSummary = Boolean(
    asset.tiers?.some((t) => Boolean(t.license_terms_summary?.trim()))
  );
  if (tierCount < 2 && !hasCustomTierSummary) {
    missingLabels.push("License Tiers");
  }

  const screenshotCount =
    typeof asset.screenshot_count === "number"
      ? asset.screenshot_count
      : asset.media?.filter((m) => m.media_type === "screenshot").length ?? 0;
  const specsKeys = asset.technical_specs
    ? Object.keys(asset.technical_specs).filter(
        (k) => k !== "assetCategory" && k !== "metadata" && k !== "pendingUpload"
      )
    : [];
  if (screenshotCount === 0 && specsKeys.length === 0) {
    missingLabels.push("Screenshots / Specs");
  }

  const completedCount = totalCount - missingLabels.length;
  const percent = Math.round((completedCount / totalCount) * 100);

  return {
    completedCount,
    totalCount,
    percent,
    missingLabels,
  };
}
