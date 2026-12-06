# SANKET AI — System Architecture

## 1. Architectural Overview

SANKET AI is structured as a modular TypeScript monorepo using npm workspaces (`shared`, `server`, `client`) with strict separation between:

1. **Shared Contracts (`shared/`)**: Canonical TypeScript interfaces, Zod schemas, domain taxonomy, and emergency helpline/safety rules consumed identically by backend and frontend.
2. **Backend API & Intelligence Engines (`server/`)**: Express HTTP server handling security middleware, input validation, official `@google/genai` multimodal extraction, deterministic decision evaluation, independent open-data verification, and report generation.
3. **Frontend Interface (`client/`)**: React + Vite + Tailwind CSS single-page application using relative `/api/*` endpoints so both development (Vite proxy) and production (Express static serving) run seamlessly.

## 2. Core Pipeline

```text
Unstructured Input (Text / Voice / Image / Audio / PDF / TXT / Location)
   │
   ▼
Input & Upload Validator (server/src/validators/incidentValidator.ts, server/src/middleware/upload.ts)
   │  - Zod schema validation, 5 MB/file limit, magic-byte signature verification
   ▼
Gemini Multimodal Extraction (server/src/services/geminiService.ts)
   │  - Official @google/genai SDK (responseMimeType: application/json + responseSchema)
   │  - Strictly separates reported_facts vs inferred_details vs missing_information
   │  - Forces verification_status = "unverified" at extraction boundary
   ▼
Contextual Decision Engine (server/src/services/decisionEngine.ts)
   │  - Deterministic category cross-check & urgency escalation rules
   │  - Missing-information gap audit
   │  - Safety filter blocking dangerous rescue instructions & false authority claims
   │  - Action-level "why" explanations & emergency helpline mapping
   ▼
Information Verification Layer (server/src/services/verificationService.ts)
   │  - 4-bucket breakdown: User-Provided, AI-Inferred, Independently Verified, Unknown
   │  - Optional OpenStreetMap Nominatim & Open-Meteo telemetry checks (honest unavailable fallback)
   ▼
Incident Store & Report Generator (server/src/services/incidentStore.ts, reportService.ts)
   │  - Bounded in-memory store (max 100 records)
   │  - Human corrections re-run deterministic & verification layers without extra Gemini calls
   │  - Downloadable Markdown & JSON reports
```

## 3. Unified Production Deployment Model

- Build step compiles `@sanket/shared` (`shared/dist`), bundles `@sanket/client` (`client/dist`), and compiles `@sanket/server` (`server/dist`).
- `server/src/index.ts` binds Express to `0.0.0.0:${process.env.PORT || 5000}`.
- `server/src/app.ts` serves `/api/*` endpoints first, returns explicit JSON `404` for unknown `/api/*` paths, and serves `client/dist` with SPA fallback for all frontend routes.
- `GEMINI_API_KEY` remains strictly server-side (`server/src/config/env.ts`) and is never included in client bundles or logs.
