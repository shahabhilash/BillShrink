# BillShrink

BillShrink is a free LLM cost optimizer built for engineering leaders, ML teams, and founders running production AI workloads across multiple providers. It models real monthly traffic against verified token pricing using deterministic TypeScript math—never an LLM—applying five sequential levers with zero double-counting and producing a clean, shareable optimization report.

- **Deployed URL**: `https://your-deployment.example.com` _(replace after deploy)_

## Screenshots & Demo

- **Screenshot**: `![BillShrink calculator and report](./docs/screenshot-placeholder.png)` _(add screenshot)_
- **Demo video**: `https://your-demo-video.example.com` _(add 60–90s walkthrough)_

## Quick Start

### 1. Install

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and fill in values as needed:

```bash
cp .env.example .env.local
```

| Variable | Scope | Purpose |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_URL` | Public | Base URL used for OG images, sitemap, robots, and email links |
| `NEXT_PUBLIC_BOOKING_URL` | Public | Optional call-booking URL shown when monthly savings exceed `$1,000` |
| `SUPABASE_URL` | Server | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Server | Service-role key (bypasses RLS; never exposed to the client) |
| `GEMINI_API_KEY` | Server | Optional Gemini API key for plain-English intake; leave empty to disable AI cleanly |
| `RESEND_API_KEY` | Server | Optional Resend API key for report emails |
| `RESEND_FROM` | Server | Verified sender email address for Resend |
| `LLM_DAILY_CAP_USD` | Server | Hard daily UTC cap for LLM intake calls (default: `2`) |
| `IP_RATE_LIMIT_PER_MIN` | Server | Per-IP fixed-window request cap per minute per bucket (default: `5`) |

Apply the Supabase schema (`supabase/migrations/001_init.sql`) to your project before testing report persistence, rate limits, spend tracking, leads, or alerts.

### 3. Run locally

```bash
npm run dev
```

Open `http://localhost:3000`. The manual calculator at `/calculate` works even with `GEMINI_API_KEY` left empty.

### 4. Verify

```bash
npm run lint
npm run typecheck
npm test
```

### 5. Deploy

Deploy to Vercel (or any Node.js host supporting Next.js 14 App Router), set the environment variables from `.env.example`, and ensure `supabase/migrations/001_init.sql` has been executed on the target database.

## Decisions

Five concrete trade-offs present in this codebase:

1. **Deterministic pure TypeScript cost engine vs. LLM-generated estimates**: All pricing and savings math lives in `src/lib/engine/calculate.ts`, guaranteeing reproducible, zero-double-count numbers and fast unit tests. *Trade-off*: pricing lives in a static registry (`src/data/models.ts`) that must be re-checked manually against official provider pages (`PRICING_SOURCES.md`).
2. **RLS enabled with zero public policies + service-role-only access**: Every Supabase table denies direct anonymous/client access completely, eliminating client-side policy bugs and preventing accidental leaks of `leads` or `alert_signups`. *Trade-off*: every database read and write must go through Next.js API routes or Server Components.
3. **Optional AI intake with per-route env checks**: `POST /api/intake` checks `process.env.GEMINI_API_KEY` directly and returns `503 AI_UNAVAILABLE` if unset, and `POST /api/leads` degrades cleanly when Resend isn't configured—keeping the core calculator and report saving usable with AI/email turned off. *Trade-off*: optional routes read `process.env` per request instead of enforcing a single strict `getServerEnv()` startup gate.
4. **Native HTML `<select>` / `<details>` + lazy-loaded Recharts with data table fallback**: Provider-grouped `<select>` dropdowns and `<details>` collapsibles deliver full keyboard and screen-reader accessibility with tiny JS bundles, while Recharts loads lazily via `next/dynamic(..., { ssr: false })`. *Trade-off*: less bespoke visual styling than heavyweight combobox/accordion libraries.
5. **Conservative pricing and assumption baselines**: DeepSeek uses peak rates (2× off-peak), OpenAI/Anthropic use shortest paid cache-write TTLs, unverified preview discounts are stored as `null`, and routing assumes 60% easy requests with 1 cache write per 5-minute window. *Trade-off*: the engine may understate theoretical best-case savings compared to off-peak scheduling or custom enterprise contracts.

## Documentation Map

- `AGENTS.md` — Permanent engineering rules
- `ARCHITECTURE.md` — System diagram, data flow, abuse protection, scaling notes
- `PRICING_SOURCES.md` — Official pricing URLs, check date, and `UNVERIFIED` flags
- `MODEL_TIERS.md` — Benchmark/doc references and tier judgment calls
- `PROMPTS.md` — Gemini intake prompt, output schema, and rationale
- `LANDING_COPY.md` — Landing page copy
- `TESTS.md` — Test coverage and run commands
- `METRICS.md` — North Star, input metrics, instrumentation, and pivot threshold
- `DEVLOG.md` → `BUILD_LOG.md` — Daily build log skeleton
