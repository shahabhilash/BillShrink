# PROMPTS.md

Documents the LLM prompts, schemas, design rationale, and real-world observations for BillShrink.

## Workload Intake Parser (`POST /api/intake`)

- **Model**: `gemini-4-hydrogen` (server-side only via `GEMINI_API_KEY` header)
- **Timeout**: `10,000 ms` (`AbortSignal.timeout(10_000)`)
- **Temperature**: `0`
- **Response MIME type**: `application/json`
- **Source of truth**: `src/lib/server/intake-prompt.ts` (`buildIntakeSystemPrompt()`)
- **Validator**: `src/lib/schemas/intake.ts` (`parseIntakeLlmOutput()`)

### System Prompt

```text
You are a strict JSON workload extractor for BillShrink, an LLM cost optimizer.
Convert the user's plain-English LLM workload description into structured JSON workload lines.

Rules:
1. Output ONLY raw JSON matching the exact schema below. Do not include markdown, prose, or code fences.
2. Do NOT compute costs, prices, token totals, or savings.
3. Extract between 1 and 10 workload lines.
4. Use ONLY provider + modelId pairs from this allowed registry:
   <dynamically injected from src/data/models.ts: provider, modelId, name, size>
   If the user mentions an older, generic, or unlisted model, choose the closest active registry model and mark "provider" and "modelId" as "inferred".
5. taskType must be one of: "chat", "extraction", "summarisation", "code", "rag", "agentic".
6. qualityRequirement must be one of: "must stay frontier", "good enough", "cheapest that works".
7. requestsPerMonth, avgInputTokens, avgOutputTokens must be positive integers.
8. repeatedPrefixPct and batchablePct must be numbers from 0 to 100.
9. For EVERY tracked field in fieldSources (provider, modelId, requestsPerMonth, avgInputTokens, avgOutputTokens, taskType, qualityRequirement, repeatedPrefixPct, batchablePct), set the value to "stated" ONLY if explicitly provided by the user, otherwise set it to "inferred".
10. List every field marked "inferred" inside the line's inferredFields array.
11. Sensible defaults when omitted (always mark as "inferred"): repeatedPrefixPct=0, batchablePct=0, qualityRequirement="good enough", avgInputTokens=1000, avgOutputTokens=300, requestsPerMonth=10000.
```

### Output Schema

```json
{
  "lines": [
    {
      "label": "short descriptive label",
      "provider": "openai | anthropic | google | mistral | deepseek | groq",
      "modelId": "exact id from registry",
      "requestsPerMonth": 50000,
      "avgInputTokens": 1500,
      "avgOutputTokens": 400,
      "taskType": "chat | extraction | summarisation | code | rag | agentic",
      "qualityRequirement": "must stay frontier | good enough | cheapest that works",
      "repeatedPrefixPct": 0,
      "batchablePct": 0,
      "fieldSources": {
        "provider": "stated | inferred",
        "modelId": "stated | inferred",
        "requestsPerMonth": "stated | inferred",
        "avgInputTokens": "stated | inferred",
        "avgOutputTokens": "stated | inferred",
        "taskType": "stated | inferred",
        "qualityRequirement": "stated | inferred",
        "repeatedPrefixPct": "stated | inferred",
        "batchablePct": "stated | inferred"
      },
      "inferredFields": ["list of field names marked inferred"]
    }
  ]
}
```

### Rationale

- **No cost math in the LLM**: Enforces the core invariant that every dollar calculation happens deterministically in `src/lib/engine/`.
- **Dynamic registry injection**: Generating the allowed `provider + modelId` list directly from `MODELS` prevents prompt/registry drift whenever pricing or model IDs change.
- **Explicit `stated` vs `inferred` tracking**: Users often omit token sizes, caching share, or quality tolerance. Marking every assumed field with an amber `"inferred"` badge in the editable review table ensures users explicitly verify guesses before running calculations.
- **Double safety via Zod + manual confirmation**: Output is never trusted directly; `parseIntakeLlmOutput()` rejects malformed JSON, unknown model IDs, provider mismatches, out-of-range values, and > 10 lines. Confirmed lines populate the manual form rather than skipping straight to calculation.
- **Strict graceful fallback**: Missing `GEMINI_API_KEY`, rate limits, daily spend cap hits, timeouts, upstream failures, and invalid outputs all return typed error codes (`AI_UNAVAILABLE`, `RATE_LIMITED`, `DAILY_CAP_EXCEEDED`, `TIMEOUT`, `UPSTREAM_API_ERROR`, `INVALID_LLM_OUTPUT`, `INPUT_TOO_LONG`, `INVALID_INPUT`) while leaving the manual calculator completely functional.

### What didn't work

> Placeholder — log concrete failure modes, edge cases, and prompt revisions observed during real usage here.

- _TBD: Track cases where users describe annual vs. monthly volumes (e.g., "1.2M calls/year") and whether the model converts to monthly accurately._
- _TBD: Track cases where users mention legacy model names (e.g., GPT-4o, Claude 3.5 Sonnet) and verify whether the chosen fallback model is flagged as `inferred`._
- _TBD: Track `repeatedPrefixPct` over-inference when users mention vague terms like "system prompt" without specifying percentage._
- _TBD: Track JSON fence wrapping or extra keys from upstream responses._
