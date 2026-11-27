// src/features/seller-dashboard/components/CoverCropModal.tsx
import React, { useState, useEffect, useRef, useCallback, useId } from "react";
import { Icons } from "../../../lib/icons/index.ts";

export const COVER_MIN_WIDTH = 640;
export const COVER_MIN_HEIGHT = 400;
export const COVER_EXPORT_MAX_WIDTH = 1280;
export const COVER_EXPORT_MAX_HEIGHT = 800;
export const COVER_TARGET_ASPECT_RATIO = COVER_MIN_WIDTH / COVER_MIN_HEIGHT; // 16:10 (1.6)

export interface CoverCropModalProps {
  isOpen: boolean;
  imageSrc: string | null;
  fileName?: string;
  originalDimensions?: { width: number; height: number } | null;
  onClose: () => void;
  onCropComplete: (croppedFile: File) => void;
}

interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

function computeBaseCropSize(
  imgWidth: number,
  imgHeight: number
): {
  baseWidth: number;
  baseHeight: number;
} {
  const imgAspect = imgWidth / imgHeight;
  if (imgAspect >= COVER_TARGET_ASPECT_RATIO) {
    return {
      baseWidth: imgHeight * COVER_TARGET_ASPECT_RATIO,
      baseHeight: imgHeight,
    };
  }
  return {
    baseWidth: imgWidth,
    baseHeight: imgWidth / COVER_TARGET_ASPECT_RATIO,
  };
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(Math.max(val, min), max);
}

