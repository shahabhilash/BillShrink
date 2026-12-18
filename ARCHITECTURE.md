# ARCHITECTURE.md

## Overview

BillShrink separates deterministic cost math (`src/lib/engine/`), shared validation (`src/lib/schemas/`), static verified pricing (`src/data/models.ts`), and privileged server-only services (`src/lib/server/`).

- Client components never import `src/lib/server/*` or secrets (`SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `RESEND_API_KEY`).
- All external payloads (form input, API JSON, env vars, Supabase RPC responses, and future LLM outputs) are validated with Zod.
- Database tables in Supabase (`reports`, `leads`, `alert_signups`, `rate_limits`, `llm_spend`) enable Row Level Security with **no public policies**. Only server-side Route Handlers and Server Actions access them via the service role client (`getSupabaseAdmin()`).

## Abuse protection

To keep BillShrink free without unbounded API or LLM bills, every privileged route enforces layered server-side guards:

### 1. Client IP extraction (`src/lib/server/ip.ts`)
- `getClientIp(headers)` reads the left-most IP in `x-forwarded-for`, falling back to `x-real-ip`, `cf-connecting-ip`, or `'unknown'`.
- Raw IP addresses are **never stored** in Postgres; `buildRateLimitKey(ip, bucket)` hashes the normalized IP with SHA-256 (truncated to 32 hex chars) and namespaces it by bucket (e.g., `report:<hash>`, `llm:<hash>`).

### 2. Atomic IP rate limiting (`src/lib/server/rate-limit.ts`)
- Backed by `public.rate_limits` and the `check_and_increment_rate_limit(p_key, p_window_seconds, p_max)` Postgres RPC.
- Uses a single atomic `INSERT ... ON CONFLICT (key) DO UPDATE` statement so concurrent requests cannot race past the window limit.
- When `window_start + window_seconds <= now()`, the window resets and `count` restarts at `1`; otherwise `count` increments atomically.
- **Fail closed**: if the database call fails or returns an unexpected shape (checked with Zod), `rateLimit` throws rather than allowing unthrottled requests through.
- Default cap comes from `IP_RATE_LIMIT_PER_MIN` (5 requests per minute per bucket).
- **What users see when rate-limited**: HTTP `429 Too Many Requests` with a retry timestamp (`resetAt`) and a clear message asking them to wait briefly before trying again. The deterministic calculator continues to work on the client without losing their draft in `localStorage`.

### 3. Daily LLM spend guard (`src/lib/server/spend-guard.ts`)
- Backed by `public.llm_spend` (`day date primary key`, `cost_usd numeric(12, 6)`) and the atomic `record_llm_spend(p_day, p_cost_usd)` RPC.
- **Before every LLM call**:
  1. `estimateCost(inputChars)` calculates a conservative pre-flight USD estimate deterministically (`ceil(inputChars / 4)` input tokens + `1024` output token buffer using `DEFAULT_LLM_ESTIMATE_PRICING`).
  2. `assertWithinSpendCap(estimatedUsd)` queries today's UTC `llm_spend.cost_usd`. If `today + estimatedUsd > LLM_DAILY_CAP_USD` (default `$2.00/day`), it immediately throws a typed `DailySpendCapError` (`code: 'LLM_DAILY_CAP_EXCEEDED'`, `status: 429`) and the LLM call is **not** made.
- **After every completed LLM call**:
  - `recordLlmSpend(actualCostUsd)` atomically adds the real billed cost (computed from provider token usage via the deterministic cost engine) to today's UTC row.
- **What users see when the daily cap is hit**:
  - The server returns HTTP `429` (`code: 'LLM_DAILY_CAP_EXCEEDED'`).
  - AI-assisted features (such as natural-language workload parsing or optional prose insights) gracefully degrade and display a clear, non-alarmist notice: *"Daily AI quota reached — deterministic cost optimization is still available below, and AI features reset at 00:00 UTC."*
  - Users can still fill out the form, calculate exact savings deterministically, view reports, and optionally sign up for alerts with zero degraded cost math.
