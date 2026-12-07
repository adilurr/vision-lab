---
title: Object Detection API
emoji: 🔍
colorFrom: blue
colorTo: indigo
sdk: docker
app_port: 7860
short_description: CPU FastAPI object detection service with torchvision
---

# Vision Lab — Object Detection Web Service

[![CI](https://github.com/adilurr/vision-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/adilurr/vision-lab/actions/workflows/ci.yml)

## 1. Overview

- **What this project does:** Full-stack CPU-based object detection service using FastAPI + `torchvision` (`fasterrcnn_mobilenet_v3_large_fpn`) on the backend and React + Vite + Tailwind CSS (`Vision Lab`) on the frontend.
- **Why it is built this way:** Uses free, open-source tools, CPU-only PyTorch wheels, containerization, automated CI, Prometheus/Grafana observability, and Terraform IaC.

> **Measured Summary (Local CPU Verification — see [BENCHMARKS.md](BENCHMARKS.md))**
> - Server startup + model load: `6.33 s` | `GET /health` (`n=100`, warmup `10`): `1.713 ms` median (`1.923 ms` p95)
> - `POST /detect` CPU latency (`n=50`, warmup `5`): `sample.png` (`128x128`, `568 B`): `406.68 ms` median (`652.79 ms` p95); `cat.jpg` (`800x533`, `67,514 B`): `1441.25 ms` median (`2577.58 ms` p95); `street.jpg` (`800x483`, `130,237 B`): `1369.27 ms` median (`1784.74 ms` p95)
> - Peak worker RSS (`PeakWorkingSetSize`): `728.34 MB`
> - Container image size: `<!-- Pending local docker images measurement -->`
> - Test suite result: `6 passed, 1 warning in 15.90s` (`python -m pytest -v`)
> - Frontend production build (`npm run build`): `486 modules transformed, built in 6.68s`

---

## 2. Architecture

```mermaid
flowchart LR
    User["User Browser (Phone / Desktop)"] -->|"Upload JPEG/PNG/WebP"| FE["Vision Lab Frontend (:5173)"]
    FE -->|"POST /detect (FormData)"| API["FastAPI + PyTorch CPU (:8000 / :7860)"]
    API -->|"JSON: boxes, labels, scores, timing"| FE
    PROM["Prometheus (:9090)"] -->|"GET /metrics every 5s"| API
    GRAF["Grafana (:3000)"] -->|"PromQL queries"| PROM
```

- **Backend (`app/`):** Loads `fasterrcnn_mobilenet_v3_large_fpn` once at startup via FastAPI `lifespan`.
- **Frontend (`frontend/`):** Draws scaled bounding boxes on an HTML `<canvas>` overlay over the image preview.
- **Observability (`prometheus.yml`, `grafana/`):** Scrapes `/metrics` and renders a pre-provisioned dashboard.

---

## 3. Features

- **Backend (`app/main.py`, `app/detector.py`)**
  - `GET /health` health check endpoint.
  - `POST /detect` accepting JPEG, PNG, and WebP images up to 5 MB, returning labels, confidence scores, bounding boxes, image dimensions, and `inference_time_ms`.
  - Configurable `CONFIDENCE_THRESHOLD` environment variable (default `0.5`).
  - Strict CORS allowlist (`http://localhost:5173` + `ALLOWED_ORIGINS`, no wildcards).
  - `GET /metrics` Prometheus instrumentation via `prometheus-fastapi-instrumentator`.
- **Frontend (`frontend/`)**
  - Drag-and-drop, click-to-browse, clipboard paste (`Ctrl+V`), and 3 built-in CC0 example images (`frontend/public/examples/`).
  - Scanning-line animation with 5-second cold-start notice (`"The server may be waking up, this can take up to a minute"`).
  - Responsive `<canvas>` bounding-box and label overlay with per-class colors and hover/keyboard sync.
  - Confidence slider, summary metrics, PNG export, JSON copy, 5-item in-memory session history, and ephemeral light/dark theme toggle.

---

## 4. How to Run Locally

### Backend (Python 3.11)
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
$env:CONFIDENCE_THRESHOLD = "0.5"
python -m uvicorn app.main:app --reload
```
- API Docs: `http://127.0.0.1:8000/docs`

### Tests (`pytest`)
```powershell
python -m pip install pytest httpx
python -m pytest -v
```
```text
tests/test_app.py::test_health PASSED                                    [ 16%]
tests/test_app.py::test_detect_valid_image PASSED                        [ 33%]
tests/test_app.py::test_detect_invalid_file PASSED                       [ 50%]
tests/test_app.py::test_detect_unsupported_image_format PASSED           [ 66%]
tests/test_app.py::test_detect_file_too_large PASSED                     [ 83%]
tests/test_app.py::test_cors_origins_and_no_wildcard PASSED              [100%]

======================== 6 passed, 1 warning in 15.90s ========================
```

### Frontend (React + Vite)
```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```
- Frontend UI: `http://localhost:5173`

---

## 5. How to Run with Docker Compose

Start the FastAPI app, Prometheus, and Grafana together with one command:

```powershell
docker compose up --build
```

- **FastAPI Swagger UI:** `http://localhost:8000/docs`
- **Prometheus Metrics:** `http://localhost:8000/metrics`
- **Prometheus UI:** `http://localhost:9090`
- **Grafana Dashboard:** `http://localhost:3000`

> **[PLACEHOLDER: Measured local Docker build/startup time and `docker images` size]**

---

## 6. CI Pipeline

Defined in `.github/workflows/ci.yml` (runs on every `push` and `pull_request`):
1. **`test` job:** Sets up Python 3.11, installs dependencies, and runs `pytest`.
2. **`docker` job:** Builds the slim `python:3.11-slim` Docker image.
3. **GHCR publish (`main` branch pushes only):** Logs into `ghcr.io` using GitHub's built-in `GITHUB_TOKEN` (`packages: write`) and pushes tagged images.
4. **`terraform` job:** Installs Terraform (`hashicorp/setup-terraform@v3`) and runs `terraform -chdir=infra init -backend=false` and `terraform -chdir=infra validate` *(untested locally until CI runs because `terraform` is not installed on this host)*.

> **[PLACEHOLDER: Screenshot of green GitHub Actions workflow run]**

---

## 7. Monitoring

- FastAPI exposes HTTP request counters and latency histograms at `/metrics` via `prometheus-fastapi-instrumentator`.
- `prometheus.yml` scrapes `app:8000/metrics` every `5s`.
- Grafana auto-provisions Prometheus as the default data source (`grafana/provisioning/datasources/datasource.yml`) and loads the **FastAPI Object Detection Metrics** dashboard (`grafana/provisioning/dashboards/json/fastapi-overview.json`) with:
  - **Request Rate (req/s)**
  - **Average Latency (s)**
  - **Error Count (4xx / 5xx)**

> **[PLACEHOLDER: Screenshot of Grafana dashboard showing Request Rate, Average Latency, and Error Count after test requests]**

---

## 8. Frontend Demo

- Built with React, Vite, Tailwind CSS, and `framer-motion` in `frontend/`.
- Sends `POST` requests to `import.meta.env.VITE_API_URL + "/detect"`.

### Desktop (`1280×800`)

#### Empty State
![Desktop empty state (1280x800)](docs/screenshots/desktop-empty.png)

#### Loading State (Scanning Line)
![Desktop loading scanning-line state (1280x800)](docs/screenshots/desktop-loading.png)

#### Detection Results (`Street Scene`)
![Desktop Street Scene detection results (1280x800)](docs/screenshots/desktop-results.png)

#### Live Local Browser Capture (`Street Scene`)
![Live local browser detection capture (Street Scene)](docs/detection-live.png)

### Mobile (`360×800`)

| Empty State | Loading (Scanning Line) | Detection Results (`Street Scene`) |
| :---: | :---: | :---: |
| ![Phone empty state (360x800)](docs/screenshots/phone-empty.png) | ![Phone loading scanning-line state (360x800)](docs/screenshots/phone-loading.png) | ![Phone Street Scene detection results (360x800)](docs/screenshots/phone-results.png) |

---

## 9. Infrastructure Code (Written, Not Deployed)

- `infra/` contains Terraform configuration for AWS deployment:
  - ECR repository (`aws_ecr_repository.app`)
  - ECS cluster (`aws_ecs_cluster.main`)
  - IAM task execution role (`aws_iam_role.ecs_task_execution`)
  - Security group allowing port `8000` (`aws_security_group.app`)
  - Fargate task definition using smallest CPU/memory (`256` / `512` MiB)
  - ECS Fargate service (`aws_ecs_service.app`)
- **Status:** Written as infrastructure-as-code only and **not deployed** (no cloud resources created). Format and validate locally with `terraform fmt` and `terraform validate`.

---

## 10. Live Demo Link

- **Live Frontend (Vision Lab UI):** https://web-production-c8bcf00f.up.railway.app
- **Live Backend API:** https://api-production-ad821a3a.up.railway.app
- **API Swagger Docs:** https://api-production-ad821a3a.up.railway.app/docs
- **API Health Check:** https://api-production-ad821a3a.up.railway.app/health

---

## 11. Limitations

- **CPU inference latency:** Running `fasterrcnn_mobilenet_v3_large_fpn` on CPU (and free-tier cloud hardware) is slower than GPU inference, and initial requests after idle periods may experience cold-start delays.
- **Image constraints:** Only JPEG, PNG, and WebP files up to 5 MB are accepted.
- **Fargate sizing note:** `infra/main.tf` uses the smallest valid Fargate allocation (`256` CPU / `512` MiB memory) as a baseline; running PyTorch in production on ECS would likely require increasing memory (e.g., `2048` MiB).
- **No authentication or rate limiting:** Designed as a student/demo project without user accounts or request throttling.
- **Ephemeral metrics storage:** Prometheus and Grafana in `docker-compose.yml` do not mount persistent volumes, so metrics reset when containers are removed.
