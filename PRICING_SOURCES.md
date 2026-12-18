# PRICING_SOURCES.md

All prices are USD per 1M tokens, checked against official provider documentation via web search on **2026-12-18**. Items requiring manual re-check are marked **UNVERIFIED**.

## OpenAI

- GPT-6.3 Astra (`gpt-6.3-astra`): input $8.00 / output $40.00 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-18
  - Cache read: $0.40 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-18
  - Cache write (30m TTL): $10.00 per 1M tokens (12h TTL: $20.00 per 1M tokens) — https://developers.openai.com — checked 2026-12-18
  - Batch API discount: 50% off standard rates (background flexible windows: 30% off 2h, 40% off 8h) — https://openai.com/api/pricing — checked 2026-12-18
  - Long-context note: requests > 272K input tokens move to long-context pricing ($16.00 input / $60.00 output / $0.80 cache read / $20.00 30m write / $40.00 12h write).
- GPT-6.2 Sol (`gpt-6.2-sol`): input $2.00 / output $10.00 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-18
  - Cache read: $0.10 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-18
  - Cache write (30m TTL): $2.50 per 1M tokens (12h TTL: $5.00 per 1M tokens) — https://developers.openai.com — checked 2026-12-18
  - Batch API discount: 50% off standard rates — https://openai.com/api/pricing — checked 2026-12-18
  - Long-context note: > 272K input tokens ($4.00 input / $15.00 output / $0.20 cache read / $5.00 30m write / $10.00 12h write).
- GPT-6 Luna (`gpt-6-luna`): input $0.10 / output $0.50 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-18
  - Cache read: $0.01 per 1M tokens — https://openai.com/api/pricing — checked 2026-12-18
  - Cache write (30m TTL): $0.125 per 1M tokens (12h TTL: $0.25 per 1M tokens; note one snippet showed `$0.1255` — **UNVERIFIED** exact 4th decimal, stored as `0.125` = 1.25× $0.10) — https://developers.openai.com — checked 2026-12-18
  - Batch API discount: 50% off standard rates — https://openai.com/api/pricing — checked 2026-12-18
  - Long-context note: > 272K input tokens ($0.20 input / $0.75 output / $0.02 cache read / $0.25 30m write / $0.50 12h write).

## Anthropic

- Claude Opus 5.5 (`claude-opus-5-5`): input $4.00 / output $20.00 per 1M tokens — https://platform.claude.com/docs — checked 2026-12-18
  - Cache read: $0.20 per 1M tokens (0.05× base input) — https://platform.claude.com/docs — checked 2026-12-18
  - Cache write (5m TTL): $5.00 per 1M tokens (1.25× base input; 1h TTL: $8.00 / 2× base input) — https://platform.claude.com/docs — checked 2026-12-18
  - Batch API discount: 50% off (stacks with prompt caching) — https://platform.claude.com/docs — checked 2026-12-18
- Claude Sonnet 5.5 (`claude-sonnet-5-5`): input $2.00 / output $10.00 per 1M tokens — https://platform.claude.com/docs — checked 2026-12-18
  - Cache read: $0.10 per 1M tokens (0.05× base input) — https://platform.claude.com/docs — checked 2026-12-18
  - Cache write (5m TTL): $2.50 per 1M tokens (1.25× base input; 1h TTL: $4.00 / 2× base input) — https://platform.claude.com/docs — checked 2026-12-18
  - Batch API discount: 50% off (stacks with prompt caching) — https://platform.claude.com/docs — checked 2026-12-18
