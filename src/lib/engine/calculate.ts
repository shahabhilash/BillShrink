import { MODELS, type CapabilityTier, type ModelPricing, type TaskType } from '@/data/models';

import {
  CACHE_WINDOWS_PER_MONTH,
  HIGH_VERDICT_MONTHLY_SAVINGS_USD,
  LOW_VERDICT_MONTHLY_SAVINGS_USD,
  METERLINE_COMMITTED_DISCOUNT,
  MONTHS_PER_YEAR,
  ROUTING_EASY_SHARE,
  ROUTING_HARD_SHARE,
  TOKENS_PER_MILLION,
} from './constants';
import type {
  LeverSavings,
  LineResult,
  ModelAlternative,
  QualityRequirement,
  Report,
  ReportTotals,
  ReportVerdict,
  WorkloadLine,
} from './types';

interface TrafficSlice {
  readonly model: ModelPricing;
  readonly requestsPerMonth: number;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly listCost: number;
}

const TIER_RANK: Readonly<Record<CapabilityTier, number>> = {
  basic: 0,
  strong: 1,
  frontier: 2,
};

function roundUsd(value: number): number {
  return Number(value.toFixed(6));
}

function clampUnit(value: number): number {
  if (!Number.isFinite(value) || value <= 0) {
    return 0;
  }
  if (value >= 1) {
    return 1;
  }
  return value;
}

function minTierRank(quality: QualityRequirement): number {
  switch (quality) {
    case 'must stay frontier':
      return TIER_RANK.frontier;
    case 'good enough':
      return TIER_RANK.strong;
    case 'cheapest that works':
      return TIER_RANK.basic;
  }
}

function listCostUsd(model: ModelPricing, inputTokens: number, outputTokens: number): number {
  const inputCost = (inputTokens / TOKENS_PER_MILLION) * model.inputPer1M;
  const outputCost = (outputTokens / TOKENS_PER_MILLION) * model.outputPer1M;
  return inputCost + outputCost;
}

function findCheapestModel(
  candidates: readonly ModelPricing[],
  inputTokens: number,
  outputTokens: number,
  preferId?: string,
): ModelPricing | undefined {
  let best: ModelPricing | undefined;
  let bestCost = Number.POSITIVE_INFINITY;

  for (const candidate of candidates) {
    const cost = listCostUsd(candidate, inputTokens, outputTokens);
    const isCheaper = cost < bestCost - 1e-12;
    const isPreferredTie =
      Math.abs(cost - bestCost) <= 1e-12 && preferId !== undefined && candidate.id === preferId;
    const isStableTie =
      Math.abs(cost - bestCost) <= 1e-12 &&
      best !== undefined &&
      best.id !== preferId &&
      candidate.id !== preferId &&
      (candidate.inputPer1M < best.inputPer1M ||
        (candidate.inputPer1M === best.inputPer1M && candidate.id < best.id));

    if (isCheaper || isPreferredTie || isStableTie) {
      best = candidate;
      bestCost = cost;
    }
  }

  return best;
}

function calculateSliceCachingSavings(slice: TrafficSlice, repeatedPrefixShare: number): number {
  if (repeatedPrefixShare <= 0 || slice.requestsPerMonth <= 0 || slice.inputTokens <= 0) {
    return 0;
  }
  const cacheReadRate = slice.model.cacheReadPer1M;
  if (cacheReadRate === null) {
    return 0;
  }

  const repeatedTokensTotal = slice.inputTokens * repeatedPrefixShare;
  const repeatedTokensPerRequest = repeatedTokensTotal / slice.requestsPerMonth;
  const writeCount = Math.min(slice.requestsPerMonth, CACHE_WINDOWS_PER_MONTH);
  const writtenTokens = writeCount * repeatedTokensPerRequest;
  const readTokens = Math.max(0, repeatedTokensTotal - writtenTokens);

  const writeRate = slice.model.cacheWritePer1M ?? slice.model.inputPer1M;
  const uncachedCost = (repeatedTokensTotal / TOKENS_PER_MILLION) * slice.model.inputPer1M;
  const cachedCost =
    (writtenTokens / TOKENS_PER_MILLION) * writeRate +
    (readTokens / TOKENS_PER_MILLION) * cacheReadRate;

  return Math.max(0, uncachedCost - cachedCost);
}

