# Benchmarks — `adilurr/vision-lab`

- **Date:** 2026-12-07 (`2026-12-07T17:55:17+05:30`)
- **Commit:** `43810e7b099ad83c7e1de431b81b8e014f0786ba`
- **Raw Logs:** [`benchmarks/logs/`](benchmarks/logs/)

## Machine & Runtime Environment

| Component | Value |
| --- | --- |
| CPU | `11th Gen Intel(R) Core(TM) i3-1115G4 @ 3.00GHz` (2 cores, 4 logical processors, 2995 MHz) |
| RAM | `7.79 GB` (`8,362,713,088` bytes) |
| OS | `Microsoft Windows 11 Home Single Language 10.0.26300` (Build `26300`, 64-bit) |
| Python | `3.11.9` (`.venv\Scripts\python.exe`) |
| Node.js | `v26.14.0` |
| Docker | Not installed (`docker` command not recognized) |

---

## Summary of Results

| Category | Metric | Measured Result | Log |
| --- | --- | --- | --- |
| Backend tests (`pytest`) | Pass count / duration | **6 passed, 0 failed** (`15.90s`) | [`pytest.log`](benchmarks/logs/pytest.log) |
| Test coverage | Coverage percentage | Not configured (no `pytest-cov` in `requirements.txt` or CI) | — |
| Frontend build (`vite build`) | Modules / duration | `486 modules transformed`, built in `6.68s` | [`frontend_build.log`](benchmarks/logs/frontend_build.log) |
| Server startup + model load | Cold start to `GET /health` 200 | `6.33 s` | [`api_bench.log`](benchmarks/logs/api_bench.log) |
| `GET /health` (`n=100`, warmup `10`) | Median / p95 latency | `1.713 ms` / `1.923 ms` | [`api_bench.log`](benchmarks/logs/api_bench.log) |
| `POST /detect` small (`tests/sample.png`, `568 B`, `128x128`, `n=50`, warmup `5`) | Wall median / p95 (`inference_time_ms` median / p95) | `406.68 ms` / `652.79 ms` (`404.29 ms` / `649.51 ms`), `0` detections | [`api_bench.log`](benchmarks/logs/api_bench.log) |
| `POST /detect` medium (`frontend/public/examples/cat.jpg`, `67,514 B`, `800x533`, `n=50`, warmup `5`) | Wall median / p95 (`inference_time_ms` median / p95) | `1441.25 ms` / `2577.58 ms` (`1425.28 ms` / `2557.88 ms`), `5` detections | [`api_bench.log`](benchmarks/logs/api_bench.log) |
| `POST /detect` large (`frontend/public/examples/street.jpg`, `130,237 B`, `800x483`, `n=50`, warmup `5`) | Wall median / p95 (`inference_time_ms` median / p95) | `1369.27 ms` / `1784.74 ms` (`1355.16 ms` / `1771.24 ms`), `9` detections | [`api_bench.log`](benchmarks/logs/api_bench.log) |
| Peak process memory (uvicorn worker) | Baseline / peak RSS (`PeakWorkingSetSize`) | Baseline `453.97 MB` -> `575.95 MB` (small) -> `680.81 MB` (medium) -> **`728.34 MB`** (large) | [`peak_memory.log`](benchmarks/logs/peak_memory.log) |
| Model accuracy / precision / recall / mAP | Evaluation on repo data | **Not reproducible** — repo contains only 4 unlabeled images (`sample.png`, `cat.jpg`, `dog.jpg`, `street.jpg`) and no ground-truth bounding-box annotations or eval script | — |
| Docker image size | `docker build` / `docker images` | **Not reproducible** — Docker CLI / daemon is not installed on this machine | [`machine_env.log`](benchmarks/logs/machine_env.log) |

---

## Detailed Measurements & Exact Commands

### 1. Backend Test Suite (`pytest`)
**Command:**
```powershell
cd "m:\New folder"
.\.venv\Scripts\python.exe -m pytest -v 2>&1 | Tee-Object -FilePath "m:\New folder\benchmarks\logs\pytest.log"
```
**Raw Output:**
```text
============================= test session starts =============================
platform win32 -- Python 3.11.9, pytest-9.2.0, pluggy-1.7.0 -- M:\New folder\.venv\Scripts\python.exe
cachedir: .pytest_cache
rootdir: M:\New folder
configfile: pytest.ini
plugins: anyio-4.16.0
collecting ... collected 6 items

tests/test_app.py::test_health PASSED                                    [ 16%]
tests/test_app.py::test_detect_valid_image PASSED                        [ 33%]
tests/test_app.py::test_detect_invalid_file PASSED                       [ 50%]
tests/test_app.py::test_detect_unsupported_image_format PASSED           [ 66%]
tests/test_app.py::test_detect_file_too_large PASSED                     [ 83%]
tests/test_app.py::test_cors_origins_and_no_wildcard PASSED              [100%]

============================== warnings summary ===============================
.venv\Lib\site-packages\fastapi\testclient.py:1
  M:\New folder\.venv\Lib\site-packages\fastapi\testclient.py:1: StarletteDeprecationWarning: Using `httpx` with `starlette.testclient` is deprecated; install `httpx2` instead.
    from starlette.testclient import TestClient as TestClient  # noqa

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
======================== 6 passed, 1 warning in 15.90s ========================
```

