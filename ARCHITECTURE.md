# ARCHITECTURE.md

## Overview

BillShrink separates deterministic cost math (`src/lib/engine/`), shared validation (`src/lib/schemas/`), static verified pricing (`src/data/models.ts`), and privileged server-only services (`src/lib/server/`).

- Client components never import `src/lib/server/*` or secrets (`DATABASE_URL`, `GEMINI_API_KEY`, `RESEND_API_KEY`).
- All external payloads (form input, API JSON, env vars, database query rows, and LLM outputs) are validated with Zod.
- Database tables in Neon Postgres (`reports`, `leads`, `alert_signups`, `rate_limits`, `llm_spend`) are defined in `src/lib/server/schema.ts` via Drizzle ORM and accessed exclusively server-side using `@neondatabase/serverless` (`getDb()`).

## System Diagram

```mermaid
flowchart TD
  U["Browser User"] --> LP["Landing Page (/)"]
  LP -->|"One-click demo or CTA"| CALC["Calculator (/calculate)"]

  CALC -->|"Optional plain-English text (<=1000 chars)"| INTAKE["POST /api/intake"]
  INTAKE --> RL1["Atomic Rate Limit (rate_limits RPC)"]
  INTAKE --> SG["Spend Guard (llm_spend RPC)"]
  INTAKE -->|"10s timeout, x-goog-api-key"| GEM["Google Gemini API"]
  GEM -->|"JSON validated by Zod"| INTAKE
  INTAKE -->|"Editable review + inferred badges"| CALC

  CALC -->|"Confirmed WorkloadFormValues"| REPORTS["POST /api/reports"]
  REPORTS --> RL2["Atomic Rate Limit (rate_limits RPC)"]
  REPORTS --> ENG["Deterministic Engine (src/lib/engine)"]
  ENG -->|"Server-recomputed Report"| DB[("Neon Postgres (Drizzle ORM, server-only)")]
  REPORTS -->|"nanoid(10)"| RPAGE["Public Report (/r/[id])"]

  RPAGE --> OG["OG Image (/r/[id]/opengraph-image)"]
  RPAGE -->|"Lazy Recharts + Table"| CHART["SavingsBarChart"]
  RPAGE -->|"High savings CTA / Email form"| LEADS["POST /api/leads"]
  RPAGE -->|"Low savings alert signup"| ALERTS["POST /api/alerts"]
  LEADS --> DB
  LEADS --> RESEND["Resend Transactional Email"]
  ALERTS --> DB
```

## Data Flow: Plain-English Input to Shareable Report

1. **Intake (optional)**: User enters up to 1,000 characters on `/calculate` (or clicks the demo link `/?` → `/calculate?demo=1`). `POST /api/intake` validates length, checks `GEMINI_API_KEY`, enforces per-IP rate limiting, runs `spendGuard`, calls Gemini with a 10-second timeout, records actual token spend, and Zod-validates every extracted field—including `provider + modelId` against `MODELS`.
2. **User review & confirmation**: Extracted lines render in an editable table with `inferred` badges on assumed fields. Nothing calculates until the user clicks **Confirm & load into form**.
3. **Draft persistence**: The manual form uses `react-hook-form` + `zodResolver` and persists drafts in browser `localStorage` after hydration.
4. **Server-side calculation & persistence**: Submitting sends only the workload lines to `POST /api/reports`. The server re-validates with Zod, rate-limits per IP, recomputes the entire `Report` deterministically using `src/lib/engine/calculate.ts` (ignoring any client-side totals), saves `{ id, workload, result }` to `public.reports` using `nanoid(10)`, and returns `{ id }`.
5. **Public report & privacy boundary**: `/r/[id]` fetches only `{ id, created_at, workload, result }` through `toPublicReportPayload()`, which allowlists models, volumes, and savings and never exposes `email` or `company`. Dynamic `generateMetadata` and `opengraph-image.tsx` generate share cards.
6. **Lead & alert capture**: Post-results forms call `POST /api/leads` (with honeypot, rate limit, DB insert, and graceful Resend email delivery) or `POST /api/alerts` (rate-limited price-drop signup).

## Why This Stack

- **Next.js 14 App Router + strict TypeScript**: Co-locates public SSR pages, OG image generation, and server-only Route Handlers in one repo with `strict: true` and `noUncheckedIndexedAccess: true`.
- **Tailwind CSS + minimal shadcn/ui primitives**: Fast, accessible, WCAG AA components without heavy runtime CSS-in-JS.
- **Zod everywhere**: Single schema source of truth shared across React Hook Form, API request bodies, env vars, database rows, and Gemini JSON output.
- **Pure TS engine + Vitest**: Zero framework or network dependencies inside `src/lib/engine/`, enabling fast deterministic unit tests.
- **Neon Postgres (`@neondatabase/serverless`) + Drizzle ORM + Resend**: Serverless HTTP Postgres for atomic `INSERT ... ON CONFLICT DO UPDATE` rate limits, spend counters, reports, and leads; simple transactional email API with clean failure fallback.

## How LLM Cost and Latency Are Bounded

