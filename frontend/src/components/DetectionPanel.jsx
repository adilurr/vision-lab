import { memo, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { getClassColor } from "../utils/classColors";

// Right-hand results & controls panel: Detect CTA, slider, summary metrics, export actions, and confidence bars.
function DetectionPanel({
  hasFile,
  isLoading,
  showWakeupMessage,
  confidenceThreshold,
  onChangeThreshold,
  detections,
  hasRunDetection,
  inferenceTimeMs,
  hoveredIndex,
  onHoverIndex,
  onDetect,
  onDownloadPng,
  onCopyJson,
  onClear,
}) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const uniqueClassCount = useMemo(
    () => new Set(detections.map((item) => item.label)).size,
    [detections]
  );

  async function handleCopyClick() {
    const ok = await onCopyJson();
    if (ok) {
      setCopied(true);
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <section
      aria-label="Detection controls and results"
      className="glass-panel flex min-w-0 flex-col gap-5 rounded-panel p-panel shadow-glass"
    >
      {/* Primary Detect button & slow-server notice */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={onDetect}
          disabled={!hasFile || isLoading}
          aria-label="Run object detection on selected image"
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-control bg-lab-cyan px-4 py-2.5 font-sans text-sm font-semibold text-white shadow-cyan-glow transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lab-cyan focus-visible:ring-offset-2 focus-visible:ring-offset-lab-bg disabled:cursor-not-allowed disabled:bg-lab-cyan/30 disabled:text-lab-muted disabled:shadow-none dark:text-lab-bg"
          style={{ color: "var(--lab-bg)" }}
        >
          {isLoading ? "Scanning Image..." : "Detect Objects"}
        </button>

        {isLoading && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-control border border-lab-cyan/35 bg-lab-cyan-dim/40 px-3.5 py-2.5 font-mono text-xs text-lab-text"
          >
            <p>Running CPU inference...</p>
            {showWakeupMessage && (
              <p className="mt-1 text-lab-cyan">
                The server may be waking up, this can take up to a minute
              </p>
            )}
          </div>
        )}
      </div>

      {/* Live confidence threshold slider */}
      <div className="space-y-2 rounded-control border border-lab-border bg-lab-bg/50 p-3">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="confidence-slider"
            className="font-mono text-xs uppercase tracking-wider text-lab-muted"
          >
            Confidence Threshold
          </label>
          <span className="font-mono text-sm font-semibold tabular-nums text-lab-cyan">
            {Math.round(confidenceThreshold * 100)}%
          </span>
        </div>

        <input
          id="confidence-slider"
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={confidenceThreshold}
          onChange={(event) => onChangeThreshold(Number(event.target.value))}
          aria-label="Filter detections by minimum confidence score"
          className="h-2 w-full cursor-pointer accent-lab-cyan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lab-cyan"
        />
      </div>

      {/* Summary metrics: stack inference full-width on 360px phones, 3-up on wider screens */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <div className="rounded-control border border-lab-border bg-lab-bg/55 px-2.5 py-2">
          <p className="font-mono text-[10px] uppercase tracking-wider text-lab-muted">
            Objects
          </p>
          <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-lab-text">
            {hasRunDetection ? detections.length : "—"}
          </p>
        </div>

        <div className="rounded-control border border-lab-border bg-lab-bg/55 px-2.5 py-2">
          <p className="font-mono text-[10px] uppercase tracking-wider text-lab-muted">
            Classes
          </p>
          <p className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-lab-text">
            {hasRunDetection ? uniqueClassCount : "—"}
          </p>
        </div>

        <div className="col-span-2 rounded-control border border-lab-border bg-lab-bg/55 px-2.5 py-2 sm:col-span-1">
          <p className="font-mono text-[10px] uppercase tracking-wider text-lab-muted">
            Inference
          </p>
          <p className="mt-0.5 truncate font-mono text-sm font-semibold tabular-nums text-lab-cyan sm:text-base">
            {inferenceTimeMs !== null ? `${inferenceTimeMs} ms` : "—"}
          </p>
        </div>
      </div>

      {/* Export & reset action buttons: wrap cleanly on 360px phones */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <button
          type="button"
          onClick={onDownloadPng}
          disabled={!hasRunDetection || !hasFile || isLoading}
          aria-label="Download annotated image as PNG"
          className="min-h-[40px] rounded-control border border-lab-border bg-lab-bg/60 px-2.5 py-1.5 font-mono text-xs text-lab-text transition hover:border-lab-cyan/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lab-cyan disabled:cursor-not-allowed disabled:opacity-45"
        >
          Download PNG
        </button>

        <button
          type="button"
          onClick={handleCopyClick}
          disabled={!hasRunDetection || isLoading}
          aria-label="Copy detection results as JSON"
          className="min-h-[40px] rounded-control border border-lab-border bg-lab-bg/60 px-2.5 py-1.5 font-mono text-xs text-lab-text transition hover:border-lab-cyan/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lab-cyan disabled:cursor-not-allowed disabled:opacity-45"
        >
          {copied ? "Copied!" : "Copy JSON"}
        </button>

        <button
          type="button"
          onClick={onClear}
          disabled={!hasFile || isLoading}
          aria-label="Clear image and results"
          className="col-span-2 min-h-[40px] rounded-control border border-lab-border bg-lab-bg/60 px-2.5 py-1.5 font-mono text-xs text-lab-muted transition hover:border-lab-danger/60 hover:text-lab-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lab-cyan disabled:cursor-not-allowed disabled:opacity-45 sm:col-span-1"
        >
          Clear
        </button>
      </div>

      {/* Detections list with thin confidence bars and keyboard focus sync */}
      <div className="space-y-2.5">
        <h2 className="font-mono text-xs uppercase tracking-wider text-lab-muted">
          Detections
        </h2>

        {isLoading && (
          <p className="rounded-control border border-lab-cyan/30 bg-lab-bg/40 p-4 text-center font-mono text-xs text-lab-muted">
            Analyzing image...
          </p>
        )}

        {!hasRunDetection && !isLoading && (
          <p className="rounded-control border border-dashed border-lab-border bg-lab-bg/40 p-4 text-center font-mono text-xs text-lab-muted">
            Upload or choose an example image, then click Detect Objects.
          </p>
        )}

        {hasRunDetection && !isLoading && detections.length === 0 && (
          <p className="rounded-control border border-lab-border bg-lab-bg/40 p-4 text-center font-mono text-xs text-lab-muted">
            No detections at or above {Math.round(confidenceThreshold * 100)}%.
          </p>
        )}

        {!isLoading && detections.length > 0 && (
          <ul
            className="max-h-[320px] space-y-2 overflow-y-auto pr-1"
            aria-label="Detected objects list"
          >
            {detections.map((det, index) => {
              const color = getClassColor(det.label);
              const isHovered = hoveredIndex === index;
              const scorePercent = Math.round(det.score * 100);

              return (
                <motion.li
                  key={`${det.label}-${det.box.join(",")}-${index}`}
                  tabIndex={0}
                  aria-label={`${det.label}, confidence ${(det.score * 100).toFixed(1)} percent`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: index * 0.05 }}
                  onMouseEnter={() => onHoverIndex(index)}
                  onMouseLeave={() => onHoverIndex(null)}
                  onFocus={() => onHoverIndex(index)}
                  onBlur={() => onHoverIndex(null)}
                  style={{
                    borderColor: isHovered ? color : undefined,
                  }}
                  className={`cursor-pointer space-y-1.5 rounded-control border px-3 py-2.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lab-cyan ${
                    isHovered
                      ? "bg-lab-surface-solid shadow-cyan-glow"
                      : "border-lab-border bg-lab-bg/55 hover:border-lab-cyan/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm font-medium capitalize text-lab-text">
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: color }}
                      />
                      {det.label}
                    </span>

                    <span className="font-mono text-xs font-semibold tabular-nums text-lab-text">
                      {(det.score * 100).toFixed(1)}%
                    </span>
                  </div>

                  {/* Thin confidence bar */}
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-lab-border/60">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${scorePercent}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>
                </motion.li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

export default memo(DetectionPanel);
