# TESTS.md

## Run Command

```bash
npm test
```

Watch mode:

```bash
npm run test:watch
```

## Test Files

### `tests/cost.test.ts`
- Deterministic token cost calculation (`calculateCostUsd`).
- Baseline vs. candidate savings calculation (`calculateSavingsUsd`).

### `tests/engine.test.ts`
- **Current monthly/annual cost math**: verifies exact token pricing against `MODELS`.
- **Downgrade respects quality tier**: checks `"must stay frontier"` vs `"good enough"` model eligibility and ensures routing is disabled for `"must stay frontier"`.
- **Caching ignored for replaced model**: confirms caching savings are `0` when downgrade replaces a cache-enabled model with one lacking prompt caching.
- **Caching math**: validates real cache read/write pricing using the 1-write-per-5-minute-window approximation (`CACHE_WINDOWS_PER_MONTH`).
- **Batch math**: confirms batch discounts apply strictly to the batchable share of the remaining post-cache cost before the Meterline discount.
- **Routing math**: validates 60% easy-request routing (`ROUTING_EASY_SHARE`) to the smallest model when quality permits.
- **No double-counting invariant**: asserts `sum(leverSavings) === currentCost - finalCost` per line and across report totals, plus alternatives count (≤ 3), non-empty reasons, and `"high"` verdict threshold.
- **Already-efficient setup**: verifies zero optimization savings (`downgrade`, `routing`, `caching`, `batch` all `0`) and `"low"` verdict without inventing savings.
- **Unknown model handling**: ensures `calculate` throws cleanly for an unrecognized `modelId`.

### `tests/schemas.test.ts`
- Validates `workloadFormSchema` (valid payload + percentage-to-share conversion via `toEngineWorkloadLines`).
- Rejects unknown model IDs, provider/model mismatches, out-of-range percentages (0–100), and > 10 workload lines.

### `tests/server-guards.test.ts`
- **`getClientIp`**: verifies `x-forwarded-for`, `x-real-ip`, `cf-connecting-ip`, and `'unknown'` fallback.
- **`rateLimit`**: mocks the atomic Postgres RPC to verify allow/block transitions, hashed non-PII rate limit keys, and fail-closed error handling.
- **`spendGuard`**: verifies deterministic `estimateCost`, allows calls within `LLM_DAILY_CAP_USD`, throws typed `DailySpendCapError` when exceeded, and records actual spend via atomic RPC.

### `tests/intake-schema.test.ts`
- Valid LLM output parsing and `inferredFields` normalization against `fieldSources`.
- Rejects malformed/truncated JSON and plain-text outputs.
- Rejects unknown model IDs, provider/model mismatches, out-of-range percentages, and negative request counts.
- Rejects descriptions exceeding `1000` characters (`INPUT_TOO_LONG`).
- Verifies `POST /api/intake` returns typed `AI_UNAVAILABLE` (`503`) cleanly when `GEMINI_API_KEY` is empty so the manual form stays usable with AI off.

### `tests/public-report.test.ts`
- Proves `toPublicReportPayload()` strictly allowlists public models, volumes, and savings and **never** leaks `email`, `company`, or nested PII fields from raw rows, workloads, or results.

### `tests/leads.test.ts`
- Validates `leadSubmitSchema` (valid payload, invalid email, missing consent, invalid spend band).
- Verifies honeypot detection (`isHoneypotTriggered`).
- Confirms HTML escaping and report URL inclusion in `buildReportEmail()`.

### `tests/csv-import.test.ts`
- Aggregates OpenAI usage CSV rows (including dated snapshot IDs and `input_cached_tokens` prefix share).
- Aggregates Anthropic usage CSV rows (summing `uncached_input_tokens` + `cache_read_input_tokens`).
- Returns clear errors for empty files, missing required headers, invalid numbers, and unrecognized-only models.

### `tests/rule-parser.test.ts`
- Parses shorthand numbers (`40k`, `1.2M`, `200,000`) and converts day/week/night/month frequencies to `requestsPerMonth`.
- Resolves model aliases (`gpt-4`, `claude sonnet`, `claude haiku`, `gemini flash`, `deepseek pro`, `mistral large`) and task keywords (`chat`, `extraction`, `summarisation`, `code`, `rag`, `agentic`).
- Marks omitted token counts and defaults as `"inferred"` (`RULE_PARSER_DEFAULTS`) and scores confidence higher when fields are explicitly stated.
- Returns `null` when no model, volume, or task signals exist so the UI falls back cleanly to the manual form.
