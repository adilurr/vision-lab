// Small in-memory session strip showing the last five detections (never persisted to storage).
export default function HistoryStrip({
  history,
  activeHistoryId,
  onSelectHistoryItem,
}) {
  if (history.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Recent detections in this session"
      className="glass-panel rounded-panel p-panel shadow-glass"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h2 className="font-mono text-xs uppercase tracking-wider text-lab-muted">
          Session History (Last {history.length} of 5)
        </h2>
        <span className="font-mono text-[11px] text-lab-muted">
          In-memory only
        </span>
      </div>

      <div className="flex gap-2.5 overflow-x-auto pb-1">
        {history.map((item) => {
          const isActive = item.id === activeHistoryId;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectHistoryItem(item)}
              aria-label={`Restore detection for ${item.fileName} (${item.objectCount} objects)`}
              aria-pressed={isActive}
              className={`flex min-w-[175px] shrink-0 items-center gap-2.5 rounded-control border p-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lab-cyan ${
                isActive
                  ? "border-lab-cyan bg-lab-cyan-dim/40"
                  : "border-lab-border bg-lab-bg/55 hover:border-lab-cyan/50"
              }`}
            >
              <img
                src={item.previewUrl}
                alt=""
                className="h-11 w-11 shrink-0 rounded-badge object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-lab-text">
                  {item.fileName}
                </p>
                <p className="mt-0.5 font-mono text-[11px] tabular-nums text-lab-muted">
                  {item.objectCount} obj · {item.inferenceTimeMs} ms
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