- **Input capped** at `1,000` characters (`MAX_INTAKE_CHARS`).
- **Per-IP rate limit** via `IP_RATE_LIMIT_PER_MIN` (default `5/min/bucket`).
- **Pre-flight daily spend cap** (`LLM_DAILY_CAP_USD`, default `$2.00/day`): `estimateCost()` rejects requests before calling Gemini if `today + estimate > cap`.
- **Hard 10-second timeout** (`AbortSignal.timeout(10_000)`) on upstream Gemini calls.
- **Deterministic temperature (`0`) + JSON MIME mode** to minimize output tokens and retry churn.
- **Zero LLM calls in the critical path**: Calculation, report viewing, sharing, leads, and alerts run with zero LLM dependency.

## What Changes for 10,000 Reports/Day

1. **Move rate limiting to Redis / Upstash**: Postgres `rate_limits` row contention works well at low-to-medium volume; at 10k+ reports/day (~7+/min average, higher bursts), edge/in-memory Redis reduces primary DB write load.
2. **Cache public reports & OG images**: `/r/[id]` and `/r/[id]/opengraph-image` are immutable once generated—add HTTP cache headers (`s-maxage`, `stale-while-revalidate`) and CDN caching instead of `force-dynamic` DB reads on every share hit.
3. **Queue transactional emails**: Move Resend sends off the synchronous `POST /api/leads` request path onto a background queue with retries and dead-letter monitoring.
4. **Automated pricing sync & regression tests**: Replace manual `src/data/models.ts` updates with a scheduled PR bot that fetches official rate sheets, flags diffs, and runs engine snapshot tests before merge.
5. **Observability & retention**: Add structured logging, latency/error dashboards, and a TTL/archival job for stale `rate_limits` rows and abandoned anonymous reports.

## Abuse protection

To keep BillShrink free without unbounded API or LLM bills, every privileged route enforces layered server-side guards:

### 1. Client IP extraction (`src/lib/server/ip.ts`)
- `getClientIp(headers)` reads the left-most IP in `x-forwarded-for`, falling back to `x-real-ip`, `cf-connecting-ip`, or `'unknown'`.
- Raw IP addresses are **never stored** in Postgres; `buildRateLimitKey(ip, bucket)` hashes the normalized IP with SHA-256 (truncated to 32 hex chars) and namespaces it by bucket (e.g., `intake:<hash>`, `reports:<hash>`, `leads:<hash>`, `alerts:<hash>`).

### 2. Atomic IP rate limiting (`src/lib/server/rate-limit.ts`)
- Backed by `public.rate_limits` with composite primary key `(key, window_start)`.
- Executes a single atomic Drizzle `INSERT ... ON CONFLICT (key, window_start) DO UPDATE SET count = rate_limits.count + 1 RETURNING count` statement so concurrent requests cannot race past the window limit.
- `getWindowStart(nowMs, windowSec)` aligns timestamps to fixed windows (`Math.floor(nowMs / windowMs) * windowMs`).
- **Fail closed**: if the database call fails or returns an unexpected shape (checked with Zod `rateLimitCountRowSchema`), `rateLimit` throws rather than allowing unthrottled requests through.
- Default cap comes from `IP_RATE_LIMIT_PER_MIN` (5 requests per minute per bucket).
- **What users see when rate-limited**: HTTP `429 Too Many Requests` with a retry timestamp (`resetAt` on intake) and a clear message asking them to wait briefly before trying again. The deterministic calculator continues to work on the client without losing their draft in `localStorage`.

### 3. Daily LLM spend guard (`src/lib/server/spend-guard.ts`)
- Backed by `public.llm_spend` (`day date primary key`, `cost_usd numeric(12, 6)`).
- **Before every LLM call**:
  1. `estimateCost(inputChars)` calculates a conservative pre-flight USD estimate deterministically (`ceil(inputChars / 4)` input tokens + `1024` output token buffer using `DEFAULT_LLM_ESTIMATE_PRICING`).
  2. `assertWithinSpendCap(estimatedUsd)` queries today's UTC `llm_spend.cost_usd`. If `today + estimatedUsd > LLM_DAILY_CAP_USD` (default `$2.00/day`), it immediately throws a typed `DailySpendCapError` (`code: 'LLM_DAILY_CAP_EXCEEDED'`, `status: 429`) and the LLM call is **not** made.
- **After every completed LLM call**:
  - `recordLlmSpend(actualCostUsd)` atomically accumulates real billed cost using `INSERT ... ON CONFLICT (day) DO UPDATE SET cost_usd = llm_spend.cost_usd + EXCLUDED.cost_usd RETURNING cost_usd`.
- **What users see when the daily cap is hit**:
  - `POST /api/intake` first attempts the deterministic rule-based parser (`src/lib/intake/ruleParser.ts`) and returns extracted lines with an honest fallback banner showing confidence and `inferred` badges.
  - If the rule parser finds no workload signals, the server returns HTTP `429` (`code: 'DAILY_CAP_EXCEEDED'`) with: *"Daily AI quota reached. Deterministic cost optimization is still available below, and AI parsing resets at 00:00 UTC."*
  - Users can still fill out the manual form, import a usage CSV, calculate exact savings deterministically, view reports, and sign up for alerts with zero degraded cost math.
