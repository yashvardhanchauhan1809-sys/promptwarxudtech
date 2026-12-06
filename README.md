# SANKET AI — From Chaos to Coordinated Action

> **PROMPTWARS x UDTECH INDIA — HACK2SKILL**
> Community Incident Intelligence & Emergency Coordination Platform

## 1. Official Problem Statement

Build a Gemini-powered application that solves for societal benefit by acting as a universal bridge between human intent and complex systems. The application must accept unstructured, messy real-world inputs (text, voice, photographs, audio, documents, and location context) and convert them into structured, verified, and actionable outputs.

## 2. Problem Being Solved & Target Users

During road accidents, electrical fires, monsoon flooding, infrastructure failures, or civic disruptions, witnesses share fragmented descriptions, blurry images, or hurried voice notes. Responders and community coordinators need structured facts, clear urgency, known gaps, and safe actions—without mistaking AI guesses for verified truth.

- **Target Users:** Everyday citizens reporting local hazards, neighborhood volunteers/RWA coordinators, and civic/disaster triage teams.

## 3. Proposed Solution & Core Workflow

```text
UNSTRUCTURED INPUT (Text / Voice / Image / Audio / PDF / Location)
       ↓
GEMINI UNDERSTANDING (Server-side @google/genai structured JSON extraction)
       ↓
STRUCTURED INFORMATION (Facts vs. AI Inferences vs. Missing Gaps)
       ↓
CONTEXTUAL DECISION ENGINE (Deterministic classification, urgency, safety filter)
       ↓
VERIFICATION & SAFETY CHECKS (4-bucket audit + optional OSM/Open-Meteo context)
       ↓
ACTIONABLE OUTPUT (Safe steps, helplines, human edits, Markdown/JSON reports)
```

## 4. Key Features

- **5 Supported Community Scenarios:** Road accidents, fire & public safety, flooding & weather, community infrastructure failures, and public service disruptions.
- **Multimodal Workspace:** Accepts free-form text, browser Web Speech dictation (`useVoiceInput`), images (`JPEG`/`PNG`/`WEBP`), audio (`WEBM`/`MP3`/`WAV`/`OGG`), documents (`PDF`/`TXT`), manual landmarks, and optional GPS coordinates.
- **Strict Epistemic Separation:** Separates **User-Provided Information**, **AI-Inferred Details**, **Independently Verified Context** (with source names, URLs, and timestamps), and **Unknown/Missing Information**.
- **Deterministic Decision & Safety Engine:** Cross-checks categories, escalates critical hazards, flags missing location/time/injury gaps, blocks dangerous civilian rescue instructions, explains *why* every action is recommended, and displays India emergency helplines (`112`, `100`, `101`, `108`, `1070`, `1077`, `1033`).
- **Human-in-the-Loop Corrections:** Users can review and edit extracted fields (`PATCH /api/incidents/:id`), re-evaluating deterministic decision and verification rules immediately without issuing redundant Gemini API calls.
- **Downloadable Coordination Reports:** Export structured Markdown (`.md`) or JSON (`.json`) incident briefs.

## 5. Architecture & Gemini Integration

- **Technology Stack:** TypeScript, Node.js, Express 4, `@google/genai` (`^3.7.0`), Zod (`^4.6.7`), Multer 2.x, Helmet, `express-rate-limit`, React 19, Vite 7, Tailwind CSS 4, Lucide Icons, Vitest + Supertest.
- **Gemini Model & SDK:** Uses the official `@google/genai` SDK exclusively on the backend (`server/src/services/geminiService.ts`) with `responseMimeType: "application/json"` and `responseSchema` (`Type.OBJECT`). Defaults to `gemini-3.5-flash-lite` (configurable via `GEMINI_MODEL`).
- **No Fake Production AI:** If `GEMINI_API_KEY` is missing or invalid, the backend explicitly returns HTTP `503` (`GEMINI_NOT_CONFIGURED` / `GEMINI_AUTH_ERROR`) instead of returning mock AI responses.
- See [ARCHITECTURE.md](ARCHITECTURE.md) and [EVALUATION_MAP.md](EVALUATION_MAP.md) for detailed module mapping.

## 6. Security Controls

- `GEMINI_API_KEY` is read strictly on the backend (`server/src/config/env.ts`) and never included in frontend bundles or logs.
- Uploaded files are held in memory only (`multer.memoryStorage()`), capped at **3 files × 5 MB**, restricted by MIME allowlist, and validated with **magic-byte signatures**.
- Helmet CSP headers, CORS origin restrictions, sliding-window rate limiting on `/api` and `/api/incidents/analyze`, Zod input validation, and secret-redacted logging (`server/src/utils/logger.ts`).

## 7. Local Setup & Testing Instructions

### Prerequisites
- Node.js `>= 20.0.0`
- A Google Gemini API key from Google AI Studio

### Setup

```bash
npm install
cp .env.example .env
# Edit .env and set GEMINI_API_KEY=<your-real-key>
```

### Development

```bash
npm run dev
```

- Frontend dev server: `http://localhost:5173` (proxies `/api` to `http://localhost:5000`)
- Backend API server: `http://localhost:5000`

### Quality Checks & Tests

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

See [TESTING.md](TESTING.md) for detailed test coverage and results.

## 8. Render Deployment Instructions (Unified Web Service)

SANKET AI builds into a single unified Node/Express service serving both `/api/*` and the production React SPA (`client/dist`), configured in [render.yaml](render.yaml).

- **Build Command:** `npm install && npm run build`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`
- **Server Binding:** `0.0.0.0` using `process.env.PORT`

### Required & Optional Environment Variables

| Variable | Required | Default / Example | Purpose |
| :--- | :--- | :--- | :--- |
| `GEMINI_API_KEY` | **Yes** | *(Enter securely in Render Dashboard)* | Enables live `@google/genai` multimodal analysis |
| `NODE_ENV` | Recommended | `production` | Enables production Express behavior |
| `GEMINI_MODEL` | Optional | `gemini-3.5-flash-lite` | Official Gemini model ID |
| `ENABLE_EXTERNAL_VERIFICATION` | Optional | `true` | Enables OpenStreetMap Nominatim & Open-Meteo checks |
| `RATE_LIMIT_WINDOW_MS` | Optional | `900000` | Rate limit window in ms |
| `RATE_LIMIT_MAX_REQUESTS` | Optional | `60` | Max general API requests per IP per window |
| `ANALYZE_RATE_LIMIT_MAX` | Optional | `15` | Max `/api/incidents/analyze` calls per IP per window |

### Deploying on Render
1. Push this repository (`main` branch) to GitHub.
2. In Render Dashboard, choose **New + → Blueprint** (using `render.yaml`) or **New + → Web Service** connected to your GitHub repo.
3. Confirm Build Command (`npm install && npm run build`), Start Command (`npm start`), and Health Check Path (`/api/health`).
4. Add `GEMINI_API_KEY` as a secret Environment Variable in Render.
5. Deploy and verify `https://<your-service>.onrender.com/api/health` returns `"gemini": { "configured": true, "status": "ready" }`.

## 9. Limitations & Assumptions

- SANKET AI **does not** automatically contact emergency responders or replace `112` / `100` / `101` / `108`.
- Incident records are stored in bounded server memory (up to 100 latest records) for zero-database deployment simplicity and reset when the service restarts.
- External open-data checks (OpenStreetMap Nominatim & Open-Meteo) verify geographic/weather context only; on-ground occurrence cannot be verified remotely.
