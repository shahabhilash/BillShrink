# BillShrink

BillShrink is a free, zero-database LLM cost optimizer built for engineering leaders, ML teams, and founders running production AI workloads. Everything runs 100% in your browser tab (`sessionStorage`) using deterministic TypeScript math—no API keys, no server storage, and data vanishes the moment you close the tab. Shareable links encode your workload directly in the URL.

- **Deployed URL**: `https://your-deployment.example.com` _(replace after deploy)_

## Quick Start

### 1. Install

```bash
npm install
```

### 2. Optional environment variables

No environment variables are required to run BillShrink locally or in production. You can optionally copy `.env.example` to `.env.local`:

| Variable | Scope | Purpose |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_URL` | Public | Base URL used for sitemap, robots, and metadata |
| `NEXT_PUBLIC_BOOKING_URL` | Public | Optional call-booking URL shown when monthly savings exceed `$1,000` |

### 3. Run locally

```bash
npm run dev
```

Open `http://localhost:3000`.

### 4. Verify

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

### 5. Deploy

Deploy directly to Vercel (or any Next.js 14 host) with zero database or secret setup required.

## Privacy & Ephemeral Storage

- **No database**: zero server-side persistence for workloads, CSV files, or reports.
- **Tab-scoped `sessionStorage`**: drafts and latest results vanish automatically when you close the browser tab.
- **Stateless share links**: `/calculate/results?d=<base64url>` embeds Zod-validated workload lines in the URL and recomputes the report deterministically on open.
- **Local parsing**: both the plain-English rule parser (`src/lib/intake/ruleParser.ts`) and OpenAI/Anthropic usage CSV importer (`src/lib/csv/usage-csv.ts`) run completely in the browser.

## Documentation Map

- `AGENTS.md` — Permanent engineering and UI rules
- `PRICING_SOURCES.md` — Official provider pricing URLs and verification dates
- `MODEL_TIERS.md` — Benchmark/doc references and tier judgment calls
- `LANDING_COPY.md` — Landing page copy
- `TESTS.md` — Test coverage and run commands
- `METRICS.md` — Metric framework draft
- `DEVLOG.md` → `BUILD_LOG.md` — Daily build log skeleton
