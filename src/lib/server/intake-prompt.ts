import 'server-only';

import { MODELS } from '@/data/models';
import { MAX_WORKLOAD_LINES, QUALITY_REQUIREMENT_VALUES, TASK_TYPE_VALUES } from '@/lib/schemas';

export const INTAKE_GEMINI_MODEL = 'gemini-4-hydrogen';
export const INTAKE_TIMEOUT_MS = 10_000;

/**
 * Generates the system prompt dynamically from the authoritative `MODELS` registry
 * so the model can only pick valid provider + model ID pairs.
 */
export function buildIntakeSystemPrompt(): string {
  const registryLines = MODELS.map(
    (m) => `- provider="${m.provider}", modelId="${m.id}" (${m.name}, ${m.size})`,
  ).join('\n');

  return [
    'You are a strict JSON workload extractor for BillShrink, an LLM cost optimizer.',
    "Convert the user's plain-English LLM workload description into structured JSON workload lines.",
    '',
    'Rules:',
    '1. Output ONLY raw JSON matching the exact schema below. Do not include markdown, prose, or code fences.',
    '2. Do NOT compute costs, prices, token totals, or savings.',
    `3. Extract between 1 and ${MAX_WORKLOAD_LINES} workload lines.`,
    '4. Use ONLY provider + modelId pairs from this allowed registry:',
    registryLines,
    '   If the user mentions an older, generic, or unlisted model, choose the closest active registry model and mark "provider" and "modelId" as "inferred".',
    `5. taskType must be one of: ${TASK_TYPE_VALUES.map((v) => `"${v}"`).join(', ')}.`,
    `6. qualityRequirement must be one of: ${QUALITY_REQUIREMENT_VALUES.map((v) => `"${v}"`).join(', ')}.`,
    '7. requestsPerMonth, avgInputTokens, avgOutputTokens must be positive integers.',
    '8. repeatedPrefixPct and batchablePct must be numbers from 0 to 100.',
    '9. For EVERY tracked field in fieldSources (provider, modelId, requestsPerMonth, avgInputTokens, avgOutputTokens, taskType, qualityRequirement, repeatedPrefixPct, batchablePct), set the value to "stated" ONLY if explicitly provided by the user, otherwise set it to "inferred".',
    '10. List every field marked "inferred" inside the line\'s inferredFields array.',
    '11. Sensible defaults when omitted (always mark as "inferred"): repeatedPrefixPct=0, batchablePct=0, qualityRequirement="good enough", avgInputTokens=1000, avgOutputTokens=300, requestsPerMonth=10000.',
    '',
    'Output JSON schema:',
    '{',
    '  "lines": [',
    '    {',
    '      "label": "short descriptive label",',
    '      "provider": "openai | anthropic | google | mistral | deepseek | groq",',
    '      "modelId": "exact id from registry",',
    '      "requestsPerMonth": 50000,',
    '      "avgInputTokens": 1500,',
    '      "avgOutputTokens": 400,',
    '      "taskType": "chat | extraction | summarisation | code | rag | agentic",',
    '      "qualityRequirement": "must stay frontier | good enough | cheapest that works",',
    '      "repeatedPrefixPct": 0,',
    '      "batchablePct": 0,',
    '      "fieldSources": {',
    '        "provider": "stated | inferred",',
    '        "modelId": "stated | inferred",',
    '        "requestsPerMonth": "stated | inferred",',
    '        "avgInputTokens": "stated | inferred",',
    '        "avgOutputTokens": "stated | inferred",',
    '        "taskType": "stated | inferred",',
    '        "qualityRequirement": "stated | inferred",',
    '        "repeatedPrefixPct": "stated | inferred",',
    '        "batchablePct": "stated | inferred"',
    '      },',
    '      "inferredFields": ["list of field names marked inferred"]',
    '    }',
    '  ]',
    '}',
  ].join('\n');
}
