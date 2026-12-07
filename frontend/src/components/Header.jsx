import { memo } from "react";

// Compact workbench header displaying the Vision Lab identity, model tag, and theme toggle.
function Header({ theme, onToggleTheme }) {
  const isLight = theme === "light";

  return (
    <header className="border-b border-lab-border bg-lab-surface-solid/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-workbench flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-3">
          {/* Dual-tone lab reticle mark */}
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-control border border-lab-cyan/40 bg-lab-cyan-dim shadow-cyan-glow"
          >
            <span className="h-2.5 w-2.5 rounded-full bg-lab-cyan" />
          </span>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-lab-text">
              Vision Lab
            </h1>
            <p className="font-mono text-xs text-lab-muted">
              CPU Object Detection Workbench
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Monospace model & runtime indicator */}
          <div className="hidden items-center gap-2 rounded-badge border border-lab-border bg-lab-bg/70 px-2.5 py-1 font-mono text-xs text-lab-muted sm:flex">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-lab-violet"
            />
            <span>fasterrcnn_mobilenet_v3 · CPU</span>
          </div>

          {/* Ephemeral light/dark theme toggle (resets on page reload) */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              isLight ? "Switch to dark theme" : "Switch to light theme"
            }
            aria-pressed={isLight}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-control border border-lab-border bg-lab-bg/70 px-2.5 py-1 font-mono text-xs text-lab-text transition hover:border-lab-cyan/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lab-cyan"
          >
            <span aria-hidden="true">{isLight ? "☾" : "☀"}</span>
            <span>{isLight ? "Dark" : "Light"}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export default memo(Header);
