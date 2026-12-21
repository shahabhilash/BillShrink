# LANDING_COPY.md

Exact copy rendered on `src/app/page.tsx`.

## Hero

- **Badge**: `Free · Deterministic math · No signup required`
- **Headline (8 words)**: `Cut your LLM bill without guessing or hype.`
- **Subheadline (21 words)**: `Model your real API workloads against verified provider pricing, apply sequential cost levers with zero double-counting, and get a shareable report.`
- **Primary CTA**: `Start free audit` → `/calculate`
- **Secondary CTA**: `Try one-click demo` → `/calculate?demo=1`

## One-Click Demo Workload

- **Heading**: `Try this example workload`
- **Description**: `One click loads this plain-English description straight into the calculator intake.`
- **Example text** (`src/data/demo.ts`):
  > "We run a customer support chatbot on GPT-6.3 Astra with ~120,000 requests/month, 2,000 input tokens and 350 output tokens on average. About 60% of the prompt is a repeated FAQ system prefix. We also run nightly document summarisation (~15,000 docs/month on Claude Opus 5.5, fully batchable) where good enough quality is fine."
- **Button**: `Load this demo in intake` → `/calculate?demo=1`

## How It Works

1. **Describe or enter workloads**: Add up to 10 API lines manually or paste a plain-English summary. Review every inferred field before anything runs.
2. **Run deterministic cost math**: Every dollar is calculated in pure code from verified provider pricing—never by an LLM—using sequential levers with zero double-counting.
3. **Share a clean savings report**: Get a shareable link with lever breakdown, top 3 model alternatives, and an honest verdict—even when your stack is already lean.

## Social Proof (`Mocked for demo`)

> Placeholder testimonials included for layout demonstration only.

- "Seeing prefix caching calculated strictly after model downgrade stopped us from over-estimating our savings by half." — **Maya R.**, VP Engineering, Northwind Cloud (fictional)
- "Took three minutes to model our support bot and batch summariser. We shared the report link straight into our budget review." — **David K.**, Staff ML Engineer, Contoso Labs (fictional)
- "The calculator actually told us one of our pipelines was already efficient instead of pushing random migrations." — **Priya S.**, CTO, ExampleOps (fictional)

## FAQ

1. **Is my data stored?**
   No. BillShrink has no database and stores nothing on any server. Your workloads and computed report live only inside this browser tab (`sessionStorage`) and vanish the moment you close the tab. Shareable links encode your workload directly in the URL so nothing is saved server-side.
2. **How accurate is this?**
   All token pricing is sourced from official provider pricing pages (last checked `2026-12-18`) and documented in `PRICING_SOURCES.md`. Estimates use transparent, conservative assumptions: 60% easy-request routing when quality allows, 1 cache write per 5-minute window, and a flat 20% Meterline committed discount on the remaining list cost. Treat results as directional planning numbers and validate with your own traffic evals.
3. **Does BillShrink use an LLM for cost calculations?**
   Never. All parsing, CSV aggregation, and cost math run deterministically in your browser in pure TypeScript—no API key, LLM call, or server upload is required.
4. **Are savings ever double-counted across levers?**
   No. Every lever runs sequentially on the remaining cost left by the previous step: (1) Downgrade, (2) Routing, (3) Caching on the final model only, (4) Batch discount, and (5) Meterline committed discount. The sum of all lever savings always equals current cost minus final cost.
5. **Is BillShrink really free?**
   Yes—no sign-up, credit card, or API key is required to run calculations and share reports. BillShrink is powered by Meterline (a fictional committed-capacity sponsor created for this demo).

## Footer

- `BillShrink — Powered by Meterline (fictional)`
- `Privacy: zero database — your workloads live only in this tab and vanish when you close it. Shareable links encode workloads directly in the URL.`
- `Pricing last checked: 2026-12-18` (sourced dynamically from `PRICING_LAST_CHECKED` in `src/data/models.ts`)
