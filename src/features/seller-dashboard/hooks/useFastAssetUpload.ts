// src/features/seller-dashboard/hooks/useFastAssetUpload.ts
import { useState, useRef, useEffect, useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { assetService } from "../../../services/v1/assetService.ts";
import { queryKeys } from "../../../services/queryKeys.ts";
import { formatBytes, getFileExtension } from "../../../utils/file.ts";
import { getHumanErrorMessage } from "../../../utils/errors.ts";
import { resolveMediaUrl } from "../../../utils/media.ts";
import type {
  AssetCategory,
  AssetMetadata,
  CustomPreviewPayload,
  DigitalAsset,
  PublishAssetPayload,
} from "../../../types/asset.ts";
import type {
  FastUploadStatus,
  LocalPreviewItem,
  PendingCoverCropState,
  QuickPublishFormValues,
  SortedDropResult,
} from "../types.ts";

export const MAX_ASSET_PAYLOAD_BYTES = 500 * 1024 * 1024; // 500 MB for non-image packages
export const MIN_IMAGE_DELIVERABLE_BYTES = 4 * 1024 * 1024; // 4 MB minimum for Image / Graphic deliverables
export const MAX_IMAGE_DELIVERABLE_BYTES = 50 * 1024 * 1024; // 50 MB maximum for Image / Graphic deliverables
export const MAX_PREVIEW_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB for Cover Thumbnails & Screenshots

export const MIN_MAIN_IMAGE_WIDTH = 1280;
export const MIN_MAIN_IMAGE_HEIGHT = 720;
export const MIN_PREVIEW_WIDTH = 640;
export const MIN_PREVIEW_HEIGHT = 400;

const COVER_ASPECT_TOLERANCE = 0.035;

const PREVIEW_IMAGE_EXTENSIONS = new Set(["png", "jpg", "jpeg", "webp"]);
const RASTER_IMAGE_EXTENSIONS = new Set([
  "png",
  "jpg",
  "jpeg",
  "webp",
  "gif",
  "avif",
]);
const ALLOWED_PREVIEW_MIMES = new Set(["image/png", "image/jpeg", "image/webp"]);

const COVER_NAME_PATTERN = /^(cover|thumb|thumbnail)([-_.\s]|$)/i;

/**
 * Check whether an image matches the accepted 16:10 (catalog card) or 16:9 (HD) cover ratio.
 */
export function isValidCoverAspectRatio(width: number, height: number): boolean {
  if (width <= 0 || height <= 0) return false;
  const ratio = width / height;
  return (
    Math.abs(ratio - 16 / 10) <= COVER_ASPECT_TOLERANCE ||
    Math.abs(ratio - 16 / 9) <= COVER_ASPECT_TOLERANCE
  );
}

/**
 * Determine whether a file is a raster deliverable image requiring HD pixel-dimension validation.
 * Scalable vector graphics (.svg) and RAW camera presets (.dng, .raw, .xmp) bypass browser Image pixel checks.
 */
export function isRasterImageDeliverable(file: File): boolean {
  const ext = getFileExtension(file.name);
  const mime = file.type.toLowerCase();
  if (ext === "svg" || mime === "image/svg+xml") {
    return false;
  }
  if (!RASTER_IMAGE_EXTENSIONS.has(ext) && !ALLOWED_PREVIEW_MIMES.has(mime) && mime !== "image/gif" && mime !== "image/avif") {
    return false;
  }
  return detectAssetCategory(file.name, file.type) === "IMAGE";
}

/**
 * Decode intrinsic pixel dimensions of a browser image File without leaking object URLs.
 */
export function probeImageDimensions(
  file: File
): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const tempUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const width = img.naturalWidth;
      const height = img.naturalHeight;
      URL.revokeObjectURL(tempUrl);
      if (width > 0 && height > 0) {
        resolve({ width, height });
      } else {
        resolve(null);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(tempUrl);
      resolve(null);
    };
    img.src = tempUrl;
  });
}

/**
 * Parse a clean human-readable asset title from a raw filename.
 * Example: "sci-fi-pack-v2.unitypackage" -> "Sci Fi Pack v2"
 */
export function parseCleanAssetTitle(filename: string): string {
  const withoutArchiveSuffix = filename
    .trim()
    .replace(/\.tar\.(gz|bz2|xz)$/i, "")
    .replace(/\.[^.]+$/, "");

  const normalized = withoutArchiveSuffix.replace(/\.(?!\d)/g, " ");
  const rawTokens = normalized.split(/[-_\s]+/).filter(Boolean);

  if (rawTokens.length === 0) {
    return "Untitled Digital Asset";
  }

  const formatted = rawTokens.map((token) => {
    if (/^v\d+(\.\d+)*$/i.test(token)) {
      return `v${token.slice(1)}`;
    }
    const upper = token.toUpperCase();
    if (
      upper === "UI" ||
      upper === "3D" ||
      upper === "2D" ||
      upper === "FPS" ||
      upper === "RPG" ||
      upper === "PBR" ||
      upper === "HDRP" ||
      upper === "URP" ||
      upper === "SVG" ||
      upper === "PDF"
    ) {
      return upper;
    }
    return token.charAt(0).toUpperCase() + token.slice(1).toLowerCase();
  });

  return formatted.join(" ");
}

const GAME_EXTENSIONS = new Set([
  "unitypackage",
  "uasset",
  "umap",
  "godot",
  "pck",
  "rbxm",
  "rbxl",
]);

const MODEL_3D_EXTENSIONS = new Set([
  "blend",
  "fbx",
  "glb",
  "gltf",
  "obj",
  "stl",
  "dae",
  "3ds",
  "max",
  "ma",
  "mb",
  "c4d",
  "zpr",
  "ztl",
  "usd",
  "usda",
  "usdc",
  "usdz",
  "abc",
  "ply",
]);

const VIDEO_MOTION_EXTENSIONS = new Set([
  "mp4",
  "mov",
  "webm",
  "mkv",
  "avi",
  "m4v",
  "wmv",
  "flv",
  "mpg",
  "mpeg",
  "ogv",
  "aep",
  "aet",
  "prproj",
  "mogrt",
  "drp",
  "fcpxml",
  "motion",
  "cube",
  "3dl",
  "lottie",
]);

const AUDIO_SOUND_EXTENSIONS = new Set([
  "mp3",
  "wav",
  "ogg",
  "oga",
  "flac",
  "aac",
  "m4a",
  "aiff",
  "aif",
  "wma",
  "opus",
  "mid",
  "midi",
  "als",
  "alp",
  "flp",
  "logicx",
  "ptx",
  "cpr",
  "rpp",
  "fxp",
  "fxb",
  "vital",
]);

