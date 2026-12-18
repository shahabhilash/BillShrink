import { describe, expect, it } from 'vitest';

import type { ModelPricing } from '@/data/models';
import {
  CACHE_WINDOWS_PER_MONTH,
  METERLINE_COMMITTED_DISCOUNT,
  ROUTING_EASY_SHARE,
  ROUTING_HARD_SHARE,
  calculate,
  type LeverSavings,
  type WorkloadLine,
} from '@/lib/engine';

function sumLeverSavings(s: LeverSavings): number {
  return Number((s.downgrade + s.routing + s.caching + s.batch + s.meterline).toFixed(6));
}

const TEST_CATALOG: readonly ModelPricing[] = [
  {
    id: 'frontier-expensive',
    provider: 'openai',
    name: 'Frontier Expensive',
    size: 'flagship',
    inputPer1M: 10,
    outputPer1M: 30,
    cacheReadPer1M: 1,
    cacheWritePer1M: 12.5,
    batchDiscount: 0.5,
    tiers: {
      chat: 'frontier',
      extraction: 'frontier',
      summarisation: 'frontier',
      code: 'frontier',
      rag: 'frontier',
      agentic: 'frontier',
    },
  },
  {
    id: 'frontier-cheap',
    provider: 'anthropic',
    name: 'Frontier Cheap',
    size: 'flagship',
    inputPer1M: 4,
    outputPer1M: 20,
    cacheReadPer1M: 0.2,
    cacheWritePer1M: 5,
    batchDiscount: 0.5,
    tiers: {
      chat: 'frontier',
      extraction: 'frontier',
      summarisation: 'frontier',
      code: 'frontier',
      rag: 'frontier',
      agentic: 'frontier',
    },
  },
  {
    id: 'strong-mid',
    provider: 'google',
    name: 'Strong Mid',
    size: 'mid',
    inputPer1M: 2,
    outputPer1M: 6,
    cacheReadPer1M: 0.2,
    cacheWritePer1M: null,
    batchDiscount: 0.5,
    tiers: {
      chat: 'strong',
      extraction: 'strong',
      summarisation: 'strong',
      code: 'strong',
      rag: 'strong',
      agentic: 'strong',
    },
  },
  {
    id: 'strong-no-cache-no-batch',
    provider: 'mistral',
    name: 'Strong No Cache',
    size: 'mid',
    inputPer1M: 1,
    outputPer1M: 2,
    cacheReadPer1M: null,
    cacheWritePer1M: null,
    batchDiscount: null,
    tiers: {
      chat: 'strong',
      extraction: 'strong',
      summarisation: 'strong',
      code: 'strong',
      rag: 'strong',
      agentic: 'strong',
    },
  },
  {
    id: 'basic-small',
    provider: 'mistral',
    name: 'Basic Small',
    size: 'smallest',
    inputPer1M: 0.1,
    outputPer1M: 0.2,
    cacheReadPer1M: null,
    cacheWritePer1M: null,
    batchDiscount: 0.5,
    tiers: {
      chat: 'basic',
      extraction: 'basic',
      summarisation: 'basic',
      code: 'basic',
      rag: 'basic',
      agentic: 'basic',
    },
  },
] as const;

