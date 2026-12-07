// High-contrast Vision Lab palette so each detected class gets its own color.
const CLASS_PALETTE = [
  "#22D3EE", // Electric Cyan
  "#A78BFA", // Violet
  "#34D399", // Emerald
  "#FBBF24", // Amber
  "#FB7185", // Rose
  "#38BDF8", // Sky
  "#A3E635", // Lime
  "#E879F9", // Fuchsia
  "#FB923C", // Orange
  "#2DD4BF", // Teal
];

/**
 * Return a consistent hex color for a given COCO class label.
 */
export function getClassColor(label) {
  let hash = 0;
  for (let i = 0; i < label.length; i += 1) {
    hash = (hash * 31 + label.charCodeAt(i)) >>> 0;
  }
  return CLASS_PALETTE[hash % CLASS_PALETTE.length];
}

/**
 * Convert a 6-digit hex color to rgba(...) for subtle box hover highlights.
 */
export function hexToRgba(hex, alpha) {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
