import { describe, expect, it } from 'vitest';

import { MAX_INTAKE_CHARS, intakeRequestSchema, parseIntakeLlmOutput } from '@/lib/schemas';

const VALID_LLM_OUTPUT = {
  lines: [
    {
      label: 'Support chatbot',
      provider: 'openai',
      modelId: 'gpt-6.3-astra',
      requestsPerMonth: 120_000,
      avgInputTokens: 2000,
      avgOutputTokens: 350,
      taskType: 'chat',
      qualityRequirement: 'good enough',
      repeatedPrefixPct: 60,
      batchablePct: 0,
      fieldSources: {
        provider: 'stated',
        modelId: 'stated',
        requestsPerMonth: 'stated',
        avgInputTokens: 'stated',
        avgOutputTokens: 'stated',
        taskType: 'stated',
        qualityRequirement: 'inferred',
        repeatedPrefixPct: 'stated',
        batchablePct: 'inferred',
      },
      inferredFields: ['qualityRequirement'],
    },
  ],
};

describe('intake schemas', () => {
  it('accepts valid extracted output and normalizes inferredFields to include all inferred fieldSources', () => {
    const result = parseIntakeLlmOutput(JSON.stringify(VALID_LLM_OUTPUT));

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.lines).toHaveLength(1);
      expect(result.data.lines[0]?.modelId).toBe('gpt-6.3-astra');
      expect(result.data.lines[0]?.inferredFields).toContain('qualityRequirement');
      expect(result.data.lines[0]?.inferredFields).toContain('batchablePct');
    }
  });

  it('rejects malformed or truncated JSON output', () => {
    expect(parseIntakeLlmOutput('{ "lines": [ { "modelId": "gpt-6.3-astra"').ok).toBe(false);
    expect(parseIntakeLlmOutput('Sure! Here are your workloads.').ok).toBe(false);
  });

  it('rejects unknown model IDs, provider mismatches, and out-of-range values', () => {
    expect(
      parseIntakeLlmOutput(
        JSON.stringify({
          lines: [{ ...VALID_LLM_OUTPUT.lines[0], modelId: 'gpt-99-fake' }],
        }),
      ).ok,
    ).toBe(false);

    expect(
      parseIntakeLlmOutput(
        JSON.stringify({
          lines: [
            { ...VALID_LLM_OUTPUT.lines[0], provider: 'anthropic', modelId: 'gpt-6.3-astra' },
          ],
        }),
      ).ok,
    ).toBe(false);

    expect(
      parseIntakeLlmOutput(
        JSON.stringify({
          lines: [{ ...VALID_LLM_OUTPUT.lines[0], repeatedPrefixPct: 150 }],
        }),
      ).ok,
    ).toBe(false);

    expect(
      parseIntakeLlmOutput(
        JSON.stringify({
          lines: [{ ...VALID_LLM_OUTPUT.lines[0], requestsPerMonth: -10 }],
        }),
      ).ok,
    ).toBe(false);
  });

  it('rejects intake descriptions longer than 1000 characters', () => {
    const tooLong = 'a'.repeat(MAX_INTAKE_CHARS + 1);
    expect(intakeRequestSchema.safeParse({ description: tooLong }).success).toBe(false);
    expect(
      intakeRequestSchema.safeParse({ description: 'a'.repeat(MAX_INTAKE_CHARS) }).success,
    ).toBe(true);
  });
});
