import { memo } from "react";

// Minimal footer summarizing the local-first stack and session privacy.
function Footer() {
  return (
    <footer className="border-t border-lab-border bg-lab-surface-solid/50">
      <div className="mx-auto flex max-w-workbench flex-col gap-1 px-4 py-3 font-mono text-xs text-lab-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <span>FastAPI · torchvision · React + Tailwind</span>
        <span>Session-only inference · Images are not stored</span>
      </div>
    </footer>
  );
}

export default memo(Footer);
