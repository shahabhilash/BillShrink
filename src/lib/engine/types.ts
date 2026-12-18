import type { CapabilityTier, Provider, TaskType } from '@/data/models';

export type QualityRequirement = 'must stay frontier' | 'good enough' | 'cheapest that works';

export type ReportVerdict = 'high' | 'medium' | 'low';

export interface WorkloadLine {
  readonly id: string;
  readonly label?: string;
  readonly modelId: string;
  readonly task: TaskType;
  readonly quality: QualityRequirement;
  /** Total monthly API requests for this workload line. */
  readonly requestsPerMonth: number;
  /** Average uncached input tokens per request. */
  readonly avgInputTokens: number;
  /** Average output tokens per request. */
  readonly avgOutputTokens: number;
  /** Share of input tokens that belong to a repeated cacheable prefix (0 to 1). */
  readonly repeatedPrefixShare: number;
  /** Share of requests eligible for asynchronous batch processing (0 to 1). */
  readonly batchableShare: number;
}

export interface LeverSavings {
  readonly downgrade: number;
  readonly routing: number;
  readonly caching: number;
  readonly batch: number;
  readonly meterline: number;
}

export interface ModelAlternative {
  readonly modelId: string;
  readonly name: string;
  readonly provider: Provider;
  readonly tier: CapabilityTier;
  readonly monthlyListCost: number;
  readonly priceDeltaVsRecommended: number;
  readonly tradeoff: string;
}

export interface LineResult {
  readonly id: string;
  readonly label: string;
  readonly currentModelId: string;
  readonly currentModelName: string;
  readonly recommendedModelId: string;
  readonly recommendedModelName: string;
  readonly routedModelId: string | null;
  readonly routedModelName: string | null;
  readonly currentCost: number;
  readonly finalCost: number;
  readonly totalSavings: number;
  readonly leverSavings: LeverSavings;
  readonly alternatives: readonly ModelAlternative[];
  readonly reason: string;
}

export interface ReportTotals {
  readonly monthlyCurrentCost: number;
  readonly monthlyFinalCost: number;
  readonly monthlySavings: number;
  readonly annualCurrentCost: number;
  readonly annualFinalCost: number;
  readonly annualSavings: number;
  readonly leverSavings: LeverSavings;
}

export interface Report {
  readonly lines: readonly LineResult[];
  readonly totals: ReportTotals;
  readonly verdict: ReportVerdict;
}
