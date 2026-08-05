# AgriSense Crop Advisory

AgriSense is a soil- and climate-aware field intelligence workspace for managing farm records, generating crop plans, diagnosing crop symptoms, and stress-testing seasonal yield scenarios.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/agrisense/src/App.tsx` — routed React experience for the dashboard, farm records, advisory report, diagnostics, and climate simulator
- `artifacts/agrisense/src/index.css` — AgriSense visual theme, typography, responsive layout utilities, and field-grid background
- `artifacts/api-server/src/routes/agrisense.ts` — validated REST endpoints under `/api`
- `artifacts/api-server/src/lib/agrisense.ts` — farm, advisory, diagnostic, simulation, and dashboard service logic
- `lib/api-spec/openapi.yaml` — API contract source of truth; regenerate clients with the codegen command above
- `lib/db/src/schema/` — Drizzle PostgreSQL table definitions for farms and field intelligence records

## Architecture decisions

- The frontend uses the generated React Query client so request and response shapes stay aligned with the OpenAPI contract.
- Advisory, diagnostic, and simulation outputs are persisted as field records so the dashboard can surface the latest decisions after navigation or reload.
- The current service uses deterministic, soil-aware decision logic to keep the workspace functional without exposing an AI credential to the browser.
- The API accepts image data only on the diagnostic request boundary; the client previews and validates images before submission.

## Product

- Dashboard overview of cultivated acreage, field health, decisions, risks, and recent activity
- Farm CRUD with soil pH, NPK, irrigation, acreage, and calculated health scoring
- Soil-aware crop advisory generation with crop fit, expected yield, fertilizer timing, and risk mitigation
- Symptom and crop-photo diagnostics with confidence, severity, and treatment guidance
- Climate scenario simulation with yield comparison, financial exposure, charted stages, and adaptation strategy

## User preferences

_No additional preferences recorded._

## Gotchas

- Managed artifact workflows provide `PORT` and `BASE_PATH`; direct Vite builds need both variables explicitly.
- After changing `lib/api-spec/openapi.yaml`, run API codegen before consuming the generated client or Zod validators.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
