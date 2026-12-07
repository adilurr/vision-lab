import { memo, useRef, useState } from "react";

// Keyboard-accessible drop zone supporting click, drag-and-drop, and clipboard paste hints.
function UploadZone({ onFileSelected, selectedFileName }) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef(null);

  function openFilePicker() {
    inputRef.current?.click();
  }

  function handleKeyDown(event) {
    // Allow keyboard users to trigger the file picker with Enter or Space.
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openFilePicker();
    }
  }

  function handleInputChange(event) {
    const file = event.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    // Reset so picking the same file again still fires onChange.
    event.target.value = "";
  }

  function handleDragOver(event) {
    event.preventDefault();
    if (!isDragging) {
      setIsDragging(true);
    }
  }

  function handleDragLeave(event) {
    // Only reset drag state when leaving the dropzone container itself.
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setIsDragging(false);
    }
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Upload an image by clicking, pressing Enter or Space, dragging and dropping, or pasting from clipboard"
      onClick={openFilePicker}
      onKeyDown={handleKeyDown}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`group relative flex min-h-[156px] cursor-pointer flex-col items-center justify-center rounded-control px-5 py-6 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lab-cyan ${
        isDragging
          ? "bg-lab-cyan-dim/70 shadow-cyan-glow"
          : "bg-lab-bg/55 hover:bg-lab-surface-solid/80"
      }`}
    >
      {/* Animated SVG dashed border around the drop zone */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <rect
          x="1.5"
          y="1.5"
          width="calc(100% - 3px)"
          height="calc(100% - 3px)"
          rx="10"
          ry="10"
          fill="none"
          stroke={isDragging ? "#22D3EE" : "rgba(148, 163, 184, 0.35)"}
          strokeWidth={isDragging ? "2" : "1.5"}
          strokeDasharray="8 6"
          className={
            isDragging ? "dropzone-dash-active" : "dropzone-dash-idle"
          }
        />
      </svg>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleInputChange}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
      />

      <span className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-control border border-lab-border bg-lab-surface-solid text-lab-cyan transition-transform group-hover:scale-105">
        {/* Simple upload reticle icon */}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 16V4m0 0-4 4m4-4 4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"
          />
        </svg>
      </span>

      <p className="text-sm font-medium text-lab-text">
        {isDragging
          ? "Release to load image"
          : selectedFileName
            ? `Loaded: ${selectedFileName}`
            : "Drop an image here, click to browse, or paste (Ctrl+V)"}
      </p>
      <p className="mt-1 font-mono text-xs text-lab-muted">
        JPEG · PNG · WebP — max 5 MB
      </p>
    </div>
  );
}

export default memo(UploadZone);
