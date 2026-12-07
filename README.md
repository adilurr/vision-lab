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

Full-stack CPU object detection web service built with FastAPI, PyTorch/`torchvision` (`fasterrcnn_mobilenet_v3_large_fpn`), and React.

[![CI](https://github.com/adilurr/vision-lab/actions/workflows/ci.yml/badge.svg)](https://github.com/adilurr/vision-lab/actions/workflows/ci.yml)

- **Live Frontend:** https://web-production-c8bcf00f.up.railway.app
- **Live Backend API:** https://api-production-ad821a3a.up.railway.app
- **Swagger API Docs:** https://api-production-ad821a3a.up.railway.app/docs
- **Health Check:** https://api-production-ad821a3a.up.railway.app/health

---

## Measured Summary ([BENCHMARKS.md](BENCHMARKS.md))

- **Server startup + model load:** `6.33 s`
- **`GET /health` (`n=100`, warmup `10`):** `1.713 ms` median, `1.923 ms` p95
- **`POST /detect` CPU latency (`n=50`, warmup `5`):**
  - Small (`tests/sample.png`, `568 B`, `128x128`): `406.68 ms` wall median (`652.79 ms` p95), `404.29 ms` inference median, `0` detections
  - Medium (`frontend/public/examples/cat.jpg`, `67,514 B`, `800x533`): `1441.25 ms` wall median (`2577.58 ms` p95), `1425.28 ms` inference median, `5` detections
  - Large (`frontend/public/examples/street.jpg`, `130,237 B`, `800x483`): `1369.27 ms` wall median (`1784.74 ms` p95), `1355.16 ms` inference median, `9` detections
- **Peak worker memory (`PeakWorkingSetSize`):** `453.97 MB` baseline -> `575.95 MB` (small) -> `680.81 MB` (medium) -> `728.34 MB` (large)
- **Test suite (`pytest -v`):** `6 passed, 1 warning in 15.90s`
- **Frontend build (`npm run build`):** `486 modules transformed`, built in `6.68s`
- **Docker image size & Grafana stack:** Not measured locally (Docker is not installed on the benchmark host; see [BENCHMARKS.md](BENCHMARKS.md)).

---

## Architecture

```mermaid
flowchart LR
    User["Browser UI (:5173)"] -->|"POST /detect (JPEG/PNG/WebP)"| API["FastAPI + PyTorch CPU (:8000)"]
    API -->|"JSON: boxes, labels, scores, timing"| User
    PROM["Prometheus (:9090)"] -->|"GET /metrics every 5s"| API
    GRAF["Grafana (:3000)"] -->|"PromQL queries"| PROM
```

---

## Run Locally (Verified Commands)

### Backend (Python 3.11)
```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```
- Health check: `http://127.0.0.1:8000/health`
- API Docs: `http://127.0.0.1:8000/docs`

### Frontend (React + Vite)
```powershell
cd frontend
npm run dev
```
- Production build verified via `npm run build` (`486 modules transformed`, `6.68s`).
- Frontend UI: `http://localhost:5173`

### Docker Compose (Not Executed Locally)
`docker compose up --build` is configured in `docker-compose.yml` to launch FastAPI (`:8000`), Prometheus (`:9090`), and Grafana (`:3000`), **not executed on this host** because Docker is not installed.

---

## Tests

```powershell
.\.venv\Scripts\python.exe -m pytest -v
```
- **Latest benchmarked result ([BENCHMARKS.md](BENCHMARKS.md)):** `6 passed, 1 warning in 15.90s` (coverage is not configured).

---

## CI & Infrastructure

Defined in [`.github/workflows/ci.yml`](.github/workflows/ci.yml):
1. **`test`:** Installs dependencies on Python 3.11 and runs `python -m pytest -v`.
2. **`docker`:** Builds the `python:3.11-slim` image and pushes to `ghcr.io` on `main`.
3. **`terraform`:** Runs `terraform -chdir=infra init -backend=false` and `terraform -chdir=infra validate` *(untested locally until CI runs because `terraform` is not installed on this host)*.

Latest observed `main` workflow run: https://github.com/adilurr/vision-lab/actions/workflows/ci.yml

---

## Screenshots

### Live Browser Detection (`Street Scene`)
![Live browser detection capture (Street Scene)](docs/detection-live.png)

### Desktop & Mobile States (`docs/screenshots/`)
| Desktop Empty | Desktop Results | Mobile Results |
| :---: | :---: | :---: |
| ![Desktop empty](docs/screenshots/desktop-empty.png) | ![Desktop results](docs/screenshots/desktop-results.png) | ![Phone results](docs/screenshots/phone-results.png) |

---

## Limitations

- **CPU inference latency:** `fasterrcnn_mobilenet_v3_large_fpn` runs on CPU (`406.68 ms`–`1441.25 ms` median across benchmark inputs) and cold-start wakes on free-tier hosting add latency.
- **Unlabeled evaluation data:** Repo contains only 4 unlabeled images (`sample.png`, `cat.jpg`, `dog.jpg`, `street.jpg`), so precision/recall/mAP cannot be reproduced from repo files.
- **Upload & security scope:** Accepts JPEG, PNG, and WebP up to 5 MB; no user authentication or rate limiting.
- **Infrastructure & observability:** `infra/` Terraform defines AWS ECR/ECS Fargate resources as IaC only (not deployed); Prometheus/Grafana in `docker-compose.yml` use ephemeral storage and were not executed locally without Docker.