- Claude Haiku 5.5 (`claude-haiku-5-5`, prompts ≤ 100K tokens): input $0.10 / output $0.50 per 1M tokens — https://platform.claude.com/docs — checked 2026-12-18
  - Cache read: $0.01 per 1M tokens (0.1× base input) — https://platform.claude.com/docs — checked 2026-12-18
  - Cache write (5m TTL): $0.125 per 1M tokens (1.25× base input; 1h TTL: $0.20 / 2× base input) — https://platform.claude.com/docs — checked 2026-12-18
  - Batch API discount: 50% off (stacks with prompt caching) — https://platform.claude.com/docs — checked 2026-12-18
  - Long-context note: prompts > 100K tokens are $0.50 input / $2.50 output / $0.05 cache read / $0.625 5m write / $1.00 1h write.
- Note: Anthropic also offers Claude Fable 5.2 ($8.00 input / $40.00 output / $0.20 cache read / $10.00 5m write) above Opus 5.5; excluded from the 3-model per-provider lineup (see `MODEL_TIERS.md`).

## Google Gemini

- Gemini 4 Carbon (`gemini-4-carbon`): input $4.00 / output $20.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
  - Cache read: $0.20 per 1M tokens (95% discount, implicit caching only) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
  - Cache write: none currently (`null`); Google announced 1.25× base input cache write surcharge effective 2027-01-12 for Gemini 4 models — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
  - Batch API discount: 50% off standard rates — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
  - Regional note: non-global/regional Cloud endpoints are ~10% higher ($4.40 / $22.00 / $0.22).