describe('calculate engine', () => {
  it('computes current monthly cost accurately', () => {
    const line: WorkloadLine = {
      id: 'chat-prod',
      modelId: 'gpt-6.3-astra',
      task: 'chat',
      quality: 'must stay frontier',
      requestsPerMonth: 1000,
      avgInputTokens: 1000, // 1M total input -> $8
      avgOutputTokens: 500, // 0.5M total output -> $20
      repeatedPrefixShare: 0,
      batchableShare: 0,
    };

    const report = calculate([line]);
    const result = report.lines[0];
    expect(result).toBeDefined();
    expect(result?.currentCost).toBe(28);
    expect(report.totals.monthlyCurrentCost).toBe(28);
    expect(report.totals.annualCurrentCost).toBe(336);
  });

  it('downgrades to cheapest model meeting quality requirement without violating tier', () => {
    const frontierLine: WorkloadLine = {
      id: 'l-frontier',
      modelId: 'frontier-expensive',
      task: 'code',
      quality: 'must stay frontier',
      requestsPerMonth: 1000,
      avgInputTokens: 1000, // 1M in
      avgOutputTokens: 1000, // 1M out -> $40 current vs $24 frontier-cheap
      repeatedPrefixShare: 0,
      batchableShare: 0,
    };

    const frontierReport = calculate([frontierLine], TEST_CATALOG);
    const frontierResult = frontierReport.lines[0];
    expect(frontierResult?.recommendedModelId).toBe('frontier-cheap');
    expect(frontierResult?.leverSavings.downgrade).toBe(16);
    expect(frontierResult?.routedModelId).toBeNull();
    expect(frontierResult?.leverSavings.routing).toBe(0);

    const goodEnoughLine: WorkloadLine = {
      ...frontierLine,
      id: 'l-strong',
      quality: 'good enough',
    };
    const goodEnoughReport = calculate([goodEnoughLine], TEST_CATALOG);
    const goodEnoughResult = goodEnoughReport.lines[0];
    // Strong No Cache: 1M * $1 + 1M * $2 = $3 -> downgrade savings $37
    expect(goodEnoughResult?.recommendedModelId).toBe('strong-no-cache-no-batch');
    expect(goodEnoughResult?.leverSavings.downgrade).toBe(37);
  });

  it('ignores caching from the replaced model when downgrade switches to a model without caching', () => {
    const line: WorkloadLine = {
      id: 'replaced-cache',
      modelId: 'frontier-expensive', // has caching ($1 read / $12.5 write)
      task: 'chat',
      quality: 'good enough', // downgrades to strong-no-cache-no-batch (no caching)
      requestsPerMonth: 100_000,
      avgInputTokens: 2000,
      avgOutputTokens: 200,
      repeatedPrefixShare: 0.8,
      batchableShare: 0,
    };

    const catalogNoBasic: readonly ModelPricing[] = TEST_CATALOG.filter(
      (m) => m.id !== 'basic-small',
    );
    const report = calculate([line], catalogNoBasic);
    const result = report.lines[0];

    expect(result?.currentModelId).toBe('frontier-expensive');
    expect(result?.recommendedModelId).toBe('strong-no-cache-no-batch');
    expect(result?.routedModelId).toBeNull();
    expect(result?.leverSavings.caching).toBe(0);
  });

  it('calculates prefix caching savings using real read/write rates and 5-minute window approximation', () => {
    const line: WorkloadLine = {
      id: 'cached-frontier',
      modelId: 'frontier-cheap', // already cheapest frontier ($4 in, $20 out, $0.20 read, $5 write)
      task: 'agentic',
      quality: 'must stay frontier',
      requestsPerMonth: 100_000,
      avgInputTokens: 2000,
      avgOutputTokens: 100,
      repeatedPrefixShare: 0.5, // 1000 repeated tokens per request -> 100M total repeated input
      batchableShare: 0,
    };

    const report = calculate([line], TEST_CATALOG);
    const result = report.lines[0];

    const repeatedTokensTotal = 100_000 * 2000 * 0.5;
    const repeatedTokensPerReq = 2000 * 0.5;
    const writes = Math.min(100_000, CACHE_WINDOWS_PER_MONTH); // 8,640
    const writtenTokens = writes * repeatedTokensPerReq;
    const readTokens = repeatedTokensTotal - writtenTokens;

    const uncached = (repeatedTokensTotal / 1_000_000) * 4;
    const cached = (writtenTokens / 1_000_000) * 5 + (readTokens / 1_000_000) * 0.2;
    const expectedCachingSavings = Number((uncached - cached).toFixed(6));

    expect(result?.leverSavings.downgrade).toBe(0);
    expect(result?.leverSavings.caching).toBeCloseTo(expectedCachingSavings, 5);
  });

  it('applies batch discount strictly on remaining cost after caching', () => {
    const line: WorkloadLine = {
      id: 'batch-check',
      modelId: 'frontier-cheap', // 50% batch discount
      task: 'summarisation',
      quality: 'must stay frontier',
      requestsPerMonth: 100_000,
      avgInputTokens: 1000, // 100M in -> $400
      avgOutputTokens: 500, // 50M out -> $1000 => $1400 current
      repeatedPrefixShare: 0.5,
      batchableShare: 0.4,
    };

    const report = calculate([line], TEST_CATALOG);
    const result = report.lines[0];
    expect(result).toBeDefined();

    const afterCaching =
      result!.currentCost -
      result!.leverSavings.downgrade -
      result!.leverSavings.routing -
      result!.leverSavings.caching;
    const expectedBatch = Number((afterCaching * 0.4 * 0.5).toFixed(6));

    expect(result?.leverSavings.batch).toBeCloseTo(expectedBatch, 5);
    expect(result?.leverSavings.meterline).toBeCloseTo(
      (afterCaching - expectedBatch) * METERLINE_COMMITTED_DISCOUNT,
      5,
    );
  });

  it('routes 60% of easy requests to the smallest model only when quality allows', () => {
    const line: WorkloadLine = {
      id: 'route-strong',
      modelId: 'strong-no-cache-no-batch', // already cheapest strong ($1 in / $2 out)
      task: 'chat',
      quality: 'good enough',
      requestsPerMonth: 10_000,
      avgInputTokens: 1000, // 10M in
      avgOutputTokens: 1000, // 10M out -> $30 current
      repeatedPrefixShare: 0,
      batchableShare: 0,
    };

    const report = calculate([line], TEST_CATALOG);
    const result = report.lines[0];

    expect(result?.leverSavings.downgrade).toBe(0);
    expect(result?.routedModelId).toBe('basic-small'); // $0.10 in / $0.20 out -> $3 full volume

    const hardCost = 30 * ROUTING_HARD_SHARE; // $12
    const easyCost = 3 * ROUTING_EASY_SHARE; // $1.80
    const expectedRoutingSavings = Number((30 - (hardCost + easyCost)).toFixed(6));
    expect(result?.leverSavings.routing).toBeCloseTo(expectedRoutingSavings, 5);
  });

  it('never double-counts levers: sum of lever savings equals currentCost - finalCost', () => {
    const lines: readonly WorkloadLine[] = [
      {
        id: 'line-1',
        modelId: 'gpt-6.3-astra',
        task: 'code',
        quality: 'good enough',
        requestsPerMonth: 200_000,
        avgInputTokens: 2500,
        avgOutputTokens: 600,
        repeatedPrefixShare: 0.65,
        batchableShare: 0.5,
      },
      {
        id: 'line-2',
        modelId: 'claude-opus-5-5',
        task: 'agentic',
        quality: 'must stay frontier',
        requestsPerMonth: 50_000,
        avgInputTokens: 4000,
        avgOutputTokens: 800,
        repeatedPrefixShare: 0.7,
        batchableShare: 0.25,
      },
      {
        id: 'line-3',
        modelId: 'gemini-4-hydrogen',
        task: 'summarisation',
        quality: 'cheapest that works',
        requestsPerMonth: 120_000,
        avgInputTokens: 1500,
        avgOutputTokens: 300,
        repeatedPrefixShare: 0.4,
        batchableShare: 0.8,
      },
    ];

    const report = calculate(lines);

    for (const lineResult of report.lines) {
      expect(sumLeverSavings(lineResult.leverSavings)).toBeCloseTo(
        lineResult.currentCost - lineResult.finalCost,
        5,
      );
      expect(lineResult.finalCost).toBeGreaterThanOrEqual(0);
      expect(lineResult.alternatives.length).toBeLessThanOrEqual(3);
      expect(lineResult.reason.length).toBeGreaterThan(0);
    }

    expect(sumLeverSavings(report.totals.leverSavings)).toBeCloseTo(
      report.totals.monthlyCurrentCost - report.totals.monthlyFinalCost,
      5,
    );
    expect(report.totals.monthlySavings).toBeCloseTo(
      report.totals.monthlyCurrentCost - report.totals.monthlyFinalCost,
      5,
    );
    expect(report.verdict).toBe('high');
  });

  it('yields zero optimization savings and a low verdict for an already-efficient setup', () => {
    const line: WorkloadLine = {
      id: 'already-lean',
      modelId: 'ministral-3b-2512',
      task: 'chat',
      quality: 'cheapest that works',
      requestsPerMonth: 1000,
      avgInputTokens: 500,
      avgOutputTokens: 200,
      repeatedPrefixShare: 0,
      batchableShare: 0,
    };

    const report = calculate([line]);
    const result = report.lines[0];

    expect(result?.recommendedModelId).toBe('ministral-3b-2512');
    expect(result?.leverSavings.downgrade).toBe(0);
    expect(result?.leverSavings.routing).toBe(0);
    expect(result?.leverSavings.caching).toBe(0);
    expect(result?.leverSavings.batch).toBe(0);
    expect(report.totals.monthlySavings).toBeLessThan(1);
    expect(report.verdict).toBe('low');
  });

  it('throws on unknown model IDs', () => {
    const badLine: WorkloadLine = {
      id: 'bad',
      modelId: 'nonexistent-model',
      task: 'chat',
      quality: 'good enough',
      requestsPerMonth: 100,
      avgInputTokens: 100,
      avgOutputTokens: 100,
      repeatedPrefixShare: 0,
      batchableShare: 0,
    };

    expect(() => calculate([badLine])).toThrow(/Unknown model ID/);
  });
});
