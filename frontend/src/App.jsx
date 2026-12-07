import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { MotionConfig } from "framer-motion";
import DetectionPanel from "./components/DetectionPanel";
import ExampleImages from "./components/ExampleImages";
import Footer from "./components/Footer";
import Header from "./components/Header";
import ImagePreview from "./components/ImagePreview";
import UploadZone from "./components/UploadZone";
import { validateImageFile } from "./utils/fileValidation";

// Lazy-load the session history strip so initial page load stays lean when history is empty.
const HistoryStrip = lazy(() => import("./components/HistoryStrip"));

// Read backend base URL from Vite env (falling back to local FastAPI port 8000).
const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:8000"
).replace(/\/+$/, "");

const MAX_HISTORY_ITEMS = 5;

export default function App() {
  // Ephemeral theme state (dark by default, remembers nothing across page reloads).
  const [theme, setTheme] = useState("dark");

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [activeExampleId, setActiveExampleId] = useState(null);
  const [loadingExampleId, setLoadingExampleId] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");

  const [detections, setDetections] = useState([]);
  const [imageDimensions, setImageDimensions] = useState(null);
  const [inferenceTimeMs, setInferenceTimeMs] = useState(null);
  const [hasRunDetection, setHasRunDetection] = useState(false);
  const [detectionRunId, setDetectionRunId] = useState(0);

  const [confidenceThreshold, setConfidenceThreshold] = useState(0.5);
  const [isLoading, setIsLoading] = useState(false);
  const [showWakeupMessage, setShowWakeupMessage] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState(null);

  // In-memory session history of the last 5 detections (never written to storage).
  const [history, setHistory] = useState([]);
  const [activeHistoryId, setActiveHistoryId] = useState(null);

  // Track created blob URLs so we only revoke URLs no longer referenced by preview or history.
  const createdUrlsRef = useRef(new Set());

  useEffect(() => {
    const urls = createdUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  // Filter detections live as the user moves the confidence slider.
  const visibleDetections = useMemo(
    () => detections.filter((item) => item.score >= confidenceThreshold),
    [detections, confidenceThreshold]
  );

  // Show cold-start wakeup notice if inference takes longer than 5 seconds.
  useEffect(() => {
    if (!isLoading) {
      setShowWakeupMessage(false);
      return undefined;
    }

    const timerId = window.setTimeout(() => {
      setShowWakeupMessage(true);
    }, 5000);

    return () => window.clearTimeout(timerId);
  }, [isLoading]);

  // Revoke any old previewUrl that isn't kept in session history.
  const releaseUnusedUrl = useCallback((candidateUrl, currentHistory) => {
    if (!candidateUrl) {
      return;
    }
    const stillInHistory = currentHistory.some(
      (item) => item.previewUrl === candidateUrl
    );
    if (!stillInHistory && createdUrlsRef.current.has(candidateUrl)) {
      URL.revokeObjectURL(candidateUrl);
      createdUrlsRef.current.delete(candidateUrl);
    }
  }, []);

  // Validate and store a user-provided image file (browse, drop, paste, or example).
  const handleFileSelected = useCallback(
    (file, exampleId = null) => {
      const result = validateImageFile(file);
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }

      releaseUnusedUrl(previewUrl, history);

      const newUrl = URL.createObjectURL(file);
      createdUrlsRef.current.add(newUrl);

      setErrorMessage("");
      setActiveExampleId(exampleId);
      setActiveHistoryId(null);
      setSelectedFile(file);
      setPreviewUrl(newUrl);

      setDetections([]);
      setImageDimensions(null);
      setInferenceTimeMs(null);
      setHasRunDetection(false);
      setHoveredIndex(null);
    },
    [previewUrl, history, releaseUnusedUrl]
  );

  // Support pasting screenshots or copied images anywhere on the page (Ctrl+V / Cmd+V).
  useEffect(() => {
    function handlePaste(event) {
      const items = event.clipboardData?.items;
      if (!items) {
        return;
      }

      for (const item of items) {
        if (item.kind === "file" && item.type.startsWith("image/")) {
          const blob = item.getAsFile();
          if (blob) {
            const extension = blob.type.split("/")[1] || "png";
            const fileName =
              blob.name && blob.name !== "image.png"
                ? blob.name
                : `clipboard-image.${extension}`;
            const namedFile = new File([blob], fileName, { type: blob.type });
            handleFileSelected(namedFile);
          }
          break;
        }
      }
    }

    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [handleFileSelected]);

  // Stable callbacks prevent memoized child panels from re-rendering unnecessarily.
  const handleSelectExample = useCallback(
    async (example) => {
      setErrorMessage("");
      setLoadingExampleId(example.id);

      try {
        const response = await fetch(example.src);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const blob = await response.blob();
        const exampleFile = new File([blob], example.filename, {
          type: blob.type || "image/jpeg",
        });
        handleFileSelected(exampleFile, example.id);
      } catch {
        setErrorMessage(
          `Could not load example image "${example.label}". Try uploading a file manually.`
        );
      } finally {
        setLoadingExampleId(null);
      }
    },
    [handleFileSelected]
  );

  // Send the selected image to import.meta.env.VITE_API_URL + "/detect".
  const handleDetect = useCallback(async () => {
    if (!selectedFile || isLoading) {
      return;
    }

    setIsLoading(true);
    setErrorMessage("");
    setHoveredIndex(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch(`${API_BASE_URL}/detect`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        let serverDetail = `Server returned status ${response.status}.`;
        try {
          const errorJson = await response.json();
          if (errorJson?.detail) {
            serverDetail = errorJson.detail;
          }
        } catch {
          // Keep the HTTP status fallback if response body is not JSON.
        }
        setErrorMessage(serverDetail);
        return;
      }

      const data = await response.json();
      const nextDetections = Array.isArray(data.detections)
        ? data.detections
        : [];
      const nextDims =
        data.width && data.height
          ? { width: data.width, height: data.height }
          : null;
      const nextInferenceMs =
        typeof data.inference_time_ms === "number"
          ? data.inference_time_ms
          : null;

      setDetections(nextDetections);
      setImageDimensions(nextDims);
      setInferenceTimeMs(nextInferenceMs);
      setHasRunDetection(true);
      setDetectionRunId((prev) => prev + 1);

      // Record this detection in the 5-item in-memory session history strip.
      const entryId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const newEntry = {
        id: entryId,
        file: selectedFile,
        previewUrl,
        fileName: selectedFile.name,
        exampleId: activeExampleId,
        detections: nextDetections,
        imageDimensions: nextDims,
        inferenceTimeMs: nextInferenceMs ?? 0,
        objectCount: nextDetections.filter(
          (item) => item.score >= confidenceThreshold
        ).length,
      };

      setActiveHistoryId(entryId);
      setHistory((prev) => {
        const updated = [newEntry, ...prev];
        const kept = updated.slice(0, MAX_HISTORY_ITEMS);
        const evicted = updated.slice(MAX_HISTORY_ITEMS);
        // Revoke evicted object URLs only if they are no longer in the kept items.
        evicted.forEach((oldItem) => {
          if (
            oldItem.previewUrl !== previewUrl &&
            !kept.some((k) => k.previewUrl === oldItem.previewUrl) &&
            createdUrlsRef.current.has(oldItem.previewUrl)
          ) {
            URL.revokeObjectURL(oldItem.previewUrl);
            createdUrlsRef.current.delete(oldItem.previewUrl);
          }
        });
        return kept;
      });
    } catch {
      setErrorMessage(
        `Network error: unable to reach the server at ${API_BASE_URL}. Make sure the backend is running.`
      );
    } finally {
      setIsLoading(false);
    }
  }, [
    selectedFile,
    isLoading,
    previewUrl,
    activeExampleId,
    confidenceThreshold,
  ]);

  const handleSelectHistoryItem = useCallback((item) => {
    setErrorMessage("");
    setHoveredIndex(null);
    setActiveHistoryId(item.id);
    setActiveExampleId(item.exampleId || null);
    setSelectedFile(item.file);
    setPreviewUrl(item.previewUrl);
    setDetections(item.detections);
    setImageDimensions(item.imageDimensions);
    setInferenceTimeMs(item.inferenceTimeMs);
    setHasRunDetection(true);
    setDetectionRunId((prev) => prev + 1);
  }, []);

  // Lazy-load the PNG export utility only when the user clicks Download PNG.
  const handleDownloadPng = useCallback(async () => {
    const { downloadAnnotatedPng } = await import(
      "./utils/exportAnnotatedImage"
    );
    downloadAnnotatedPng({
      previewUrl,
      fileName: selectedFile?.name,
      detections: visibleDetections,
      imageDimensions,
    });
  }, [previewUrl, selectedFile, visibleDetections, imageDimensions]);

  const handleCopyJson = useCallback(async () => {
    const payload = {
      confidence_threshold: confidenceThreshold,
      width: imageDimensions?.width ?? null,
      height: imageDimensions?.height ?? null,
      inference_time_ms: inferenceTimeMs,
      detections: visibleDetections,
    };

    try {
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      return true;
    } catch {
      setErrorMessage("Could not copy JSON to clipboard in this browser.");
      return false;
    }
  }, [confidenceThreshold, imageDimensions, inferenceTimeMs, visibleDetections]);

  const handleClear = useCallback(() => {
    releaseUnusedUrl(previewUrl, history);
    setSelectedFile(null);
    setPreviewUrl("");
    setActiveExampleId(null);
    setActiveHistoryId(null);
    setErrorMessage("");
    setDetections([]);
    setImageDimensions(null);
    setInferenceTimeMs(null);
    setHasRunDetection(false);
    setHoveredIndex(null);
  }, [previewUrl, history, releaseUnusedUrl]);

  const handleUploadFile = useCallback(
    (file) => handleFileSelected(file, null),
    [handleFileSelected]
  );

  const handleThresholdChange = useCallback((value) => {
    setHoveredIndex(null);
    setConfidenceThreshold(value);
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`lab-shell flex min-h-screen flex-col ${
          theme === "light" ? "theme-light" : ""
        }`}
      >
        <Header theme={theme} onToggleTheme={handleToggleTheme} />

        <main className="mx-auto flex w-full max-w-workbench flex-1 flex-col gap-4 px-4 py-6 sm:px-6">
          <div className="grid gap-4 md:grid-cols-[1.45fr_1fr] md:items-start">
            <section
              aria-label="Image upload and detection viewport"
              className="glass-panel min-w-0 space-y-4 rounded-panel p-panel shadow-glass"
            >
              <UploadZone
                onFileSelected={handleUploadFile}
                selectedFileName={selectedFile?.name || ""}
              />

              <ExampleImages
                activeExampleId={activeExampleId}
                loadingExampleId={loadingExampleId}
                onSelectExample={handleSelectExample}
              />

              {errorMessage && (
                <div
                  role="alert"
                  className="flex items-start justify-between gap-2 rounded-control border border-lab-danger/40 bg-lab-danger/10 px-3.5 py-2.5 text-sm text-lab-danger"
                >
                  <span>{errorMessage}</span>
                  <button
                    type="button"
                    onClick={() => setErrorMessage("")}
                    aria-label="Dismiss error message"
                    className="shrink-0 rounded-badge px-1.5 py-0.5 font-mono text-xs hover:bg-lab-danger/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lab-cyan"
                  >
                    ✕
                  </button>
                </div>
              )}

              <ImagePreview
                previewUrl={previewUrl}
                file={selectedFile}
                detections={visibleDetections}
                imageDimensions={imageDimensions}
                detectionRunId={detectionRunId}
                isLoading={isLoading}
                hoveredIndex={hoveredIndex}
                onHoverIndex={setHoveredIndex}
                onClear={handleClear}
              />
            </section>

            <DetectionPanel
              hasFile={Boolean(selectedFile)}
              isLoading={isLoading}
              showWakeupMessage={showWakeupMessage}
              confidenceThreshold={confidenceThreshold}
              onChangeThreshold={handleThresholdChange}
              detections={visibleDetections}
              hasRunDetection={hasRunDetection}
              inferenceTimeMs={inferenceTimeMs}
              hoveredIndex={hoveredIndex}
              onHoverIndex={setHoveredIndex}
              onDetect={handleDetect}
              onDownloadPng={handleDownloadPng}
              onCopyJson={handleCopyJson}
              onClear={handleClear}
            />
          </div>

          {history.length > 0 && (
            <Suspense fallback={null}>
              <HistoryStrip
                history={history}
                activeHistoryId={activeHistoryId}
                onSelectHistoryItem={handleSelectHistoryItem}
              />
            </Suspense>
          )}
        </main>

        <Footer />
      </div>
    </MotionConfig>
  );
}
