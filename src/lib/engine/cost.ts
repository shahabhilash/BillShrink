export interface TokenPricing {
  inputPerMillionUsd: number;
  outputPerMillionUsd: number;
}

export interface UsageInput {
  inputTokens: number;
  outputTokens: number;
}

export function calculateCostUsd(usage: UsageInput, pricing: TokenPricing): number {
  const inputCost = (usage.inputTokens / 1_000_000) * pricing.inputPerMillionUsd;
  const outputCost = (usage.outputTokens / 1_000_000) * pricing.outputPerMillionUsd;
  return Number((inputCost + outputCost).toFixed(6));
}

export function calculateSavingsUsd(baselineUsd: number, candidateUsd: number): number {
  return Number((baselineUsd - candidateUsd).toFixed(6));
}
