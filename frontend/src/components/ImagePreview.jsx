import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { getClassColor, hexToRgba } from "../utils/classColors";
import { formatFileSize } from "../utils/fileValidation";

// Displays the image preview, scanning-line loader, and interactive bounding-box canvas.
export default function ImagePreview({
  previewUrl,
  file,
  detections,
  imageDimensions,
  detectionRunId,
  isLoading,
  hoveredIndex,
  onHoverIndex,
  onClear,
}) {
  const imageRef = useRef(null);
  const canvasRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  // Track how many boxes are currently visible during the staggered reveal animation.
  const [revealedCount, setRevealedCount] = useState(0);
  const lastAnimatedRunIdRef = useRef(0);

  // Reveal boxes with a short stagger only on a new detection run; slider changes apply instantly.
  useEffect(() => {
    if (detectionRunId === 0 || detections.length === 0) {
      setRevealedCount(0);
      lastAnimatedRunIdRef.current = detectionRunId;
      return undefined;
    }

    if (shouldReduceMotion || lastAnimatedRunIdRef.current === detectionRunId) {
      setRevealedCount(detections.length);
      lastAnimatedRunIdRef.current = detectionRunId;
      return undefined;
    }

    lastAnimatedRunIdRef.current = detectionRunId;
    setRevealedCount(0);
    const timers = detections.map((_, index) =>
      window.setTimeout(() => {
        setRevealedCount((prev) => Math.max(prev, index + 1));
      }, index * 90)
    );

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [detectionRunId, detections, shouldReduceMotion]);

  // Helper returning current display size and coordinate scale factors.
  const getScaleFactors = useCallback(() => {
    const img = imageRef.current;
    if (!img || !img.clientWidth || !img.clientHeight) {
      return null;
    }

    /*
     * Coordinate scaling explanation:
     * 1. FastAPI returns each bounding box [x1, y1, x2, y2] in the original
     *    uploaded image's pixel dimensions (sourceWidth x sourceHeight).
     * 2. Responsive CSS scales the <img> element to fit the panel, so its
     *    rendered CSS dimensions (displayWidth x displayHeight) are usually smaller.
     * 3. Dividing rendered CSS size by original pixel size gives exact multipliers
     *    (scaleX, scaleY) to map every backend box corner onto the canvas overlay.
     */
    const displayWidth = img.clientWidth;
    const displayHeight = img.clientHeight;
    const sourceWidth = imageDimensions?.width || img.naturalWidth;
    const sourceHeight = imageDimensions?.height || img.naturalHeight;

    if (!sourceWidth || !sourceHeight) {
      return null;
    }

    return {
      displayWidth,
      displayHeight,
      scaleX: displayWidth / sourceWidth,
      scaleY: displayHeight / sourceHeight,
    };
  }, [imageDimensions]);

  // Draw bounding boxes and labels onto the canvas overlay.
  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const metrics = getScaleFactors();
    if (!metrics) {
      return;
    }

    const { displayWidth, displayHeight, scaleX, scaleY } = metrics;

    // Multiply backing resolution by devicePixelRatio so lines and text stay crisp on Retina/mobile.
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(displayWidth * dpr);
    canvas.height = Math.round(displayHeight * dpr);

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, displayWidth, displayHeight);

    const boxesToDraw = detections.slice(0, revealedCount);
    if (boxesToDraw.length === 0) {
      return;
    }

    ctx.font = '600 12px "JetBrains Mono", ui-monospace, monospace';
    ctx.textBaseline = "top";

    boxesToDraw.forEach((det, index) => {
      const [x1, y1, x2, y2] = det.box;
      const sx = x1 * scaleX;
      const sy = y1 * scaleY;
      const sw = (x2 - x1) * scaleX;
      const sh = (y2 - y1) * scaleY;

      const color = getClassColor(det.label);
      const isHovered = hoveredIndex === index;
      const isDimmed = hoveredIndex !== null && !isHovered;

      ctx.save();
      ctx.globalAlpha = isDimmed ? 0.38 : 1;

      if (isHovered) {
        ctx.fillStyle = hexToRgba(color, 0.16);
        ctx.fillRect(sx, sy, sw, sh);
        ctx.shadowColor = color;
        ctx.shadowBlur = 12;
      }

      ctx.strokeStyle = color;
      ctx.lineWidth = isHovered ? 3.5 : 2;
      ctx.strokeRect(sx, sy, sw, sh);
      ctx.shadowBlur = 0;

      // Draw class name + percentage confidence pill above (or inside top of) the box.
      const labelText = `${det.label} ${Math.round(det.score * 100)}%`;
      const textWidth = ctx.measureText(labelText).width;
      const padX = 6;
      const pillHeight = 20;
      const pillWidth = textWidth + padX * 2;

      const pillY = sy >= pillHeight ? sy - pillHeight : sy;
      const pillX = Math.max(0, Math.min(sx, displayWidth - pillWidth));

      ctx.fillStyle = color;
      ctx.fillRect(pillX, pillY, pillWidth, pillHeight);

      ctx.fillStyle = "#07090F";
      ctx.fillText(labelText, pillX + padX, pillY + 3);
      ctx.restore();
    });
  }, [detections, revealedCount, hoveredIndex, getScaleFactors]);

  // Redraw canvas whenever detections, stagger count, hover state, or image size changes.
  useEffect(() => {
    drawCanvas();

    const img = imageRef.current;
    if (!img || typeof ResizeObserver === "undefined") {
      return undefined;
    }

    const observer = new ResizeObserver(() => {
      drawCanvas();
    });
    observer.observe(img);
    return () => observer.disconnect();
  }, [drawCanvas, previewUrl]);

  // Detect which bounding box the pointer is hovering over on the canvas.
  function handleCanvasMouseMove(event) {
    const canvas = canvasRef.current;
    const metrics = getScaleFactors();
    if (!canvas || !metrics || revealedCount === 0) {
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const pointerX = event.clientX - rect.left;
    const pointerY = event.clientY - rect.top;
    const { scaleX, scaleY } = metrics;

    // Pick the smallest matching box so nested boxes (e.g., person inside room) stay selectable.
    let bestIndex = null;
    let smallestArea = Infinity;

    detections.slice(0, revealedCount).forEach((det, index) => {
      const [x1, y1, x2, y2] = det.box;
      const sx1 = x1 * scaleX;
      const sy1 = y1 * scaleY;
      const sx2 = x2 * scaleX;
      const sy2 = y2 * scaleY;

      if (
        pointerX >= sx1 &&
        pointerX <= sx2 &&
        pointerY >= sy1 &&
        pointerY <= sy2
      ) {
        const area = (sx2 - sx1) * (sy2 - sy1);
        if (area < smallestArea) {
          smallestArea = area;
          bestIndex = index;
        }
      }
    });

    if (bestIndex !== hoveredIndex) {
      onHoverIndex(bestIndex);
    }
  }

  if (!previewUrl || !file) {
    return (
      <div className="flex min-h-[220px] items-center justify-center rounded-control border border-dashed border-lab-border bg-lab-bg/40 p-6 text-center font-mono text-xs text-lab-muted">
        Select, drop, or paste an image to preview it here.
      </div>
    );
  }

  return (
    <div key={previewUrl} className="preview-fade-in space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-lab-border bg-lab-bg/60 px-3 py-2 font-mono text-xs">
        <div className="flex min-w-0 items-center gap-2">
          <span className="h-2 w-2 shrink-0 rounded-full bg-lab-success" />
          <span className="truncate text-lab-text">{file.name}</span>
          <span className="shrink-0 text-lab-muted">
            ({formatFileSize(file.size)})
          </span>
        </div>

        <button
          type="button"
          onClick={onClear}
          disabled={isLoading}
          aria-label="Clear selected image"
          className="rounded-badge border border-lab-border px-2 py-0.5 text-lab-muted transition hover:border-lab-danger/60 hover:text-lab-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lab-cyan disabled:opacity-50"
        >
          Clear
        </button>
      </div>

      <div className="flex justify-center overflow-hidden rounded-control border border-lab-border bg-lab-bg/85 p-2">
        <div className="relative inline-block max-w-full">
          <img
            ref={imageRef}
            src={previewUrl}
            alt={`Preview of ${file.name}`}
            onLoad={drawCanvas}
            className="block max-h-[460px] w-auto max-w-full rounded-badge object-contain"
          />

          {/* Interactive bounding-box overlay canvas */}
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={
              detections.length > 0
                ? `Bounding box overlay showing ${detections.length} detected objects`
                : "Object detection canvas overlay"
            }
            onMouseMove={handleCanvasMouseMove}
            onMouseLeave={() => onHoverIndex(null)}
            className={`absolute inset-0 h-full w-full ${
              hoveredIndex !== null ? "cursor-pointer" : "cursor-crosshair"
            }`}
          />

          {/* Scanning-line animation sweeping vertically while waiting for inference */}
          {isLoading && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-badge bg-lab-bg/35"
            >
              {shouldReduceMotion ? (
                <div className="absolute inset-0 border-2 border-lab-cyan/70" />
              ) : (
                <motion.div
                  initial={{ top: "0%" }}
                  animate={{ top: ["0%", "96%", "0%"] }}
                  transition={{
                    duration: 1.8,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                  className="absolute inset-x-0 h-0.5 bg-lab-cyan shadow-[0_0_16px_3px_rgba(34,211,238,0.8)]"
                >
                  <div className="h-8 -translate-y-4 bg-gradient-to-b from-transparent via-lab-cyan/20 to-transparent" />
                </motion.div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
