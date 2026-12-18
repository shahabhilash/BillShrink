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
   Yes, minimally. When you generate a shareable report, we store the report ID, workload models, volumes, and computed savings so `/r/[id]` links work. Optional lead or price-drop alert emails and company names are stored separately in private tables and are never shown on public report pages. In-progress calculator drafts stay only in your browser `localStorage`.
2. **How accurate is this?**
   All token pricing is sourced from official provider pricing pages (last checked `2026-12-18`) and documented in `PRICING_SOURCES.md`. Estimates use transparent, conservative assumptions: 60% easy-request routing when quality allows, 1 cache write per 5-minute window, and a flat 20% Meterline committed discount on the remaining list cost. Treat results as directional planning numbers and validate with your own traffic evals.
3. **Does BillShrink use an LLM for cost calculations?**
   Never. All pricing and savings math runs deterministically in pure TypeScript. An LLM (Gemini) is only used if you opt into parsing a plain-English description into form fields, and you must review and confirm every extracted field first. The manual calculator works fully with AI turned off.
4. **Are savings ever double-counted across levers?**
   No. Every lever runs sequentially on the remaining cost left by the previous step: (1) Downgrade, (2) Routing, (3) Caching on the final model only, (4) Batch discount, and (5) Meterline committed discount. The sum of all lever savings always equals current cost minus final cost.
5. **Is BillShrink really free?**
   Yes—no sign-up, credit card, or API key is required to run calculations and share reports. BillShrink is powered by Meterline (a fictional committed-capacity sponsor created for this demo).

## Footer

- `BillShrink — Powered by Meterline (fictional)`
- `Privacy: public report links show models, volumes, and savings only—never email addresses or company names.`
- `Pricing last checked: 2026-12-18` (sourced dynamically from `PRICING_LAST_CHECKED` in `src/data/models.ts`)