function buildTradeoff(
  alt: ModelPricing,
  recommended: ModelPricing,
  task: TaskType,
  priceDelta: number,
): string {
  const parts: string[] = [];
  const altTier = alt.tiers[task];
  const recTier = recommended.tiers[task];

  if (altTier !== recTier) {
    parts.push(`${altTier} tier vs ${recTier}`);
  } else {
    parts.push(`Same ${altTier} tier`);
  }

  if (priceDelta > 0) {
    parts.push(`+$${priceDelta.toFixed(2)}/mo list`);
  } else if (priceDelta < 0) {
    parts.push(`-$${Math.abs(priceDelta).toFixed(2)}/mo list`);
  } else {
    parts.push('same list cost');
  }

  if (alt.cacheReadPer1M !== null && recommended.cacheReadPer1M === null) {
    parts.push('adds prompt caching');
  } else if (alt.cacheReadPer1M === null && recommended.cacheReadPer1M !== null) {
    parts.push('no prompt caching');
  }

  if (alt.batchDiscount !== null && recommended.batchDiscount === null) {
    parts.push(`adds ${Math.round(alt.batchDiscount * 100)}% batch discount`);
  } else if (alt.batchDiscount === null && recommended.batchDiscount !== null) {
    parts.push('no batch API discount');
  }

  return parts.join('; ');
}

function buildAlternatives(
  eligible: readonly ModelPricing[],
  recommended: ModelPricing,
  task: TaskType,
  inputTokens: number,
  outputTokens: number,
): readonly ModelAlternative[] {
  const recListCost = listCostUsd(recommended, inputTokens, outputTokens);

  return eligible
    .filter((model) => model.id !== recommended.id)
    .map((model) => {
      const monthlyListCost = roundUsd(listCostUsd(model, inputTokens, outputTokens));
      const priceDeltaVsRecommended = roundUsd(monthlyListCost - roundUsd(recListCost));
      return {
        modelId: model.id,
        name: model.name,
        provider: model.provider,
        tier: model.tiers[task],
        monthlyListCost,
        priceDeltaVsRecommended,
        tradeoff: buildTradeoff(model, recommended, task, priceDeltaVsRecommended),
      };
    })
    .sort((a, b) => a.monthlyListCost - b.monthlyListCost || a.modelId.localeCompare(b.modelId))
    .slice(0, 3);
}

function buildReason(
  currentModel: ModelPricing,
  recommendedModel: ModelPricing,
  routedModel: ModelPricing | null,
  savings: LeverSavings,
  quality: QualityRequirement,
): string {
  const actions: string[] = [];

  if (recommendedModel.id !== currentModel.id && savings.downgrade > 0) {
    actions.push(`switching from ${currentModel.name} to ${recommendedModel.name}`);
  }
  if (routedModel !== null && savings.routing > 0) {
    actions.push(
      `routing ${Math.round(ROUTING_EASY_SHARE * 100)}% of easy requests to ${routedModel.name}`,
    );
  }
  if (savings.caching > 0) {
    actions.push('enabling prefix caching');
  }
  if (savings.batch > 0) {
    actions.push('moving batchable traffic to the Batch API');
  }

  if (actions.length === 0) {
    return `${currentModel.name} is already the lowest-cost eligible model for "${quality}" with no additional caching or batch savings; only the 20% Meterline committed discount applies.`;
  }

  return `Lower spend by ${actions.join(', ')}, then apply the 20% Meterline committed discount.`;
}

