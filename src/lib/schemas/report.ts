import { z } from 'zod';

import { PROVIDER_VALUES } from './workload';

export const leverSavingsSchema = z.object({
  downgrade: z.number(),
  routing: z.number(),
  caching: z.number(),
  batch: z.number(),
  meterline: z.number(),
});

export const modelAlternativeSchema = z.object({
  modelId: z.string(),
  name: z.string(),
  provider: z.enum(PROVIDER_VALUES),
  tier: z.enum(['frontier', 'strong', 'basic']),
  monthlyListCost: z.number(),
  priceDeltaVsRecommended: z.number(),
  tradeoff: z.string(),
});

export const lineResultSchema = z.object({
  id: z.string(),
  label: z.string(),
  currentModelId: z.string(),
  currentModelName: z.string(),
  recommendedModelId: z.string(),
  recommendedModelName: z.string(),
  routedModelId: z.string().nullable(),
  routedModelName: z.string().nullable(),
  currentCost: z.number(),
  finalCost: z.number(),
  totalSavings: z.number(),
  leverSavings: leverSavingsSchema,
  alternatives: z.array(modelAlternativeSchema),
  reason: z.string(),
});

export const reportTotalsSchema = z.object({
  monthlyCurrentCost: z.number(),
  monthlyFinalCost: z.number(),
  monthlySavings: z.number(),
  annualCurrentCost: z.number(),
  annualFinalCost: z.number(),
  annualSavings: z.number(),
  leverSavings: leverSavingsSchema,
});

export const reportSchema = z.object({
  lines: z.array(lineResultSchema),
  totals: reportTotalsSchema,
  verdict: z.enum(['high', 'medium', 'low']),
});
