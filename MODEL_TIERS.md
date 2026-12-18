# MODEL_TIERS.md

Capability tier placements (`frontier` | `strong` | `basic`) per task type (`chat`, `extraction`, `summarisation`, `code`, `rag`, `agentic`) for `src/data/models.ts`, reviewed on **2026-12-18**.

## Sources by Model

| Model | Tiers (`chat / extraction / summarisation / code / rag / agentic`) | Reference / Leaderboard / Doc Link |
| :--- | :--- | :--- |
| `gpt-6.3-astra` | `frontier / frontier / frontier / frontier / frontier / frontier` | Artificial Analysis Intelligence Index (https://artificialanalysis.ai), LiveBench 2.0 (https://livebench.ai), OpenAI pricing/docs (https://openai.com/api/pricing) |
| `gpt-6.2-sol` | `strong / strong / strong / strong / strong / strong` | Artificial Analysis Intelligence Index (https://artificialanalysis.ai), OpenAI docs (https://developers.openai.com) |
| `gpt-6-luna` | `basic / basic / basic / basic / basic / basic` | Artificial Analysis Intelligence Index (https://artificialanalysis.ai), OpenAI docs (https://openai.com/api/pricing) |
| `claude-opus-5-5` | `frontier / frontier / frontier / frontier / frontier / frontier` | Artificial Analysis Intelligence Index (https://artificialanalysis.ai), LiveBench 2.0 (https://livebench.ai), LMArena (https://lmarena.ai), Anthropic docs (https://platform.claude.com/docs) |
| `claude-sonnet-5-5` | `strong / strong / strong / frontier / strong / strong` | Artificial Analysis Intelligence Index (https://artificialanalysis.ai), Anthropic docs (https://platform.claude.com/docs) |
| `claude-haiku-5-5` | `basic / strong / basic / basic / basic / basic` | Anthropic docs (https://platform.claude.com/docs) |
| `gemini-4-carbon` | `frontier / frontier / frontier / frontier / frontier / frontier` | LMArena (https://lmarena.ai), LiveBench 2.0 (https://livebench.ai), Gemini API docs (https://ai.google.dev/gemini-api/docs/pricing) |
| `gemini-4-hydrogen` | `strong / strong / strong / strong / strong / strong` | Artificial Analysis Intelligence Index (https://artificialanalysis.ai), Gemini API docs (https://ai.google.dev/gemini-api/docs/pricing) |
| `gemini-3.5-flash-lite` | `basic / basic / basic / basic / basic / basic` | Gemini API docs (https://ai.google.dev/gemini-api/docs/pricing) |
| `mistral-large-4-0` | `strong / frontier / strong / frontier / strong / strong` | Mistral docs & release cards (https://docs.mistral.ai) — 48% AA Coding Agent Index (https://artificialanalysis.ai) |
| `mistral-small-4-0-26-03` | `strong / strong / strong / strong / strong / basic` | Mistral docs (https://docs.mistral.ai) |
| `ministral-3b-2512` | `basic / basic / basic / basic / basic / basic` | Mistral docs (https://docs.mistral.ai) |
| `deepseek-v4-pro` | `strong / frontier / strong / frontier / strong / strong` | LiveBench 2.0 (https://livebench.ai), DeepSeek API docs (https://api-docs.deepseek.com) |
| `deepseek-flash` | `strong / strong / strong / strong / strong / basic` | LiveBench 2.0 (https://livebench.ai), DeepSeek API docs (https://api-docs.deepseek.com) |
| `qwen/qwen3.8-27b` | `strong / strong / strong / strong / basic / basic` | **UNVERIFIED** — Groq Console preview listing (https://console.groq.com); insufficient independent task-level leaderboard data |
| `openai/gpt-oss-120b` | `strong / strong / strong / strong / basic / basic` | **UNVERIFIED** — Groq pricing/model listing (https://groq.com/pricing); insufficient independent task-level leaderboard data |
| `openai/gpt-oss-20b` | `basic / basic / basic / basic / basic / basic` | **UNVERIFIED** — Groq pricing/model listing (https://groq.com/pricing) |

## Judgment Calls

1. **Anthropic lineup (`Opus 5.5` vs `Fable 5.2`)**: Anthropic offers `Claude Fable 5.2` ($8/$40) above `Claude Opus 5.5` ($4/$20). We selected `Opus 5.5 / Sonnet 5.5 / Haiku 5.5` as the standard flagship/mid/smallest progression because Fable is a specialized ultra-tier reasoning SKU. If the optimizer should target Fable for maximum capability regardless of price, add it as a 4th Anthropic entry.
2. **`claude-sonnet-5-5` rated `frontier` for `code`**: Priced as mid-tier ($2/$10), but positioned alongside frontier models on coding agent benchmarks (Terminal-Bench / FrontierCode). Kept `strong` across other tasks.
3. **`claude-haiku-5-5` rated `strong` for `extraction`**: Anthropic explicitly positions Haiku 5.5 with configurable reasoning effort for high-speed extraction and structured subagent tasks; kept `basic` on all other task types.
4. **`mistral-large-4-0` and `deepseek-v4-pro` rated `frontier` for `code` and `extraction`, `strong` elsewhere**: Both lead open-weight coding benchmarks (e.g., FrontierCode, Terminal-Bench, LiveBench 2.0) while trailing top closed-source models (GPT-6.3 Astra, Claude Opus 5.5, Gemini 4 Carbon) on broad multi-step agentic and blind human preference evaluations.
5. **Conservative `basic` agentic ratings for smaller/mid open models**: `mistral-small-4-0-26-03`, `deepseek-flash`, `qwen/qwen3.8-27b`, and `openai/gpt-oss-120b` are marked `basic` for `agentic` (and `rag` where unverified on Groq) to prevent an automated cost optimizer from over-recommending them on brittle long-horizon workflows without task-specific evals.
6. **DeepSeek has 2 active API models**: `api-docs.deepseek.com` currently exposes only `deepseek-v4-pro` and `deepseek-flash`. No artificial 3rd model was invented.
7. **Open-weight provider selection (Groq)**: Meta Llama models transitioned to Enterprise / Contact Sales on Groq (and were delisted from standard public serverless on Together AI). Rather than inventing prices, we used Groq's publicly priced open-weight models (`qwen/qwen3.8-27b`, `openai/gpt-oss-120b`, `openai/gpt-oss-20b`), noting the mixed families (`Qwen` + `GPT-OSS`) and flagging their task-level tiers as **UNVERIFIED** pending dedicated evals.
8. **Conservative pricing baselines**:
   - DeepSeek uses **peak** rates (2× off-peak) so savings estimates never under-estimate worst-case bills.
   - OpenAI and Anthropic use short-context rates and shortest paid cache write TTLs (30m / 5m).
   - Mistral Large 4 uses the `$0.70 / $2.10` rate visible in official `docs.mistral.ai` results, with the `$1.36 / $4.18` list-price discrepancy flagged as **UNVERIFIED** in `PRICING_SOURCES.md`.
