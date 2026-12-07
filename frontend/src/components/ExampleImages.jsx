import { memo } from "react";
import { EXAMPLE_IMAGES } from "../data/examples";

// Row of three built-in CC0 sample images that load as File objects in one click.
function ExampleImages({
  activeExampleId,
  loadingExampleId,
  onSelectExample,
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs uppercase tracking-wider text-lab-muted">
          Example Images (CC0)
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {EXAMPLE_IMAGES.map((example) => {
          const isActive = activeExampleId === example.id;
          const isLoading = loadingExampleId === example.id;

          return (
            <button
              key={example.id}
              type="button"
              onClick={() => onSelectExample(example)}
              disabled={Boolean(loadingExampleId)}
              aria-label={`Load ${example.label} example image`}
              aria-pressed={isActive}
              className={`group flex flex-col overflow-hidden rounded-control border text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lab-cyan disabled:opacity-60 ${
                isActive
                  ? "border-lab-cyan bg-lab-cyan-dim/40"
                  : "border-lab-border bg-lab-bg/60 hover:border-lab-cyan/50"
              }`}
            >
              <div className="relative h-16 w-full overflow-hidden bg-lab-surface-solid sm:h-20">
                <img
                  src={example.src}
                  alt={example.alt}
                  className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                />
              </div>
              <span className="truncate px-2 py-1.5 font-mono text-[11px] text-lab-text">
                {isLoading ? "Loading..." : example.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default memo(ExampleImages);
