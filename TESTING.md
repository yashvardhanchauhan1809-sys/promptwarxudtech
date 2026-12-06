# SANKET AI — Testing Documentation

## 1. Test Stack & Configuration

- **Test Runner:** Vitest (`vitest.config.ts`)
- **HTTP Integration Testing:** Supertest (`tests/integration/api.test.ts`)
- **Static Checks:** TypeScript (`tsc --noEmit`) across `shared`, `server`, and `client`; ESLint flat config (`eslint.config.mjs`)

## 2. Test Coverage Map

| Suite File | Type | Coverage Focus |
| :--- | :--- | :--- |
| [tests/unit/validator.test.ts](tests/unit/validator.test.ts) | Unit (8 tests) | Empty/short input rejection, paired GPS coordinate checks, MIME allowlist, magic-byte file signature verification, 5 MB limit enforcement, path-traversal filename sanitization, correction payload validation |
| [tests/unit/geminiService.test.ts](tests/unit/geminiService.test.ts) | Unit (5 tests) | Missing `GEMINI_API_KEY` (`503 GEMINI_NOT_CONFIGURED`), valid JSON extraction & forcing `verification_status: "unverified"`, malformed JSON & schema mismatch rejection, multimodal part assembly, safe `403` credential error mapping |
| [tests/unit/decisionEngine.test.ts](tests/unit/decisionEngine.test.ts) | Unit (2 tests) | Deterministic reclassification from `"other"`, critical hazard urgency escalation, missing-location detection, unsafe rescue & false dispatch instruction filtering, emergency helpline assignment |
| [tests/unit/verificationService.test.ts](tests/unit/verificationService.test.ts) | Unit (2 tests) | 4-bucket epistemic separation, OpenStreetMap Nominatim & Open-Meteo response parsing, honest `unavailable` fallback on network failures |
| [tests/unit/reportService.test.ts](tests/unit/reportService.test.ts) | Unit (1 test) | Markdown report formatting, provenance sections, and non-dispatch safety notice |
| [tests/integration/api.test.ts](tests/integration/api.test.ts) | Integration (3 tests) | `GET /api/health`, validation & spoofed upload rejection (`400`), full `POST /api/incidents/analyze` -> `GET /api/incidents` -> `PATCH /api/incidents/:id` (verifies zero redundant Gemini calls) -> Markdown/JSON report downloads -> `404` API handling |

## 3. Running Verification Commands

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## 4. Observed Execution Results

- **`npm run typecheck`:** Passed across `@sanket/shared`, `@sanket/server`, and `@sanket/client` (0 errors).
- **`npm run lint`:** Passed across `shared/src`, `server/src`, `client/src`, and `tests` (0 errors, 0 warnings).
- **`npm test`:** 6 test files passed, 21 tests passed (isolated mocks used only inside unit/integration tests for Gemini SDK and external HTTP endpoints).
- **Live Gemini API Note:** End-to-end live Gemini inference requires a valid `GEMINI_API_KEY` configured in `.env` or deployment environment variables. Without it, `POST /api/incidents/analyze` cleanly returns `503 GEMINI_NOT_CONFIGURED` and never fabricates AI output.