function calculateLine(line: WorkloadLine, catalog: readonly ModelPricing[]): LineResult {
  const currentModel = catalog.find((m) => m.id === line.modelId);
  if (!currentModel) {
    throw new Error(`Unknown model ID: "${line.modelId}"`);
  }

  const requests = Math.max(0, line.requestsPerMonth);
  const avgIn = Math.max(0, line.avgInputTokens);
  const avgOut = Math.max(0, line.avgOutputTokens);
  const repeatedPrefixShare = clampUnit(line.repeatedPrefixShare);
  const batchableShare = clampUnit(line.batchableShare);

  const inputTokens = requests * avgIn;
  const outputTokens = requests * avgOut;

  const currentCost = roundUsd(listCostUsd(currentModel, inputTokens, outputTokens));

  const requiredRank = minTierRank(line.quality);
  const eligible = catalog.filter((m) => TIER_RANK[m.tiers[line.task]] >= requiredRank);

  // 1) Downgrade: cheapest eligible model meeting the quality requirement.
  const cheapestEligible = findCheapestModel(eligible, inputTokens, outputTokens, currentModel.id);
  const cheapestEligibleCost =
    cheapestEligible !== undefined
      ? listCostUsd(cheapestEligible, inputTokens, outputTokens)
      : currentCost;

  const shouldDowngrade =
    cheapestEligible !== undefined &&
    cheapestEligible.id !== currentModel.id &&
    cheapestEligibleCost < currentCost - 1e-12;

  const recommendedModel = shouldDowngrade && cheapestEligible ? cheapestEligible : currentModel;
  const afterDowngradeRaw = shouldDowngrade ? cheapestEligibleCost : currentCost;
  const downgradeSavings = roundUsd(Math.max(0, currentCost - afterDowngradeRaw));
  const afterDowngrade = roundUsd(currentCost - downgradeSavings);

  // 2) Routing: only if quality allows ("good enough" or "cheapest that works").
  const routingAllowed = line.quality !== 'must stay frontier';
  const smallestModel = routingAllowed
    ? findCheapestModel(catalog, inputTokens, outputTokens, recommendedModel.id)
    : undefined;
  const smallestCost =
    smallestModel !== undefined
      ? listCostUsd(smallestModel, inputTokens, outputTokens)
      : afterDowngrade;

  const canRoute =
    routingAllowed &&
    smallestModel !== undefined &&
    smallestModel.id !== recommendedModel.id &&
    smallestCost < afterDowngrade - 1e-12;

  const routedModel = canRoute && smallestModel ? smallestModel : null;

  const slices: readonly TrafficSlice[] =
    routedModel !== null
      ? [
          {
            model: recommendedModel,
            requestsPerMonth: requests * ROUTING_HARD_SHARE,
            inputTokens: inputTokens * ROUTING_HARD_SHARE,
            outputTokens: outputTokens * ROUTING_HARD_SHARE,
            listCost: afterDowngrade * ROUTING_HARD_SHARE,
          },
          {
            model: routedModel,
            requestsPerMonth: requests * ROUTING_EASY_SHARE,
            inputTokens: inputTokens * ROUTING_EASY_SHARE,
            outputTokens: outputTokens * ROUTING_EASY_SHARE,
            listCost: listCostUsd(
              routedModel,
              inputTokens * ROUTING_EASY_SHARE,
              outputTokens * ROUTING_EASY_SHARE,
            ),
          },
        ]
      : [
          {
            model: recommendedModel,
            requestsPerMonth: requests,
            inputTokens,
            outputTokens,
            listCost: afterDowngrade,
          },
        ];

  const afterRoutingRaw = slices.reduce((sum, slice) => sum + slice.listCost, 0);
  const routingSavings = roundUsd(Math.max(0, afterDowngrade - afterRoutingRaw));
  const afterRouting = roundUsd(afterDowngrade - routingSavings);

  // 3) Caching: applied on the FINAL active model(s) only, never the replaced model.
  const sliceAfterCaching = slices.map((slice) => {
    const cacheSaving = calculateSliceCachingSavings(slice, repeatedPrefixShare);
    return {
      slice,
      cacheSaving,
      remainingCost: Math.max(0, slice.listCost - cacheSaving),
    };
  });

  const cachingSavingsRaw = sliceAfterCaching.reduce((sum, item) => sum + item.cacheSaving, 0);
  const cachingSavings = roundUsd(Math.min(afterRouting, Math.max(0, cachingSavingsRaw)));
  const afterCaching = roundUsd(afterRouting - cachingSavings);

  // 4) Batch: applied to the batchable share of the remaining cost using each final model's discount.
  const batchSavingsRaw = sliceAfterCaching.reduce((sum, item) => {
    const discount = item.slice.model.batchDiscount;
    if (discount === null || discount <= 0) {
      return sum;
    }
    return sum + item.remainingCost * batchableShare * clampUnit(discount);
  }, 0);

  const batchSavings = roundUsd(Math.min(afterCaching, Math.max(0, batchSavingsRaw)));
  const afterBatch = roundUsd(afterCaching - batchSavings);

  // 5) Meterline committed discount: flat 20% off the remaining list cost.
  const meterlineSavings = roundUsd(afterBatch * METERLINE_COMMITTED_DISCOUNT);
  const finalCost = roundUsd(Math.max(0, afterBatch - meterlineSavings));

  const leverSavings: LeverSavings = {
    downgrade: downgradeSavings,
    routing: routingSavings,
    caching: cachingSavings,
    batch: batchSavings,
    meterline: meterlineSavings,
  };

  const totalSavings = roundUsd(currentCost - finalCost);
  const alternatives = buildAlternatives(
    eligible,
    recommendedModel,
    line.task,
    inputTokens,
    outputTokens,
  );
  const reason = buildReason(
    currentModel,
    recommendedModel,
    routedModel,
    leverSavings,
    line.quality,
  );

  return {
    id: line.id,
    label: line.label ?? line.id,
    currentModelId: currentModel.id,
    currentModelName: currentModel.name,
    recommendedModelId: recommendedModel.id,
    recommendedModelName: recommendedModel.name,
    routedModelId: routedModel?.id ?? null,
    routedModelName: routedModel?.name ?? null,
    currentCost,
    finalCost,
    totalSavings,
    leverSavings,
    alternatives,
    reason,
  };
}

