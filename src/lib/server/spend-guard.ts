import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';

import { calculateCostUsd, type TokenPricing } from '@/lib/engine';
import { llmSpendRowSchema, recordLlmSpendResultSchema } from '@/lib/schemas';

import { getServerEnv } from './env';
import { getSupabaseAdmin } from './supabase';

/** Conservative default approximation used for pre-flight LLM spend estimation. */
export const CHARS_PER_TOKEN_ESTIMATE = 4;

/** Buffer of output tokens assumed per LLM call when estimating cost ahead of time. */
export const ESTIMATED_OUTPUT_TOKENS = 1024;

/**
 * Default conservative pricing used for pre-flight estimation (USD per 1M tokens).
 * Matches `gemini-4-hydrogen` / mid-tier safety ceiling so actual costs rarely exceed estimates.
 */
export const DEFAULT_LLM_ESTIMATE_PRICING: TokenPricing = {
  inputPerMillionUsd: 1.5,
  outputPerMillionUsd: 7.5,
};

export class DailySpendCapError extends Error {
  readonly code = 'LLM_DAILY_CAP_EXCEEDED' as const;
  readonly status = 429 as const;
  readonly todayUsd: number;
  readonly estimatedUsd: number;
  readonly capUsd: number;

  constructor(todayUsd: number, estimatedUsd: number, capUsd: number) {
    super(
      `Daily LLM spend cap exceeded: today $${todayUsd.toFixed(6)} + estimate $${estimatedUsd.toFixed(6)} > cap $${capUsd.toFixed(2)}`,
    );
    this.name = 'DailySpendCapError';
    this.todayUsd = todayUsd;
    this.estimatedUsd = estimatedUsd;
    this.capUsd = capUsd;
  }
}

export interface SpendGuardClient {
  from: SupabaseClient['from'];
  rpc: SupabaseClient['rpc'];
}

export interface SpendGuardOptions {
  readonly client?: SpendGuardClient;
  readonly capUsd?: number;
  readonly day?: string;
}

export interface SpendCheckResult {
  readonly day: string;
  readonly todayUsd: number;
  readonly estimatedUsd: number;
  readonly capUsd: number;
}

/** Returns UTC calendar date string (`YYYY-MM-DD`). */
export function getUtcDay(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Estimates worst-case USD cost of an LLM call from raw input character length
 * using deterministic pure token math before making the API request.
 */
export function estimateCost(
  inputChars: number,
  pricing: TokenPricing = DEFAULT_LLM_ESTIMATE_PRICING,
  estimatedOutputTokens: number = ESTIMATED_OUTPUT_TOKENS,
): number {
  const safeChars = Number.isFinite(inputChars) && inputChars > 0 ? inputChars : 0;
  const safeOutputTokens =
    Number.isFinite(estimatedOutputTokens) && estimatedOutputTokens > 0
      ? Math.ceil(estimatedOutputTokens)
      : 0;
  const estimatedInputTokens = Math.ceil(safeChars / CHARS_PER_TOKEN_ESTIMATE);

  return calculateCostUsd(
    {
      inputTokens: estimatedInputTokens,
      outputTokens: safeOutputTokens,
    },
    pricing,
  );
}

/**
 * Reads today's `llm_spend` total and refuses with `DailySpendCapError` if
 * `today + estimatedUsd > LLM_DAILY_CAP_USD`.
 */
export async function assertWithinSpendCap(
  estimatedUsd: number,
  options?: SpendGuardOptions,
): Promise<SpendCheckResult> {
  const client = options?.client ?? getSupabaseAdmin();
  const capUsd = options?.capUsd ?? getServerEnv().LLM_DAILY_CAP_USD;
  const day = options?.day ?? getUtcDay();

  const { data, error } = await client
    .from('llm_spend')
    .select('cost_usd')
    .eq('day', day)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to read daily LLM spend: ${error.message}`);
  }

  const todayUsd = data ? llmSpendRowSchema.parse(data).cost_usd : 0;
  const safeEstimate = Number.isFinite(estimatedUsd) && estimatedUsd > 0 ? estimatedUsd : 0;

  if (todayUsd + safeEstimate > capUsd) {
    throw new DailySpendCapError(todayUsd, safeEstimate, capUsd);
  }

  return {
    day,
    todayUsd,
    estimatedUsd: safeEstimate,
    capUsd,
  };
}

/**
 * Atomically records actual LLM spend for the UTC day using the `record_llm_spend` RPC.
 */
export async function recordLlmSpend(
  actualCostUsd: number,
  options?: SpendGuardOptions,
): Promise<number> {
  const client = options?.client ?? getSupabaseAdmin();
  const day = options?.day ?? getUtcDay();
  const safeCost = Number.isFinite(actualCostUsd) && actualCostUsd > 0 ? actualCostUsd : 0;

  const { data, error } = await client.rpc('record_llm_spend', {
    p_day: day,
    p_cost_usd: Number(safeCost.toFixed(6)),
  });

  if (error) {
    throw new Error(`Failed to record LLM spend: ${error.message}`);
  }

  return recordLlmSpendResultSchema.parse(data);
}