export const CoverCropModal: React.FC<CoverCropModalProps> = ({
  isOpen,
  imageSrc,
  fileName = "cover-thumbnail.webp",
  originalDimensions,
  onClose,
  onCropComplete,
}) => {
  const headingId = useId();
  const descriptionId = useId();
  const zoomInputId = useId();

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);

  const [zoom, setZoom] = useState<number>(1);
  const [centerRatio, setCenterRatio] = useState<{ x: number; y: number }>({
    x: 0.5,
    y: 0.5,
  });
  const [isDragging, setIsDragging] = useState(false);
  const [imageReady, setImageReady] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const dragStartRef = useRef<{
    clientX: number;
    clientY: number;
    startCenterX: number;
    startCenterY: number;
  } | null>(null);

  // Sync open/close state with native <dialog>.showModal()
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        if (typeof dialog.showModal === "function") {
          dialog.showModal();
        } else {
          dialog.setAttribute("open", "");
        }
      }
    } else if (dialog.open) {
      if (typeof dialog.close === "function") {
        dialog.close();
      } else {
        dialog.removeAttribute("open");
      }
    }
  }, [isOpen]);

  // Reset dialog.returnValue and propagate Esc / backdrop dismissal
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleNativeClose = () => {
      dialog.returnValue = "";
      if (isOpen) {
        onClose();
      }
    };

    dialog.addEventListener("close", handleNativeClose);
    return () => {
      dialog.removeEventListener("close", handleNativeClose);
    };
  }, [isOpen, onClose]);

  // Fallback light-dismiss for browsers without native HTMLDialogElement.prototype.closedBy
  useEffect(() => {
    const dialog = dialogRef.current;
    if (
      !isOpen ||
      !dialog ||
      typeof HTMLDialogElement === "undefined" ||
      "closedBy" in HTMLDialogElement.prototype
    ) {
      return;
    }

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, [isOpen]);

  const getCropRect = useCallback(
    (
      img: HTMLImageElement,
      currentZoom: number,
      center: { x: number; y: number }
    ): CropRect => {
      const { baseWidth, baseHeight } = computeBaseCropSize(
        img.naturalWidth,
        img.naturalHeight
      );
      const cropWidth = baseWidth / currentZoom;
      const cropHeight = baseHeight / currentZoom;

      const desiredX = center.x * img.naturalWidth - cropWidth / 2;
      const desiredY = center.y * img.naturalHeight - cropHeight / 2;

      const x = clamp(desiredX, 0, Math.max(0, img.naturalWidth - cropWidth));
      const y = clamp(desiredY, 0, Math.max(0, img.naturalHeight - cropHeight));

      return { x, y, width: cropWidth, height: cropHeight };
    },
    []
  );

  // Decode source image when modal opens
  useEffect(() => {
    if (!isOpen || !imageSrc) {
      return;
    }

    let isCancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (isCancelled) return;
      loadedImageRef.current = img;
      setZoom(1);
      setCenterRatio({ x: 0.5, y: 0.5 });
      setImageReady(true);
    };
    img.src = imageSrc;

    return () => {
      isCancelled = true;
      loadedImageRef.current = null;
      setImageReady(false);
    };
  }, [isOpen, imageSrc]);

  // Render cropped 16:10 region onto preview canvas
  useEffect(() => {
    if (!isOpen || !imageReady) return;
    const canvas = previewCanvasRef.current;
    const img = loadedImageRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const crop = getCropRect(img, zoom, centerRatio);

    ctx.clearRect(0, 0, COVER_EXPORT_MAX_WIDTH, COVER_EXPORT_MAX_HEIGHT);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      img,
      crop.x,
      crop.y,
      crop.width,
      crop.height,
      0,
      0,
      COVER_EXPORT_MAX_WIDTH,
      COVER_EXPORT_MAX_HEIGHT
    );
  }, [isOpen, imageReady, zoom, centerRatio, getCropRect]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!loadedImageRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startCenterX: centerRatio.x,
      startCenterY: centerRatio.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDragging || !dragStartRef.current || !loadedImageRef.current) return;
    const canvas = previewCanvasRef.current;
    if (!canvas) return;

    const img = loadedImageRef.current;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const { baseWidth, baseHeight } = computeBaseCropSize(
      img.naturalWidth,
      img.naturalHeight
    );
    const cropWidth = baseWidth / zoom;
    const cropHeight = baseHeight / zoom;

    const deltaClientX = e.clientX - dragStartRef.current.clientX;
    const deltaClientY = e.clientY - dragStartRef.current.clientY;

    const deltaImgX = -(deltaClientX / rect.width) * cropWidth;
    const deltaImgY = -(deltaClientY / rect.height) * cropHeight;

    const minCenterX = cropWidth / 2 / img.naturalWidth;
    const maxCenterX = 1 - minCenterX;
    const minCenterY = cropHeight / 2 / img.naturalHeight;
    const maxCenterY = 1 - minCenterY;

    setCenterRatio({
      x: clamp(
        dragStartRef.current.startCenterX + deltaImgX / img.naturalWidth,
        minCenterX,
        maxCenterX
      ),
      y: clamp(
        dragStartRef.current.startCenterY + deltaImgY / img.naturalHeight,
        minCenterY,
        maxCenterY
      ),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleResetCrop = () => {
    setZoom(1);
    setCenterRatio({ x: 0.5, y: 0.5 });
  };

  const handleApplyCrop = () => {
    const img = loadedImageRef.current;
    if (!img || isExporting) return;

    setIsExporting(true);
    const crop = getCropRect(img, zoom, centerRatio);

    const exportWidth = Math.round(
      clamp(crop.width, COVER_MIN_WIDTH, COVER_EXPORT_MAX_WIDTH)
    );
    const exportHeight = Math.round(exportWidth / COVER_TARGET_ASPECT_RATIO);

    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = exportWidth;
    exportCanvas.height = exportHeight;

    const exportCtx = exportCanvas.getContext("2d");
    if (!exportCtx) {
      setIsExporting(false);
      return;
    }

    exportCtx.imageSmoothingEnabled = true;
    exportCtx.imageSmoothingQuality = "high";
    exportCtx.drawImage(
      img,
      crop.x,
      crop.y,
      crop.width,
      crop.height,
      0,
      0,
      exportWidth,
      exportHeight
    );

    const baseName = fileName.replace(/\.[^.]+$/, "") || "cover-thumbnail";

    exportCanvas.toBlob(
      (webpBlob) => {
        if (webpBlob) {
          const croppedFile = new File([webpBlob], `${baseName}.webp`, {
            type: "image/webp",
          });
          setIsExporting(false);
          onCropComplete(croppedFile);
          return;
        }

        exportCanvas.toBlob(
          (jpegBlob) => {
            setIsExporting(false);
            if (!jpegBlob) return;
            const fallbackFile = new File([jpegBlob], `${baseName}.jpg`, {
              type: "image/jpeg",
            });
            onCropComplete(fallbackFile);
          },
          "image/jpeg",
          0.92
        );
      },
      "image/webp",
      0.9
    );
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={headingId}
      aria-describedby={descriptionId}
      closedby="any"
      className="smart-modal rounded-2xl border border-outline-variant/40 bg-surface-container-low shadow-2xl overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 p-4 sm:p-6 pb-3 sm:pb-4 border-b border-outline-variant/25">
        <div className="min-w-0">
          <h1 id={headingId} className="text-headline-sm text-on-surface">
            Crop Cover Thumbnail (16:10 Ratio)
          </h1>
          <p
            id={descriptionId}
            className="text-body-sm text-on-surface-variant mt-1"
          >
            {originalDimensions
              ? `Uploaded image is ${originalDimensions.width} × ${originalDimensions.height} px. Drag to frame your cover for catalog cards (min 640 × 400 px).`
              : "Drag to reposition and zoom to fit the 16:10 catalog cover frame."}
          </p>
        </div>

        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close cover cropper"
          className="text-on-surface-variant hover:text-on-surface rounded-lg p-1.5 hover:bg-surface-container-high transition-colors duration-150 cursor-pointer shrink-0"
        >
          <Icons.Close size={18} aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="p-4 sm:p-6 overflow-y-auto max-h-[75dvh] overscroll-contain space-y-4">
        <div className="relative rounded-xl overflow-hidden border border-outline-variant/60 bg-surface-container-lowest select-none">
          <canvas
            ref={previewCanvasRef}
            width={COVER_EXPORT_MAX_WIDTH}
            height={COVER_EXPORT_MAX_HEIGHT}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`w-full aspect-16/10 block touch-none ${
              isDragging ? "cursor-grabbing" : "cursor-grab"
            }`}
          />

          {/* Rule-of-Thirds Grid */}
          <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
            <div className="border-r border-b border-white/25" />
            <div className="border-r border-b border-white/25" />
            <div className="border-b border-white/25" />
            <div className="border-r border-b border-white/25" />
            <div className="border-r border-b border-white/25" />
            <div className="border-b border-white/25" />
            <div className="border-r border-white/25" />
            <div className="border-r border-white/25" />
            <div />
          </div>

          <div className="pointer-events-none absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-md bg-black/70 text-white text-badge-caption">
            Drag to Reposition • 16:10 Cover Frame
          </div>
        </div>

        {/* Zoom & Reset Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-surface-container-lowest border border-outline-variant/40">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <label
              htmlFor={zoomInputId}
              className="text-body-sm font-semibold text-on-surface shrink-0"
            >
              Zoom ({zoom.toFixed(2)}×)
            </label>
            <input
              id={zoomInputId}
              name="coverZoom"
              type="range"
              min={1}
              max={3}
              step={0.05}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="w-full accent-primary-container cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={handleResetCrop}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container-high text-on-surface text-body-sm font-medium hover:bg-surface-container-highest transition-colors duration-150 cursor-pointer shrink-0"
          >
            <Icons.RotateCcw size={14} aria-hidden="true" />
            <span>Reset Frame</span>
          </button>
        </div>
      </div>

      {/* Mobile-First Stacked Footer */}
      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3 p-4 sm:px-6 border-t border-outline-variant/25 bg-surface-container-lowest/40">
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="px-4 py-2.5 rounded-xl border border-outline-variant/60 bg-surface-container-high text-on-surface text-label-lg hover:bg-surface-container-highest transition-colors duration-150 cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleApplyCrop}
          disabled={!imageReady || isExporting}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-primary-container text-on-primary text-label-lg hover:opacity-95 disabled:opacity-50 transition-colors duration-150 cursor-pointer"
        >
          <Icons.Check size={16} aria-hidden="true" />
          <span>{isExporting ? "Cropping..." : "Use Cropped Cover"}</span>
        </button>
      </div>
    </dialog>
  );
};

export default CoverCropModal;
