import { getClassColor } from "./classColors";

/**
 * Render the original image and currently visible bounding boxes onto an offscreen
 * full-resolution canvas, then trigger a PNG download in the browser.
 */
export function downloadAnnotatedPng({
  previewUrl,
  fileName,
  detections,
  imageDimensions,
}) {
  if (!previewUrl) {
    return;
  }

  const img = new Image();
  img.onload = () => {
    const width = imageDimensions?.width || img.naturalWidth;
    const height = imageDimensions?.height || img.naturalHeight;
    if (!width || !height) {
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }

    ctx.drawImage(img, 0, 0, width, height);

    const fontSize = Math.max(13, Math.round(width * 0.018));
    const lineWidth = Math.max(2, Math.round(width * 0.003));
    ctx.font = `600 ${fontSize}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.textBaseline = "top";

    detections.forEach((det) => {
      const [x1, y1, x2, y2] = det.box;
      const color = getClassColor(det.label);

      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);

      const labelText = `${det.label} ${Math.round(det.score * 100)}%`;
      const textWidth = ctx.measureText(labelText).width;
      const padX = 6;
      const padY = 4;
      const pillHeight = fontSize + padY * 2;
      const pillWidth = textWidth + padX * 2;

      const pillY = y1 >= pillHeight ? y1 - pillHeight : y1;
      const pillX = Math.max(0, Math.min(x1, width - pillWidth));

      ctx.fillStyle = color;
      ctx.fillRect(pillX, pillY, pillWidth, pillHeight);

      ctx.fillStyle = "#07090F";
      ctx.fillText(labelText, pillX + padX, pillY + padY);
    });

    const baseName = (fileName || "image").replace(/\.[^.]+$/, "");
    const link = document.createElement("a");
    link.download = `${baseName}-detected.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  img.src = previewUrl;
}