const UI_DESIGN_EXTENSIONS = new Set([
  "fig",
  "sketch",
  "xd",
  "psd",
  "psb",
  "ai",
  "eps",
  "indd",
  "idml",
  "afdesign",
  "afphoto",
  "afpub",
  "procreate",
  "brushset",
  "abr",
  "otf",
  "ttf",
  "woff",
  "woff2",
  "eot",
  "penpot",
]);

const AI_MODEL_EXTENSIONS = new Set([
  "safetensors",
  "ckpt",
  "pt",
  "pth",
  "onnx",
  "gguf",
  "lora",
]);

const EBOOK_DOC_EXTENSIONS = new Set([
  "pdf",
  "epub",
  "mobi",
  "azw3",
  "doc",
  "docx",
  "ppt",
  "pptx",
  "xls",
  "xlsx",
  "csv",
  "ods",
  "odp",
  "odt",
  "rtf",
  "key",
  "pages",
  "numbers",
  "md",
  "txt",
]);

const CODE_SCRIPT_EXTENSIONS = new Set([
  "js",
  "mjs",
  "cjs",
  "jsx",
  "ts",
  "tsx",
  "py",
  "ipynb",
  "php",
  "rb",
  "go",
  "rs",
  "java",
  "kt",
  "swift",
  "cs",
  "c",
  "cpp",
  "h",
  "sql",
  "sh",
  "bash",
  "ps1",
  "json",
  "yaml",
  "yml",
  "toml",
  "xml",
  "html",
  "css",
  "scss",
  "vue",
  "svelte",
  "astro",
  "vsix",
  "crx",
  "xpi",
  "apk",
  "aab",
  "ipa",
  "jar",
  "wasm",
]);

const IMAGE_ASSET_EXTENSIONS = new Set([
  "svg",
  "tiff",
  "tif",
  "bmp",
  "heic",
  "heif",
  "raw",
  "cr2",
  "nef",
  "arw",
  "dng",
  "xmp",
]);

const ARCHIVE_EXTENSIONS = new Set([
  "zip",
  "rar",
  "7z",
  "tar",
  "gz",
  "bz2",
  "xz",
  "tgz",
]);

/**
 * Return a human-readable detected file format badge (e.g. "MP4 Video", "Unity Package", "PDF Document").
 */
export function detectFileFormatBadge(filename: string, mimeType = ""): string {
  const ext = getFileExtension(filename);
  if (!ext) {
    if (mimeType.startsWith("video/")) return "Video Stream";
    if (mimeType.startsWith("audio/")) return "Audio Track";
    if (mimeType.startsWith("image/")) return "Image Asset";
    return "Binary Package";
  }

  const friendlyNames: Record<string, string> = {
    unitypackage: "Unity Package (.unitypackage)",
    uasset: "Unreal Asset (.uasset)",
    blend: "Blender Scene (.blend)",
    fbx: "3D Exchange (.fbx)",
    glb: "glTF Binary (.glb)",
    gltf: "glTF 3D (.gltf)",
    obj: "Wavefront 3D (.obj)",
    stl: "3D Printable (.stl)",
    mp4: "MP4 Video (.mp4)",
    mov: "QuickTime Video (.mov)",
    webm: "WebM Video (.webm)",
    mkv: "MKV Video (.mkv)",
    aep: "After Effects (.aep)",
    prproj: "Premiere Pro (.prproj)",
    mogrt: "Motion Graphic (.mogrt)",
    cube: "3D Color LUT (.cube)",
    mp3: "MP3 Audio (.mp3)",
    wav: "Lossless WAV (.wav)",
    flac: "Lossless FLAC (.flac)",
    ogg: "OGG Audio (.ogg)",
    mid: "MIDI Sequence (.mid)",
    als: "Ableton Live (.als)",
    flp: "FL Studio (.flp)",
    fig: "Figma File (.fig)",
    sketch: "Sketch Design (.sketch)",
    psd: "Photoshop (.psd)",
    ai: "Illustrator (.ai)",
    procreate: "Procreate (.procreate)",
    otf: "OpenType Font (.otf)",
    ttf: "TrueType Font (.ttf)",
    woff2: "Web Font (.woff2)",
    pdf: "PDF Document (.pdf)",
    epub: "EPUB E-Book (.epub)",
    pptx: "Presentation (.pptx)",
    xlsx: "Spreadsheet (.xlsx)",
    docx: "Word Document (.docx)",
    safetensors: "SafeTensors Model (.safetensors)",
    gguf: "GGUF Weights (.gguf)",
    vsix: "VS Code Extension (.vsix)",
    zip: "ZIP Archive (.zip)",
    rar: "RAR Archive (.rar)",
    "7z": "7-Zip Archive (.7z)",
  };

  return friendlyNames[ext] || `${ext.toUpperCase()} File (.${ext})`;
}

/**
 * Auto-detect AssetCategory across all digital upload formats from filename extension, MIME type, and archive keywords.
 */