function determineVerdict(totals: ReportTotals): ReportVerdict {
  const technicalSavings =
    totals.leverSavings.downgrade +
    totals.leverSavings.routing +
    totals.leverSavings.caching +
    totals.leverSavings.batch;

  if (totals.monthlySavings < LOW_VERDICT_MONTHLY_SAVINGS_USD) {
    return 'low';
  }
  if (technicalSavings <= 0 && totals.monthlySavings <= HIGH_VERDICT_MONTHLY_SAVINGS_USD) {
    return 'low';
  }
  if (totals.monthlySavings > HIGH_VERDICT_MONTHLY_SAVINGS_USD) {
    return 'high';
  }
  return 'medium';
}

export function calculate(
  lines: readonly WorkloadLine[],
  catalog: readonly ModelPricing[] = MODELS,
): Report {
  const results = lines.map((line) => calculateLine(line, catalog));

  const monthlyCurrentCost = roundUsd(results.reduce((sum, r) => sum + r.currentCost, 0));
  const monthlyFinalCost = roundUsd(results.reduce((sum, r) => sum + r.finalCost, 0));
  const monthlySavings = roundUsd(monthlyCurrentCost - monthlyFinalCost);

  const leverSavings: LeverSavings = {
    downgrade: roundUsd(results.reduce((sum, r) => sum + r.leverSavings.downgrade, 0)),
    routing: roundUsd(results.reduce((sum, r) => sum + r.leverSavings.routing, 0)),
    caching: roundUsd(results.reduce((sum, r) => sum + r.leverSavings.caching, 0)),
    batch: roundUsd(results.reduce((sum, r) => sum + r.leverSavings.batch, 0)),
    meterline: roundUsd(results.reduce((sum, r) => sum + r.leverSavings.meterline, 0)),
  };

  const totals: ReportTotals = {
    monthlyCurrentCost,
    monthlyFinalCost,
    monthlySavings,
    annualCurrentCost: roundUsd(monthlyCurrentCost * MONTHS_PER_YEAR),
    annualFinalCost: roundUsd(monthlyFinalCost * MONTHS_PER_YEAR),
    annualSavings: roundUsd(monthlySavings * MONTHS_PER_YEAR),
    leverSavings,
  };

  return {
    lines: results,
    totals,
    verdict: determineVerdict(totals),
  };
}
