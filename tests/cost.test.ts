import { describe, expect, it } from 'vitest';

import { calculateCostUsd, calculateSavingsUsd } from '@/lib/engine';

describe('cost engine', () => {
  it('calculates deterministic token cost in USD', () => {
    const cost = calculateCostUsd(
      { inputTokens: 1_000_000, outputTokens: 500_000 },
      { inputPerMillionUsd: 2.5, outputPerMillionUsd: 10 },
    );

    expect(cost).toBe(7.5);
  });

  it('calculates savings between baseline and candidate', () => {
    expect(calculateSavingsUsd(7.5, 2.25)).toBe(5.25);
  });
});