export function detectAssetCategory(filename: string, mimeType = ""): AssetCategory {
  const ext = getFileExtension(filename);
  const mime = mimeType.toLowerCase();
  const baseName = filename.replace(/\.[^.]+$/, "").toLowerCase();

  if (GAME_EXTENSIONS.has(ext)) {
    return "UNITY";
  }

  if (MODEL_3D_EXTENSIONS.has(ext) || mime.startsWith("model/")) {
    return "BLENDER";
  }

  if (VIDEO_MOTION_EXTENSIONS.has(ext) || mime.startsWith("video/")) {
    return "VIDEO";
  }

  if (AUDIO_SOUND_EXTENSIONS.has(ext) || mime.startsWith("audio/")) {
    return "AUDIO";
  }

  if (UI_DESIGN_EXTENSIONS.has(ext) || mime.startsWith("font/")) {
    return "UI_KIT";
  }

  if (AI_MODEL_EXTENSIONS.has(ext)) {
    return "AI_PROMPT";
  }

  if (
    EBOOK_DOC_EXTENSIONS.has(ext) ||
    mime === "application/pdf" ||
    mime === "application/epub+zip" ||
    mime.startsWith("application/vnd.openxmlformats-officedocument") ||
    mime === "text/csv" ||
    mime === "text/markdown"
  ) {
    if (/(^|[-_\s.])(prompt|prompts|midjourney|chatgpt|claude|llm)([-_\s.]|$)/i.test(baseName)) {
      return "AI_PROMPT";
    }
    return "EBOOK";
  }

  if (
    CODE_SCRIPT_EXTENSIONS.has(ext) ||
    mime === "application/javascript" ||
    mime === "text/javascript" ||
    mime === "application/wasm"
  ) {
    if (/(^|[-_\s.])(n8n|comfyui|workflow|langchain|prompt|prompts)([-_\s.]|$)/i.test(baseName)) {
      return "AI_PROMPT";
    }
    if (ext === "json" && /(^|[-_\s.])lottie([-_\s.]|$)/i.test(baseName)) {
      return "VIDEO";
    }
    return "CODE";
  }

  if (ARCHIVE_EXTENSIONS.has(ext)) {
    if (
      /(^|[-_\s.])(unity|unreal|ue4|ue5|godot|tilemap|spritesheet|gamedev)([-_\s.]|$)/i.test(
        baseName
      )
    ) {
      return "UNITY";
    }
    if (
      /(^|[-_\s.])(blender|3d|lowpoly|pbr|mesh|rig|sculpt|mocap|stl|fbx|obj)([-_\s.]|$)/i.test(
        baseName
      )
    ) {
      return "BLENDER";
    }
    if (
      /(^|[-_\s.])(ui|uikit|ux|figma|sketch|wireframe|kit|icons?|glyphs?|design|mockup|font|fonts|typeface|brushes|procreate)([-_\s.]|$)/i.test(
        baseName
      )
    ) {
      return "UI_KIT";
    }
    if (
      /(^|[-_\s.])(video|footage|after[-_\s.]?effects|premiere|davinci|mogrt|lut|luts|vfx|motion|opener|transitions?)([-_\s.]|$)/i.test(
        baseName
      )
    ) {
      return "VIDEO";
    }
    if (
      /(^|[-_\s.])(audio|sfx|sound|sounds|music|beats?|loops?|samples?|stems?|serum|vital|ableton|midi|synth)([-_\s.]|$)/i.test(
        baseName
      )
    ) {
      return "AUDIO";
    }
    if (
      /(^|[-_\s.])(prompt|prompts|midjourney|chatgpt|claude|llm|lora|comfyui|n8n|workflow|langchain|stable[-_\s.]?diffusion)([-_\s.]|$)/i.test(
        baseName
      )
    ) {
      return "AI_PROMPT";
    }
    if (
      /(^|[-_\s.])(ebook|book|guide|handbook|manual|cheatsheet|notion|pitch[-_\s.]?deck|slides|resume|spreadsheet)([-_\s.]|$)/i.test(
        baseName
      )
    ) {
      return "EBOOK";
    }
    if (
      /(^|[-_\s.])(api|sdk|script|scripts|cli|plugin|extension|microservice|backend|scraper|automation|boilerplate|saas|starter)([-_\s.]|$)/i.test(
        baseName
      )
    ) {
      return "CODE";
    }
    if (
      /(^|[-_\s.])(photo|photos|wallpapers?|illustrations?|textures?|overlays?|lightroom)([-_\s.]|$)/i.test(
        baseName
      )
    ) {
      return "IMAGE";
    }
    if (
      /(^|[-_\s.])(theme|themes|template|templates|landing|nextjs|react|tailwind|vue|nuxt|wordpress|shopify|dashboard|html)([-_\s.]|$)/i.test(
        baseName
      )
    ) {
      return "THEME";
    }
    return "OTHER";
  }

  if (
    RASTER_IMAGE_EXTENSIONS.has(ext) ||
    IMAGE_ASSET_EXTENSIONS.has(ext) ||
    mime.startsWith("image/")
  ) {
    return "IMAGE";
  }

  return "OTHER";
}

function isRasterPreviewCandidate(file: File): boolean {
  const ext = getFileExtension(file.name);
  const mime = file.type.toLowerCase();
  return RASTER_IMAGE_EXTENSIONS.has(ext) || mime.startsWith("image/");
}

function isCoverFileName(filename: string): boolean {
  const baseName = filename.replace(/\.[^.]+$/, "").trim();
  return COVER_NAME_PATTERN.test(baseName);
}

/**
 * Auto-sort dropped files into Main Asset Payload, Cover Thumbnail, and Screenshots.
 */
