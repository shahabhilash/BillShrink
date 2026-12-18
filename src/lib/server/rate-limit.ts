import 'server-only';

import { createHash } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';

import { rateLimitRpcRowSchema } from '@/lib/schemas';

import { getSupabaseAdmin } from './supabase';

export interface RateLimitResult {
  readonly allowed: boolean;
  readonly currentCount: number;
  readonly remaining: number;
  readonly resetAt: string;
}

export interface RateLimitOptions {
  readonly client?: Pick<SupabaseClient, 'rpc'>;
}

/**
 * Builds a deterministic, privacy-preserving key for the `rate_limits` table
 * without storing raw IP addresses.
 */
export function buildRateLimitKey(ip: string, bucket: string): string {
  const normalizedIp = ip.trim().toLowerCase() || 'unknown';
  const normalizedBucket = bucket.trim().toLowerCase() || 'default';
  const hash = createHash('sha256').update(normalizedIp).digest('hex').slice(0, 32);
  return `${normalizedBucket}:${hash}`;
}

/**
 * Atomically checks and increments a fixed-window IP rate limit via the
 * `check_and_increment_rate_limit` Postgres RPC backed by `public.rate_limits`.
 *
 * Fails closed (throws) if the database call errors or returns an unexpected shape.
 */
export async function rateLimit(
  ip: string,
  bucket: string,
  max: number,
  windowSec: number,
  options?: RateLimitOptions,
): Promise<RateLimitResult> {
  if (!Number.isInteger(max) || max < 1) {
    throw new Error('rateLimit `max` must be a positive integer');
  }
  if (!Number.isInteger(windowSec) || windowSec < 1) {
    throw new Error('rateLimit `windowSec` must be a positive integer');
  }

  const client = options?.client ?? getSupabaseAdmin();
  const key = buildRateLimitKey(ip, bucket);

  const { data, error } = await client.rpc('check_and_increment_rate_limit', {
    p_key: key,
    p_window_seconds: windowSec,
    p_max: max,
  });

  if (error) {
    throw new Error(`Rate limit check failed: ${error.message}`);
  }

  const rowCandidate: unknown = Array.isArray(data) ? data[0] : data;
  const parsed = rateLimitRpcRowSchema.parse(rowCandidate);

  return {
    allowed: parsed.allowed,
    currentCount: parsed.current_count,
    remaining: parsed.remaining,
    resetAt: parsed.reset_at,
  };
}