### 2. Frontend Production Build
**Command:**
```powershell
cd "m:\New folder\frontend"
npm run build 2>&1 | Tee-Object -FilePath "m:\New folder\benchmarks\logs\frontend_build.log"
```
**Raw Output:**
```text
> object-detection-frontend@0.1.0 build
> vite build

vite v5.4.21 building for production...
transforming...
✓ 486 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                                 0.88 kB │ gzip:   0.50 kB
dist/assets/index-CqGM0KlT.css                 18.07 kB │ gzip:   4.59 kB
dist/assets/exportAnnotatedImage-Dhe-haWM.js    1.06 kB │ gzip:   0.67 kB
dist/assets/HistoryStrip-D0B1jG5w.js            1.54 kB │ gzip:   0.77 kB
dist/assets/index-SPnPB603.js                 319.53 kB │ gzip: 106.49 kB
✓ built in 6.68s
```

### 3. API Latency (`GET /health` & `POST /detect`)
Measured against a live `uvicorn app.main:app --host 127.0.0.1 --port 8101` process over HTTP (`httpx.Client`) using the small, medium, and large images present in the repo (`tests/sample.png`, `frontend/public/examples/cat.jpg`, `frontend/public/examples/street.jpg`), with 5 warm-up runs followed by 50 measured runs per input size (10 warm-up + 100 measured runs for `GET /health`).
*(Note: The inline `rss`/`peak_rss` printed in `api_bench.log` queried only the Windows `.venv` launcher stub PID; actual server worker memory was measured across the process tree in Section 4 below.)*

**Raw Output ([`benchmarks/logs/api_bench.log`](benchmarks/logs/api_bench.log)):**
```text
Server startup + model load: 6.33 s | baseline RSS=4.18 MB, peak=4.18 MB
GET /health (n=100, warmup=10): median=1.713 ms, p95=1.923 ms, min=1.590 ms, max=2.784 ms
POST /detect [small: tests/sample.png, 568 B, 128x128] (n=50, warmup=5): wall_median=406.68 ms, wall_p95=652.79 ms, inf_median=404.29 ms, inf_p95=649.51 ms, detections=0 | rss=4.15 MB, peak_rss=4.18 MB
POST /detect [medium: frontend/public/examples/cat.jpg, 67514 B, 800x533] (n=50, warmup=5): wall_median=1441.25 ms, wall_p95=2577.58 ms, inf_median=1425.28 ms, inf_p95=2557.88 ms, detections=5 | rss=3.73 MB, peak_rss=4.18 MB
POST /detect [large: frontend/public/examples/street.jpg, 130237 B, 800x483] (n=50, warmup=5): wall_median=1369.27 ms, wall_p95=1784.74 ms, inf_median=1355.16 ms, inf_p95=1771.24 ms, detections=9 | rss=3.71 MB, peak_rss=4.18 MB
```

### 4. Peak Memory (`uvicorn` Worker Process Tree)
Measured via Windows `psapi.GetProcessMemoryInfo` across both the launcher PID and child Python worker PID (`uvicorn app.main:app --host 127.0.0.1 --port 8104`).

**Raw Output ([`benchmarks/logs/peak_memory.log`](benchmarks/logs/peak_memory.log)):**
```text
Baseline after startup (PIDs=[18444, 8784]): tree_rss=458.15 MB, worker_peak_rss=453.97 MB
After 5x POST /detect [small: tests/sample.png]: tree_rss=411.55 MB, worker_peak_rss=575.95 MB
After 5x POST /detect [medium: frontend/public/examples/cat.jpg]: tree_rss=469.80 MB, worker_peak_rss=680.81 MB
After 5x POST /detect [large: frontend/public/examples/street.jpg]: tree_rss=496.16 MB, worker_peak_rss=728.34 MB
```

### 5. Non-Reproducible Items
- **Model Accuracy / Precision / Recall / mAP:** Not reproducible. The repository uses pretrained `FasterRCNN_MobileNet_V3_Large_FPN_Weights.DEFAULT` weights and contains only 4 unlabeled images (`tests/sample.png`, `frontend/public/examples/cat.jpg`, `dog.jpg`, `street.jpg`) with no ground-truth bounding-box annotations or evaluation script.
- **Docker Image Size:** Not reproducible on this host because Docker CLI/daemon is not installed (`docker` not recognized in [`benchmarks/logs/machine_env.log`](benchmarks/logs/machine_env.log)).