export function sortDroppedFiles(files: File[]): SortedDropResult {
  if (files.length === 0) {
    return { mainFile: null, thumbnailFile: null, screenshotFiles: [] };
  }

  const nonImagePayloads: File[] = [];
  const imageFiles: File[] = [];

  for (const file of files) {
    if (isRasterPreviewCandidate(file)) {
      imageFiles.push(file);
    } else {
      nonImagePayloads.push(file);
    }
  }

  // Case 1: At least one primary archive / 3D / document / package file was dropped
  if (nonImagePayloads.length > 0) {
    const mainFile = nonImagePayloads[0];
    const coverIndex = imageFiles.findIndex((img) => isCoverFileName(img.name));

    if (coverIndex >= 0) {
      const thumbnailFile = imageFiles[coverIndex];
      const screenshotFiles = imageFiles.filter((_, idx) => idx !== coverIndex);
      return { mainFile, thumbnailFile, screenshotFiles };
    }

    const thumbnailFile = imageFiles[0] ?? null;
    const screenshotFiles = imageFiles.slice(1);
    return { mainFile, thumbnailFile, screenshotFiles };
  }

  // Case 2: Only image files were dropped (e.g., selling an IMAGE asset)
  if (imageFiles.length === 1) {
    return {
      mainFile: imageFiles[0],
      thumbnailFile: null,
      screenshotFiles: [],
    };
  }

  const explicitCoverIdx = imageFiles.findIndex((img) => isCoverFileName(img.name));
  if (explicitCoverIdx >= 0) {
    const thumbnailFile = imageFiles[explicitCoverIdx];
    const remaining = imageFiles.filter((_, idx) => idx !== explicitCoverIdx);
    const mainFile = remaining[0] ?? thumbnailFile;
    const screenshotFiles = remaining.slice(1);
    return {
      mainFile,
      thumbnailFile: mainFile === thumbnailFile ? null : thumbnailFile,
      screenshotFiles,
    };
  }

  return {
    mainFile: imageFiles[0],
    thumbnailFile: imageFiles[1] ?? null,
    screenshotFiles: imageFiles.slice(2),
  };
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export interface UseFastAssetUploadOptions {
  initialAsset?: DigitalAsset | null;
  onPublishSuccess?: (asset: DigitalAsset) => void;
}

export interface UseFastAssetUploadReturn {
  assetId: string | null;
  mainFile: File | null;
  mainPreviewUrl: string | null;
  detectedTitle: string;
  detectedCategory: AssetCategory;
  detectedFormatLabel: string;
  detectedResolution: string;
  status: FastUploadStatus;
  progress: number;
  errorMessage: string | null;
  statusAnnouncement: string;
  thumbnail: LocalPreviewItem | null;
  screenshots: LocalPreviewItem[];
  pendingCoverCrop: PendingCoverCropState | null;
  isUploadingThumbnail: boolean;
  isUploadingScreenshots: boolean;
  handleFilesDrop: (incoming: FileList | File[]) => void;
  setCustomThumbnail: (file: File | null) => void;
  openCoverCropper: () => void;
  closeCoverCropper: () => void;
  applyCoverCrop: (croppedFile: File) => void;
  addCustomScreenshots: (incoming: FileList | File[]) => void;
  removeCustomScreenshot: (id: string) => void;
  retryUpload: () => void;
  resetUpload: () => void;
  publishAsset: (values: QuickPublishFormValues) => Promise<DigitalAsset>;
}

export function useFastAssetUpload(
  options: UseFastAssetUploadOptions = {}
): UseFastAssetUploadReturn {
  const { initialAsset = null, onPublishSuccess } = options;
  const queryClient = useQueryClient();

  const objectUrlsRef = useRef<Set<string>>(new Set());
  const abortControllerRef = useRef<AbortController | null>(null);
  const latestAssetIdRef = useRef<string | null>(initialAsset?.id ?? null);
  const latestThumbnailRef = useRef<LocalPreviewItem | null>(null);
  const rawCoverSourceRef = useRef<{
    file: File;
    sourceUrl: string;
    width: number;
    height: number;
  } | null>(null);

  const [assetId, setAssetId] = useState<string | null>(() => initialAsset?.id ?? null);
  const [mainFile, setMainFile] = useState<File | null>(null);
  const [mainPreviewUrl, setMainPreviewUrl] = useState<string | null>(null);
  const [detectedTitle, setDetectedTitle] = useState<string>(
    () => initialAsset?.title ?? ""
  );
  const [detectedCategory, setDetectedCategory] = useState<AssetCategory>(() => {
    if (initialAsset?.asset_category) {
      return initialAsset.asset_category;
    }
    return "OTHER";
  });
  const [detectedFormatLabel, setDetectedFormatLabel] = useState<string>(() => {
    const existingFile = initialAsset?.files?.[0]?.file_name;
    return existingFile ? detectFileFormatBadge(existingFile) : "";
  });
  const [detectedResolution, setDetectedResolution] = useState<string>("");

  const [status, setStatus] = useState<FastUploadStatus>(() =>
    initialAsset?.id ? "READY" : "IDLE"
  );
  const [progress, setProgress] = useState<number>(() =>
    initialAsset?.id ? 100 : 0
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusAnnouncement, setStatusAnnouncement] = useState<string>("");
  const [pendingCoverCrop, setPendingCoverCrop] =
    useState<PendingCoverCropState | null>(null);

  const [thumbnail, setThumbnail] = useState<LocalPreviewItem | null>(() => {
    const existingThumb =
      initialAsset?.media?.find((m) => m.media_type === "thumbnail")?.url ||
      initialAsset?.thumbnail_url ||
      initialAsset?.thumbnailUrl;
    if (!existingThumb) return null;
    return {
      id: "existing-thumb",
      fileName: "Cover Thumbnail",
      fileSize: 0,
      mimeType: "image/webp",
      previewUrl: existingThumb,
      remoteUrl: existingThumb,
      progress: 100,
      status: "UPLOADED",
    };
  });

  useEffect(() => {
    latestThumbnailRef.current = thumbnail;
  }, [thumbnail]);

  const [screenshots, setScreenshots] = useState<LocalPreviewItem[]>(() => {
    const existingShots =
      initialAsset?.media?.filter((m) => m.media_type === "screenshot") ?? [];
    return existingShots
      .filter((m) => Boolean(m.url))
      .map((m) => ({
        id: m.id,
        fileName: m.file_name || "Screenshot",
        fileSize: m.file_size_bytes || 0,
        mimeType: m.mime_type || "image/webp",
        previewUrl: m.url || "",
        remoteUrl: m.url,
        storageKey: m.storage_key,
        progress: 100,
        status: "UPLOADED" as const,
      }));
  });

  const createTrackedObjectUrl = useCallback((file: File): string => {
    const url = URL.createObjectURL(file);
    objectUrlsRef.current.add(url);
    return url;
  }, []);

  const revokeTrackedObjectUrl = useCallback((url?: string | null) => {
    if (url && objectUrlsRef.current.has(url)) {
      URL.revokeObjectURL(url);
      objectUrlsRef.current.delete(url);
    }
  }, []);

  // Revoke all local blob URLs and cancel active uploads on unmount
  useEffect(() => {
    const trackedUrls = objectUrlsRef.current;
    return () => {
      abortControllerRef.current?.abort();
      trackedUrls.forEach((url) => {
        URL.revokeObjectURL(url);
      });
      trackedUrls.clear();
    };
  }, []);

  const validateMainPayloadFile = useCallback(
    async (
      file: File
    ): Promise<{ valid: boolean; width?: number; height?: number }> => {
      if (file.size === 0) {
        toast.error("Empty File Selected", {
          description: `"${file.name}" contains 0 bytes. Please choose a valid digital asset file.`,
        });
        return { valid: false };
      }

      const isImageAsset = detectAssetCategory(file.name, file.type) === "IMAGE";

      if (isImageAsset && file.size < MIN_IMAGE_DELIVERABLE_BYTES) {
        toast.error("Image Deliverable Below 4 MB Minimum", {
          description: `"${file.name}" is ${formatBytes(file.size)}. Image / Graphic deliverables must be at least 4 MB (4 MB – 50 MB allowed). Please upload a higher-quality source image.`,
        });
        return { valid: false };
      }

      if (isImageAsset && file.size > MAX_IMAGE_DELIVERABLE_BYTES) {
        toast.error("Image Deliverable Exceeds 50 MB Limit", {
          description: `"${file.name}" is ${formatBytes(file.size)}. Image / Graphic deliverables must be between 4 MB and 50 MB. Please compress the image.`,
        });
        return { valid: false };
      }

      if (!isImageAsset && file.size > MAX_ASSET_PAYLOAD_BYTES) {
        toast.error("Deliverable Exceeds 500 MB Limit", {
          description: `"${file.name}" is ${formatBytes(file.size)}. The maximum allowed asset package size is 500 MB. Please compress or split the archive.`,
        });
        return { valid: false };
      }

      if (isRasterImageDeliverable(file)) {
        const dims = await probeImageDimensions(file);
        if (!dims) {
          toast.error("Invalid Image File", {
            description: `"${file.name}" could not be decoded as a valid image. Please upload an uncorrupted PNG, JPG, or WebP file.`,
          });
          return { valid: false };
        }

        if (dims.width < MIN_MAIN_IMAGE_WIDTH || dims.height < MIN_MAIN_IMAGE_HEIGHT) {
          toast.error("Image Resolution Too Low", {
            description: `"${file.name}" is ${dims.width} × ${dims.height} px (${formatBytes(file.size)}). Image / Graphic deliverables must be at least ${MIN_MAIN_IMAGE_WIDTH} × ${MIN_MAIN_IMAGE_HEIGHT} px (HD).`,
          });
          return { valid: false };
        }

        return { valid: true, width: dims.width, height: dims.height };
      }

      return { valid: true };
    },
    []
  );

  const validatePreviewImageFile = useCallback(
    async (
      file: File,
      roleLabel: "thumbnail" | "screenshot"
    ): Promise<{
      valid: boolean;
      width?: number;
      height?: number;
      needsCrop?: boolean;
    }> => {
      if (file.size === 0) {
        toast.error("Empty Image File", {
          description: `"${file.name}" is empty (0 bytes). Please select a valid PNG, JPG, or WebP image.`,
        });
        return { valid: false };
      }

      const ext = getFileExtension(file.name);
      const mime = file.type.toLowerCase();
      if (!ALLOWED_PREVIEW_MIMES.has(mime) && !PREVIEW_IMAGE_EXTENSIONS.has(ext)) {
        toast.error("Unsupported Preview Format", {
          description: `"${file.name}" is not a supported showcase image. Please use PNG, JPG, or WebP for ${roleLabel}s.`,
        });
        return { valid: false };
      }

      if (file.size > MAX_PREVIEW_IMAGE_BYTES) {
        toast.error("Image Exceeds 5 MB Limit", {
          description: `"${file.name}" is ${formatBytes(file.size)}. Showcase ${roleLabel}s must be 5 MB or smaller. Please compress the image.`,
        });
        return { valid: false };
      }

      const dims = await probeImageDimensions(file);
      if (!dims) {
        toast.error("Invalid Preview Image", {
          description: `"${file.name}" could not be decoded as a valid image. Please select another PNG, JPG, or WebP file.`,
        });
        return { valid: false };
      }

      if (dims.width < MIN_PREVIEW_WIDTH || dims.height < MIN_PREVIEW_HEIGHT) {
        toast.error("Preview Resolution Too Low", {
          description: `"${file.name}" is ${dims.width} × ${dims.height} px (${formatBytes(file.size)}). Showcase ${roleLabel}s must be at least ${MIN_PREVIEW_WIDTH} × ${MIN_PREVIEW_HEIGHT} px.`,
        });
        return { valid: false };
      }

      const needsCrop =
        roleLabel === "thumbnail" && !isValidCoverAspectRatio(dims.width, dims.height);

      return {
        valid: true,
        width: dims.width,
        height: dims.height,
        needsCrop,
      };
    },
    []
  );

  /**
   * Independent Thumbnail Upload Pipeline (decoupled from screenshots & main asset).
   */
  const uploadSingleThumbnail = useCallback(
    async (targetAssetId: string, item: LocalPreviewItem) => {
      if (!item.file) return;

      setThumbnail((prev) =>
        prev && prev.id === item.id ? { ...prev, status: "UPLOADING", progress: 0 } : prev
      );

      try {
        const intent = await assetService.requestPreviewUploadIntent(targetAssetId, {
          fileName: item.file.name,
          mimeType: item.file.type || "image/webp",
          fileSize: item.file.size,
          previewType: "thumbnail",
        });

        await assetService.uploadFileDirect(intent.presignedUrl, item.file, (pct) => {
          setThumbnail((prev) =>
            prev && prev.id === item.id ? { ...prev, progress: pct } : prev
          );
        });

        setThumbnail((prev) =>
          prev && prev.id === item.id
            ? {
                ...prev,
                progress: 100,
                status: "UPLOADED",
                storageKey: intent.storageKey,
                remoteUrl: intent.publicUrl ? resolveMediaUrl(intent.publicUrl) : undefined,
              }
            : prev
        );
      } catch (err) {
        const msg = getHumanErrorMessage(
          err,
          `Unable to upload cover thumbnail "${item.fileName}".`
        );
        setThumbnail((prev) =>
          prev && prev.id === item.id ? { ...prev, status: "ERROR" } : prev
        );
        toast.error("Thumbnail Upload Failed", { description: msg });
      }
    },
    []
  );

  /**
   * Independent Parallel Screenshot Upload Pipeline (`Promise.allSettled`).
   */
  const uploadParallelScreenshots = useCallback(
    async (targetAssetId: string, items: LocalPreviewItem[]) => {
      const uploadable = items.filter((item) => Boolean(item.file));
      if (uploadable.length === 0) return;

      const targetIds = new Set(uploadable.map((u) => u.id));
      setScreenshots((prev) =>
        prev.map((s) =>
          targetIds.has(s.id) ? { ...s, status: "UPLOADING", progress: 0 } : s
        )
      );

      await Promise.allSettled(
        uploadable.map(async (item) => {
          if (!item.file) return;
          try {
            const intent = await assetService.requestPreviewUploadIntent(targetAssetId, {
              fileName: item.file.name,
              mimeType: item.file.type || "image/webp",
              fileSize: item.file.size,
              previewType: "screenshot",
            });

            await assetService.uploadFileDirect(intent.presignedUrl, item.file, (pct) => {
              setScreenshots((prev) =>
                prev.map((s) => (s.id === item.id ? { ...s, progress: pct } : s))
              );
            });

            setScreenshots((prev) =>
              prev.map((s) =>
                s.id === item.id
                  ? {
                      ...s,
                      progress: 100,
                      status: "UPLOADED",
                      storageKey: intent.storageKey,
                      remoteUrl: intent.publicUrl ? resolveMediaUrl(intent.publicUrl) : undefined,
                    }
                  : s
              )
            );
          } catch (err) {
            const msg = getHumanErrorMessage(
              err,
              `Unable to upload screenshot "${item.fileName}".`
            );
            setScreenshots((prev) =>
              prev.map((s) => (s.id === item.id ? { ...s, status: "ERROR" } : s))
            );
            toast.error("Screenshot Upload Failed", { description: msg });
          }
        })
      );
    },
    []
  );

  /**
   * Background upload mutation for the primary digital asset payload.
   */
  const uploadMainAssetMutation = useMutation({
    mutationFn: async ({
      file,
      category,
      pendingThumb,
      pendingShots,
    }: {
      file: File;
      category: AssetCategory;
      pendingThumb: LocalPreviewItem | null;
      pendingShots: LocalPreviewItem[];
    }) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setStatus("UPLOADING");
      setProgress(0);
      setErrorMessage(null);
      setStatusAnnouncement(
        `Uploading ${file.name} (${formatBytes(file.size)}) in the background.`
      );

      const intent = await assetService.requestUploadIntent({
        ...(latestAssetIdRef.current ? { assetId: latestAssetIdRef.current } : {}),
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        fileSize: file.size,
        category,
      });

      latestAssetIdRef.current = intent.assetId;
      setAssetId(intent.assetId);

      // Fire optional preview pipelines independently without blocking main asset upload
      const activeThumb =
        pendingThumb ??
        (latestThumbnailRef.current?.status === "READY" && latestThumbnailRef.current.file
          ? latestThumbnailRef.current
          : null);
      if (activeThumb?.file) {
        void uploadSingleThumbnail(intent.assetId, activeThumb);
      }
      if (pendingShots.length > 0) {
        void uploadParallelScreenshots(intent.assetId, pendingShots);
      }

      await assetService.uploadAssetWithIntent(
        file,
        intent,
        (pct) => {
          setProgress(pct);
        },
        controller.signal
      );

      return intent.assetId;
    },
    onSuccess: (_resolvedAssetId, variables) => {
      setProgress(100);
      setStatus("READY");
      setErrorMessage(null);
      setStatusAnnouncement(
        `${variables.file.name} finished uploading and is ready to publish.`
      );
      toast.success("Asset Upload Ready", {
        description: `"${variables.file.name}" is uploaded and ready to publish.`,
      });
    },
    onError: (err) => {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      const humanMsg = getHumanErrorMessage(
        err,
        "Unable to upload your asset file right now. Please try again."
      );
      setStatus("ERROR");
      setErrorMessage(humanMsg);
      setStatusAnnouncement(`Upload failed: ${humanMsg}`);
      toast.error("Asset Upload Failed", {
        description: humanMsg,
      });
    },
  });

  /**
   * Publish mutation for transitioning DRAFT asset with title, price, category, previews, and metadata.
   */
  const publishMutation = useMutation({
    mutationFn: async (values: QuickPublishFormValues) => {
      const targetId = latestAssetIdRef.current || assetId;
      if (!targetId) {
        throw new Error(
          "Please drop an asset file and wait for upload initialization before publishing."
        );
      }

      if (values.category === "IMAGE" && mainFile) {
        if (mainFile.size < MIN_IMAGE_DELIVERABLE_BYTES) {
          throw new Error(
            `"${mainFile.name}" is ${formatBytes(mainFile.size)}. Image / Graphic deliverables must be at least 4 MB (4 MB – 50 MB allowed).`
          );
        }
        if (mainFile.size > MAX_IMAGE_DELIVERABLE_BYTES) {
          throw new Error(
            `"${mainFile.name}" is ${formatBytes(mainFile.size)}. Image / Graphic deliverables cannot exceed 50 MB.`
          );
        }
      }

      setStatus("PUBLISHING");
      setStatusAnnouncement(`Publishing "${values.title}"...`);

      const cleanMetadata: AssetMetadata = {};
      if (values.metadata) {
        for (const [key, val] of Object.entries(values.metadata)) {
          if (val !== undefined && val !== "") {
            cleanMetadata[key] = val;
          }
        }
      }

      const customPreviews: CustomPreviewPayload[] = [];
      if (thumbnail) {
        customPreviews.push({
          fileName: thumbnail.fileName,
          mimeType: thumbnail.mimeType,
          fileSize: thumbnail.fileSize,
          type: "thumbnail",
          storageKey: thumbnail.storageKey,
          url: thumbnail.remoteUrl,
        });
      }
      for (const shot of screenshots) {
        customPreviews.push({
          fileName: shot.fileName,
          mimeType: shot.mimeType,
          fileSize: shot.fileSize,
          type: "screenshot",
          storageKey: shot.storageKey,
          url: shot.remoteUrl,
        });
      }

      const screenshotUrls = screenshots
        .map((s) => s.remoteUrl)
        .filter((url): url is string => Boolean(url));

      const trimmedShortDescription = values.shortDescription?.trim();

      const payload: PublishAssetPayload = {
        title: values.title.trim(),
        ...(trimmedShortDescription ? { shortDescription: trimmedShortDescription } : {}),
        price: values.price,
        category: values.category,
        ...(Object.keys(cleanMetadata).length > 0 ? { metadata: cleanMetadata } : {}),
        ...(thumbnail?.remoteUrl ? { thumbnailUrl: thumbnail.remoteUrl } : {}),
        ...(screenshotUrls.length > 0 ? { screenshotUrls } : {}),
        ...(customPreviews.length > 0 ? { customPreviews } : {}),
      };

      return assetService.publishDraftAsset(targetId, payload);
    },
    onSuccess: async (publishedAsset) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["seller", "assets"] }),
        queryClient.invalidateQueries({ queryKey: queryKeys.assets.all }),
      ]);
      setStatus("READY");
      const isPendingApproval = publishedAsset.status === "pending";
      setStatusAnnouncement(
        isPendingApproval
          ? `"${publishedAsset.title}" has been submitted for admin approval.`
          : `"${publishedAsset.title}" has been published.`
      );
      toast.success(
        isPendingApproval ? "Asset Submitted for Review!" : "Asset Published!",
        {
          description: isPendingApproval
            ? `"${publishedAsset.title}" has been sent to administrators for approval.`
            : `"${publishedAsset.title}" is now live in your seller catalog.`,
        }
      );
      onPublishSuccess?.(publishedAsset);
    },
    onError: (err) => {
      setStatus("READY");
      const humanMsg = getHumanErrorMessage(
        err,
        "Unable to publish your asset right now. Please review your details and try again."
      );
      setStatusAnnouncement(`Publish failed: ${humanMsg}`);
      toast.error("Publish Failed", {
        description: humanMsg,
      });
    },
  });

  const stageCoverCrop = useCallback(
    (file: File, width: number, height: number) => {
      const sourceUrl = createTrackedObjectUrl(file);
      revokeTrackedObjectUrl(rawCoverSourceRef.current?.sourceUrl);
      rawCoverSourceRef.current = { file, sourceUrl, width, height };
      setPendingCoverCrop({ file, sourceUrl, width, height });
      toast.info("Crop Cover Thumbnail", {
        description: `"${file.name}" is ${width} × ${height} px. Frame your cover to fit the 16:10 catalog card.`,
      });
    },
    [createTrackedObjectUrl, revokeTrackedObjectUrl]
  );

  const handleFilesDrop = useCallback(
    (incoming: FileList | File[]) => {
      const fileList = Array.from(incoming);
      if (fileList.length === 0) return;

      void (async () => {
        const sorted = sortDroppedFiles(fileList);

        // Validate custom thumbnail & screenshots in parallel so neither blocks the other
        const [thumbCheck, shotChecks, mainCheck] = await Promise.all([
          sorted.thumbnailFile
            ? validatePreviewImageFile(sorted.thumbnailFile, "thumbnail")
            : Promise.resolve(null),
          Promise.all(
            sorted.screenshotFiles.map(async (shotFile) => ({
              file: shotFile,
              result: await validatePreviewImageFile(shotFile, "screenshot"),
            }))
          ),
          sorted.mainFile
            ? validateMainPayloadFile(sorted.mainFile)
            : Promise.resolve(null),
        ]);

        let nextThumbItem: LocalPreviewItem | null = null;
        if (sorted.thumbnailFile && thumbCheck?.valid) {
          if (thumbCheck.needsCrop && thumbCheck.width && thumbCheck.height) {
            stageCoverCrop(sorted.thumbnailFile, thumbCheck.width, thumbCheck.height);
          } else {
            const previewUrl = createTrackedObjectUrl(sorted.thumbnailFile);
            revokeTrackedObjectUrl(rawCoverSourceRef.current?.sourceUrl);
            rawCoverSourceRef.current = {
              file: sorted.thumbnailFile,
              sourceUrl: previewUrl,
              width: thumbCheck.width ?? MIN_PREVIEW_WIDTH,
              height: thumbCheck.height ?? MIN_PREVIEW_HEIGHT,
            };
            nextThumbItem = {
              id: createId("thumb"),
              file: sorted.thumbnailFile,
              fileName: sorted.thumbnailFile.name,
              fileSize: sorted.thumbnailFile.size,
              mimeType: sorted.thumbnailFile.type || "image/webp",
              previewUrl,
              width: thumbCheck.width,
              height: thumbCheck.height,
              progress: 0,
              status: "READY",
            };
            setThumbnail((prev) => {
              if (prev?.previewUrl !== rawCoverSourceRef.current?.sourceUrl) {
                revokeTrackedObjectUrl(prev?.previewUrl);
              }
              return nextThumbItem;
            });
          }
        }

        const nextShotItems: LocalPreviewItem[] = [];
        for (const { file: shotFile, result } of shotChecks) {
          if (result.valid) {
            const previewUrl = createTrackedObjectUrl(shotFile);
            nextShotItems.push({
              id: createId("shot"),
              file: shotFile,
              fileName: shotFile.name,
              fileSize: shotFile.size,
              mimeType: shotFile.type || "image/webp",
              previewUrl,
              width: result.width,
              height: result.height,
              progress: 0,
              status: "READY",
            });
          }
        }
        if (nextShotItems.length > 0) {
          setScreenshots((prev) => [...prev, ...nextShotItems]);
        }

        if (sorted.mainFile) {
          if (!mainCheck?.valid) {
            return;
          }

          const cleanTitle = parseCleanAssetTitle(sorted.mainFile.name);
          const autoCategory = detectAssetCategory(
            sorted.mainFile.name,
            sorted.mainFile.type
          );

          setMainFile(sorted.mainFile);
          setDetectedTitle(cleanTitle);
          setDetectedCategory(autoCategory);
          setDetectedFormatLabel(
            detectFileFormatBadge(sorted.mainFile.name, sorted.mainFile.type)
          );
          setDetectedResolution(
            mainCheck.width && mainCheck.height
              ? `${mainCheck.width} × ${mainCheck.height} px`
              : ""
          );

          setMainPreviewUrl((prevUrl) => {
            revokeTrackedObjectUrl(prevUrl);
            if (isRasterPreviewCandidate(sorted.mainFile!)) {
              return createTrackedObjectUrl(sorted.mainFile!);
            }
            return null;
          });

          uploadMainAssetMutation.mutate({
            file: sorted.mainFile,
            category: autoCategory,
            pendingThumb: nextThumbItem,
            pendingShots: nextShotItems,
          });
        } else if (latestAssetIdRef.current) {
          if (nextThumbItem) {
            void uploadSingleThumbnail(latestAssetIdRef.current, nextThumbItem);
          }
          if (nextShotItems.length > 0) {
            void uploadParallelScreenshots(latestAssetIdRef.current, nextShotItems);
          }
        }
      })();
    },
    [
      createTrackedObjectUrl,
      revokeTrackedObjectUrl,
      stageCoverCrop,
      uploadMainAssetMutation,
      uploadParallelScreenshots,
      uploadSingleThumbnail,
      validateMainPayloadFile,
      validatePreviewImageFile,
    ]
  );

  const setCustomThumbnail = useCallback(
    (file: File | null) => {
      if (!file) {
        setThumbnail((prev) => {
          revokeTrackedObjectUrl(prev?.previewUrl);
          return null;
        });
        revokeTrackedObjectUrl(rawCoverSourceRef.current?.sourceUrl);
        rawCoverSourceRef.current = null;
        return;
      }

      void (async () => {
        const check = await validatePreviewImageFile(file, "thumbnail");
        if (!check.valid) {
          return;
        }

        if (check.needsCrop && check.width && check.height) {
          stageCoverCrop(file, check.width, check.height);
          return;
        }

        const previewUrl = createTrackedObjectUrl(file);
        revokeTrackedObjectUrl(rawCoverSourceRef.current?.sourceUrl);
        rawCoverSourceRef.current = {
          file,
          sourceUrl: previewUrl,
          width: check.width ?? MIN_PREVIEW_WIDTH,
          height: check.height ?? MIN_PREVIEW_HEIGHT,
        };

        const item: LocalPreviewItem = {
          id: createId("thumb"),
          file,
          fileName: file.name,
          fileSize: file.size,
          mimeType: file.type || "image/webp",
          previewUrl,
          width: check.width,
          height: check.height,
          progress: 0,
          status: "READY",
        };

        setThumbnail((prev) => {
          if (prev?.previewUrl !== previewUrl) {
            revokeTrackedObjectUrl(prev?.previewUrl);
          }
          return item;
        });

        if (latestAssetIdRef.current) {
          void uploadSingleThumbnail(latestAssetIdRef.current, item);
        }
      })();
    },
    [
      createTrackedObjectUrl,
      revokeTrackedObjectUrl,
      stageCoverCrop,
      uploadSingleThumbnail,
      validatePreviewImageFile,
    ]
  );

  const openCoverCropper = useCallback(() => {
    if (rawCoverSourceRef.current) {
      setPendingCoverCrop({ ...rawCoverSourceRef.current });
      return;
    }
    if (thumbnail?.previewUrl) {
      setPendingCoverCrop({
        file:
          thumbnail.file ??
          new File([], thumbnail.fileName || "cover-thumbnail.webp", {
            type: thumbnail.mimeType || "image/webp",
          }),
        sourceUrl: thumbnail.previewUrl,
        width: thumbnail.width ?? MIN_PREVIEW_WIDTH,
        height: thumbnail.height ?? MIN_PREVIEW_HEIGHT,
      });
    }
  }, [thumbnail]);

  const closeCoverCropper = useCallback(() => {
    setPendingCoverCrop(null);
  }, []);

  const applyCoverCrop = useCallback(
    (croppedFile: File) => {
      if (croppedFile.size > MAX_PREVIEW_IMAGE_BYTES) {
        toast.error("Cropped Cover Exceeds 5 MB Limit", {
          description: `The cropped cover image is ${formatBytes(croppedFile.size)}, which exceeds the 5 MB maximum. Please choose a simpler cover image.`,
        });
        return;
      }

      const previewUrl = createTrackedObjectUrl(croppedFile);
      const item: LocalPreviewItem = {
        id: createId("thumb"),
        file: croppedFile,
        fileName: croppedFile.name,
        fileSize: croppedFile.size,
        mimeType: croppedFile.type || "image/webp",
        previewUrl,
        progress: 0,
        status: "READY",
      };

      setThumbnail((prev) => {
        if (
          prev?.previewUrl &&
          prev.previewUrl !== rawCoverSourceRef.current?.sourceUrl
        ) {
          revokeTrackedObjectUrl(prev.previewUrl);
        }
        return item;
      });
      setPendingCoverCrop(null);

      toast.success("Cover Thumbnail Cropped", {
        description: "Cropped 16:10 cover thumbnail applied to your asset.",
      });

      if (latestAssetIdRef.current) {
        void uploadSingleThumbnail(latestAssetIdRef.current, item);
      }
    },
    [createTrackedObjectUrl, revokeTrackedObjectUrl, uploadSingleThumbnail]
  );

  const addCustomScreenshots = useCallback(
    (incoming: FileList | File[]) => {
      const files = Array.from(incoming);
      if (files.length === 0) return;

      void (async () => {
        const checks = await Promise.all(
          files.map(async (file) => ({
            file,
            result: await validatePreviewImageFile(file, "screenshot"),
          }))
        );

        const validItems: LocalPreviewItem[] = [];
        for (const { file, result } of checks) {
          if (result.valid) {
            const previewUrl = createTrackedObjectUrl(file);
            validItems.push({
              id: createId("shot"),
              file,
              fileName: file.name,
              fileSize: file.size,
              mimeType: file.type || "image/webp",
              previewUrl,
              width: result.width,
              height: result.height,
              progress: 0,
              status: "READY",
            });
          }
        }

        if (validItems.length === 0) return;

        setScreenshots((prev) => [...prev, ...validItems]);

        if (latestAssetIdRef.current) {
          void uploadParallelScreenshots(latestAssetIdRef.current, validItems);
        }
      })();
    },
    [createTrackedObjectUrl, uploadParallelScreenshots, validatePreviewImageFile]
  );

  const removeCustomScreenshot = useCallback(
    (id: string) => {
      setScreenshots((prev) => {
        const target = prev.find((item) => item.id === id);
        if (target) {
          revokeTrackedObjectUrl(target.previewUrl);
        }
        return prev.filter((item) => item.id !== id);
      });
    },
    [revokeTrackedObjectUrl]
  );

  const retryUpload = useCallback(() => {
    if (!mainFile) {
      toast.info("Select an Asset File", {
        description: "Please drop or browse a digital asset package to start uploading.",
      });
      return;
    }

    uploadMainAssetMutation.mutate({
      file: mainFile,
      category: detectedCategory,
      pendingThumb: thumbnail?.status === "ERROR" ? thumbnail : null,
      pendingShots: screenshots.filter((s) => s.status === "ERROR"),
    });
  }, [detectedCategory, mainFile, screenshots, thumbnail, uploadMainAssetMutation]);

  const resetUpload = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    latestAssetIdRef.current = null;

    revokeTrackedObjectUrl(mainPreviewUrl);
    revokeTrackedObjectUrl(thumbnail?.previewUrl);
    revokeTrackedObjectUrl(rawCoverSourceRef.current?.sourceUrl);
    rawCoverSourceRef.current = null;
    screenshots.forEach((s) => revokeTrackedObjectUrl(s.previewUrl));

    setAssetId(null);
    setMainFile(null);
    setMainPreviewUrl(null);
    setDetectedTitle("");
    setDetectedCategory("OTHER");
    setDetectedFormatLabel("");
    setDetectedResolution("");
    setThumbnail(null);
    setScreenshots([]);
    setPendingCoverCrop(null);
    setProgress(0);
    setErrorMessage(null);
    setStatus("IDLE");
    setStatusAnnouncement("Upload cleared. Ready for a new digital asset.");
  }, [mainPreviewUrl, revokeTrackedObjectUrl, screenshots, thumbnail]);

  const publishAsset = useCallback(
    async (values: QuickPublishFormValues): Promise<DigitalAsset> => {
      return publishMutation.mutateAsync(values);
    },
    [publishMutation]
  );

  const isUploadingThumbnail = thumbnail?.status === "UPLOADING";
  const isUploadingScreenshots = screenshots.some((s) => s.status === "UPLOADING");

  return {
    assetId,
    mainFile,
    mainPreviewUrl,
    detectedTitle,
    detectedCategory,
    detectedFormatLabel,
    detectedResolution,
    status,
    progress,
    errorMessage,
    statusAnnouncement,
    thumbnail,
    screenshots,
    pendingCoverCrop,
    isUploadingThumbnail,
    isUploadingScreenshots,
    handleFilesDrop,
    setCustomThumbnail,
    openCoverCropper,
    closeCoverCropper,
    applyCoverCrop,
    addCustomScreenshots,
    removeCustomScreenshot,
    retryUpload,
    resetUpload,
    publishAsset,
  };
}

export default useFastAssetUpload;
