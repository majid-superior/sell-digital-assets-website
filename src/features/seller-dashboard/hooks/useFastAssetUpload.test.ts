// src/features/seller-dashboard/hooks/useFastAssetUpload.test.ts
import { describe, it, expect } from "vitest";
import {
  MAX_ASSET_PAYLOAD_BYTES,
  MIN_IMAGE_DELIVERABLE_BYTES,
  MAX_IMAGE_DELIVERABLE_BYTES,
  MAX_PREVIEW_IMAGE_BYTES,
  MIN_MAIN_IMAGE_WIDTH,
  MIN_MAIN_IMAGE_HEIGHT,
  MIN_PREVIEW_WIDTH,
  MIN_PREVIEW_HEIGHT,
  parseCleanAssetTitle,
  detectAssetCategory,
  detectFileFormatBadge,
  sortDroppedFiles,
  isValidCoverAspectRatio,
  isRasterImageDeliverable,
} from "./useFastAssetUpload.ts";

describe("useFastAssetUpload smart file helpers", () => {
  it("exposes expected size and resolution thresholds", () => {
    expect(MAX_ASSET_PAYLOAD_BYTES).toBe(500 * 1024 * 1024);
    expect(MIN_IMAGE_DELIVERABLE_BYTES).toBe(4 * 1024 * 1024);
    expect(MAX_IMAGE_DELIVERABLE_BYTES).toBe(50 * 1024 * 1024);
    expect(MAX_PREVIEW_IMAGE_BYTES).toBe(5 * 1024 * 1024);
    expect(MIN_MAIN_IMAGE_WIDTH).toBe(1280);
    expect(MIN_MAIN_IMAGE_HEIGHT).toBe(720);
    expect(MIN_PREVIEW_WIDTH).toBe(640);
    expect(MIN_PREVIEW_HEIGHT).toBe(400);
  });

  it("parses clean titles from filenames while preserving version suffixes", () => {
    expect(parseCleanAssetTitle("sci-fi-pack-v2.unitypackage")).toBe("Sci Fi Pack v2");
    expect(parseCleanAssetTitle("modern_saas_ui_kit_v1.2.zip")).toBe("Modern Saas UI Kit v1.2");
    expect(parseCleanAssetTitle("lowpoly-stylized-forest.blend")).toBe("Lowpoly Stylized Forest");
  });

  it("auto-detects AssetCategory across all digital upload formats, MIME types, and archive naming", () => {
    expect(detectAssetCategory("sci-fi-pack-v2.unitypackage")).toBe("UNITY");
    expect(detectAssetCategory("character-rig.blend")).toBe("BLENDER");
    expect(detectAssetCategory("mecha-armor.glb")).toBe("BLENDER");
    expect(detectAssetCategory("Jumma Mubark.mp4", "video/mp4")).toBe("VIDEO");
    expect(detectAssetCategory("logo-opener.aep")).toBe("VIDEO");
    expect(detectAssetCategory("cinematic-ambient.wav", "audio/wav")).toBe("AUDIO");
    expect(detectAssetCategory("lofi-beats-pack.zip")).toBe("AUDIO");
    expect(detectAssetCategory("fintech-ui-kit.zip")).toBe("UI_KIT");
    expect(detectAssetCategory("brand-sans.woff2", "font/woff2")).toBe("UI_KIT");
    expect(detectAssetCategory("agency-landing-template.zip")).toBe("THEME");
    expect(detectAssetCategory("nextjs-saas-boilerplate.zip")).toBe("CODE");
    expect(detectAssetCategory("auth-middleware.ts")).toBe("CODE");
    expect(detectAssetCategory("cyberpunk-wallpaper.webp", "image/webp")).toBe("IMAGE");
    expect(detectAssetCategory("creator-handbook.pdf", "application/pdf")).toBe("EBOOK");
    expect(detectAssetCategory("midjourney-v6-prompts.pdf", "application/pdf")).toBe("AI_PROMPT");
    expect(detectAssetCategory("flux-portrait.safetensors")).toBe("AI_PROMPT");
    expect(detectAssetCategory("misc-archive.zip")).toBe("OTHER");

    expect(detectFileFormatBadge("Jumma Mubark.mp4", "video/mp4")).toBe("MP4 Video (.mp4)");
    expect(detectFileFormatBadge("creator-handbook.pdf")).toBe("PDF Document (.pdf)");
  });

  it("distinguishes raster image deliverables from scalable SVG vectors and packages", () => {
    expect(
      isRasterImageDeliverable(
        new File(["png"], "wallpaper-hd.png", { type: "image/png" })
      )
    ).toBe(true);
    expect(
      isRasterImageDeliverable(
        new File(["webp"], "texture-4k.webp", { type: "image/webp" })
      )
    ).toBe(true);
    expect(
      isRasterImageDeliverable(
        new File(["<svg></svg>"], "icon-pack.svg", { type: "image/svg+xml" })
      )
    ).toBe(false);
    expect(
      isRasterImageDeliverable(
        new File(["zip"], "bundle.zip", { type: "application/zip" })
      )
    ).toBe(false);
  });

  it("accepts 16:10 and 16:9 cover aspect ratios and flags mismatched ratios for cropping", () => {
    // Valid 16:10 covers
    expect(isValidCoverAspectRatio(640, 400)).toBe(true);
    expect(isValidCoverAspectRatio(1280, 800)).toBe(true);
    expect(isValidCoverAspectRatio(1920, 1200)).toBe(true);

    // Valid 16:9 covers
    expect(isValidCoverAspectRatio(1280, 720)).toBe(true);
    expect(isValidCoverAspectRatio(1920, 1080)).toBe(true);
    expect(isValidCoverAspectRatio(3840, 2160)).toBe(true);

    // Mismatched ratios -> should open interactive cover cropper
    expect(isValidCoverAspectRatio(1000, 1000)).toBe(false); // 1:1 square
    expect(isValidCoverAspectRatio(1024, 768)).toBe(false); // 4:3
    expect(isValidCoverAspectRatio(900, 1200)).toBe(false); // 3:4 portrait
    expect(isValidCoverAspectRatio(1200, 400)).toBe(false); // 3:1 banner
    expect(isValidCoverAspectRatio(0, 0)).toBe(false);
  });

  it("sorts main payload, explicit cover.* / thumb.*, and remaining screenshots", () => {
    const shot1 = new File(["img1"], "gameplay-01.png", { type: "image/png" });
    const cover = new File(["cover"], "cover-banner.webp", { type: "image/webp" });
    const main = new File(["pkg"], "sci-fi-pack-v2.unitypackage", {
      type: "application/octet-stream",
    });
    const shot2 = new File(["img2"], "gameplay-02.jpg", { type: "image/jpeg" });

    const sorted = sortDroppedFiles([shot1, cover, main, shot2]);
    expect(sorted.mainFile?.name).toBe("sci-fi-pack-v2.unitypackage");
    expect(sorted.thumbnailFile?.name).toBe("cover-banner.webp");
    expect(sorted.screenshotFiles.map((f) => f.name)).toEqual([
      "gameplay-01.png",
      "gameplay-02.jpg",
    ]);
  });

  it("uses first dropped image as cover thumbnail when no cover.* or thumb.* exists", () => {
    const main = new File(["pkg"], "theme-bundle.zip", { type: "application/zip" });
    const firstImg = new File(["img1"], "preview-1.png", { type: "image/png" });
    const secondImg = new File(["img2"], "preview-2.png", { type: "image/png" });

    const sorted = sortDroppedFiles([main, firstImg, secondImg]);
    expect(sorted.mainFile?.name).toBe("theme-bundle.zip");
    expect(sorted.thumbnailFile?.name).toBe("preview-1.png");
    expect(sorted.screenshotFiles.map((f) => f.name)).toEqual(["preview-2.png"]);
  });
});