- Gemini 4 Hydrogen (`gemini-4-hydrogen`): input $1.50 / output $7.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
  - Cache read: $0.075 per 1M tokens (95% discount, implicit caching only) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
  - Cache write: none currently (`null`); 1.25× cache write surcharge announced effective 2027-01-12 — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
  - Batch API discount: 50% off standard rates (**UNVERIFIED** model-specific row; based on Google's general Batch API 50% policy) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
- Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`): input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
  - Cache read: $0.03 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
  - Cache write: none per-write (`null`); explicit context caching storage fee is $1.00 per 1M tokens per hour — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-18
  - Batch API discount: 50% off standard rates (**UNVERIFIED** model-specific row; based on Google's general Batch API 50% policy; note a separate Vertex snippet conflicted at `$0.30 / $0.30` — verify manually on `ai.google.dev/gemini-api/docs/pricing`) — checked 2026-12-18

## Mistral

- Mistral Large 4 (`mistral-large-4-0`): input $0.70 / output $2.10 per 1M tokens (**UNVERIFIED** preview vs. list discrepancy: official docs snippet shows $0.70 / $2.10 while other references show $1.36 / $4.18 list price) — https://docs.mistral.ai — checked 2026-12-18
  - Cache read: $0.07 per 1M tokens (preview; $0.14 list price cited elsewhere — **UNVERIFIED**) — https://docs.mistral.ai — checked 2026-12-18
  - Cache write: not separately listed (`null`) — https://docs.mistral.ai — checked 2026-12-18
  - Batch API discount: 50% off standard rates — https://docs.mistral.ai — checked 2026-12-18
  - Regional note: EU/US regional endpoints add ~10%.
- Mistral Small 4 (`mistral-small-4-0-26-03`): input $0.15 / output $0.60 per 1M tokens — https://docs.mistral.ai — checked 2026-12-18
  - Cache read: not listed / `—` (`null`; **UNVERIFIED** whether prompt caching is offered) — https://docs.mistral.ai — checked 2026-12-18
  - Cache write: not listed (`null`) — https://docs.mistral.ai — checked 2026-12-18
  - Batch API discount: 50% off standard rates — https://docs.mistral.ai — checked 2026-12-18
- Ministral 3 (3B) (`ministral-3b-2512`): input $0.10 / output $0.10 per 1M tokens — https://docs.mistral.ai — checked 2026-12-18
  - Cache read: not listed / `—` (`null`; **UNVERIFIED** whether prompt caching is offered) — https://docs.mistral.ai — checked 2026-12-18
  - Cache write: not listed (`null`) — https://docs.mistral.ai — checked 2026-12-18
  - Batch API discount: 50% off standard rates — https://docs.mistral.ai — checked 2026-12-18

## DeepSeek

*(Note: DeepSeek officially offers only **2** active first-party API models on `api-docs.deepseek.com` — no 3rd smaller tier exists publicly (**UNVERIFIED** if a private/legacy tier remains active). Peak rates are stored in `src/data/models.ts` as the conservative baseline.)*

- DeepSeek-V4-Pro (`deepseek-v4-pro`): input $1.32 (peak) / output $3.96 (peak) per 1M tokens (off-peak: input $0.66 / output $1.98) — https://api-docs.deepseek.com — checked 2026-12-18
  - Cache read (hit): $0.044 (peak) / $0.022 (off-peak) per 1M tokens — https://api-docs.deepseek.com — checked 2026-12-18
  - Cache write: automatic prefix caching, no separate write fee (`null`) — https://api-docs.deepseek.com — checked 2026-12-18
  - Batch API discount: none (`null`); DeepSeek instead offers 50% off-peak pricing outside 01:00–04:00 & 06:00–10:00 UTC Mon–Fri (weekends and Chinese public holidays are fully off-peak) — https://api-docs.deepseek.com — checked 2026-12-18
- DeepSeek-V4.1-Flash (`deepseek-flash`): input $0.30 (peak) / output $1.20 (peak) per 1M tokens (off-peak: input $0.15 / output $0.60) — https://api-docs.deepseek.com — checked 2026-12-18
  - Cache read (hit): $0.006 (peak) / $0.003 (off-peak) per 1M tokens — https://api-docs.deepseek.com — checked 2026-12-18
  - Cache write: automatic prefix caching, no separate write fee (`null`) — https://api-docs.deepseek.com — checked 2026-12-18
  - Batch API discount: none (`null`); 50% off-peak time-based discount applies — https://api-docs.deepseek.com — checked 2026-12-18

## Open-Weight Models on Groq

*(Meta Llama models on Groq moved to Enterprise / Contact Sales pricing with no public per-token rate, so Groq's publicly priced open-weight models are listed below.)*

- Qwen 3.8 27B (`qwen/qwen3.8-27b`, preview): input $0.80 / output $4.00 per 1M tokens — https://console.groq.com — checked 2026-12-18
  - Cache read: not offered / not listed (`null`; **UNVERIFIED** for preview model) — https://console.groq.com — checked 2026-12-18
  - Cache write: none (`null`) — https://console.groq.com — checked 2026-12-18
  - Batch API discount: **UNVERIFIED** for preview model (`null` stored conservatively) — https://console.groq.com — checked 2026-12-18
- GPT-OSS 120B (`openai/gpt-oss-120b`): input $0.33 / output $0.71 per 1M tokens (**UNVERIFIED** tier discrepancy: older/third-party references cite $0.15 / $0.60; `groq.com` snippet shows $0.33 / $0.71) — https://groq.com/pricing — checked 2026-12-18
  - Cache read: $0.17 per 1M tokens (2h inactivity expiry) — https://groq.com/pricing — checked 2026-12-18
  - Cache write: no extra fee (`null`) — https://groq.com/pricing — checked 2026-12-18
  - Batch API discount: 50% off (does not stack with prompt caching) — https://groq.com/pricing — checked 2026-12-18
- GPT-OSS 20B (`openai/gpt-oss-20b`): input $0.17 / output $0.36 per 1M tokens (**UNVERIFIED** tier discrepancy: older/third-party references cite $0.075 / $0.30; `groq.com` snippet shows $0.17 / $0.36) — https://groq.com/pricing — checked 2026-12-18
  - Cache read: $0.09 per 1M tokens (2h inactivity expiry) — https://groq.com/pricing — checked 2026-12-18
  - Cache write: no extra fee (`null`) — https://groq.com/pricing — checked 2026-12-18
  - Batch API discount: 50% off (does not stack with prompt caching) — https://groq.com/pricing — checked 2026-12-18
