import { describe, expect, it } from 'vitest';

import { MAX_WORKLOAD_LINES, toEngineWorkloadLines, workloadFormSchema } from '@/lib/schemas';

const validLine = {
  id: 'w1',
  label: 'Support bot',
  provider: 'openai' as const,
  modelId: 'gpt-6.3-astra',
  requestsPerMonth: 10_000,
  avgInputTokens: 1200,
  avgOutputTokens: 300,
  taskType: 'chat' as const,
  qualityRequirement: 'good enough' as const,
  repeatedPrefixPct: 40,
  batchablePct: 25,
};

describe('workloadFormSchema', () => {
  it('accepts a valid workload payload and converts percentages to shares', () => {
    const parsed = workloadFormSchema.parse({ lines: [validLine] });
    const engineLines = toEngineWorkloadLines(parsed.lines);

    expect(engineLines[0]?.repeatedPrefixShare).toBe(0.4);
    expect(engineLines[0]?.batchableShare).toBe(0.25);
  });

  it('rejects an unknown model ID', () => {
    const result = workloadFormSchema.safeParse({
      lines: [{ ...validLine, modelId: 'does-not-exist' }],
    });

    expect(result.success).toBe(false);
  });

  it('rejects a provider/model mismatch', () => {
    const result = workloadFormSchema.safeParse({
      lines: [{ ...validLine, provider: 'anthropic', modelId: 'gpt-6.3-astra' }],
    });

    expect(result.success).toBe(false);
  });

  it('rejects out-of-range percentages', () => {
    expect(
      workloadFormSchema.safeParse({
        lines: [{ ...validLine, repeatedPrefixPct: 120 }],
      }).success,
    ).toBe(false);

    expect(
      workloadFormSchema.safeParse({
        lines: [{ ...validLine, batchablePct: -5 }],
      }).success,
    ).toBe(false);
  });

  it('enforces max 10 lines', () => {
    const lines = Array.from({ length: MAX_WORKLOAD_LINES + 1 }, (_, i) => ({
      ...validLine,
      id: `w-${i}`,
    }));

    expect(workloadFormSchema.safeParse({ lines }).success).toBe(false);
  });
});
