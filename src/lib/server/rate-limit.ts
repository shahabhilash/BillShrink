import 'server-only';

import { createHash } from 'node:crypto';
import { sql } from 'drizzle-orm';

import { rateLimitCountRowSchema } from '@/lib/schemas';

import { getDb, type Database } from './db';
import { rateLimits } from './schema';

export interface RateLimitResult {
  readonly allowed: boolean;
  readonly currentCount: number;
  readonly remaining: number;
  readonly resetAt: string;
}

export interface RateLimitDbClient {
  execute: Database['execute'];
}

export interface RateLimitOptions {
  readonly db?: Pick<Database, 'insert'>;
  readonly nowMs?: number;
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

export function getWindowStart(nowMs: number, windowSec: number): Date {
  const windowMs = windowSec * 1000;
  return new Date(Math.floor(nowMs / windowMs) * windowMs);
}

/**
 * Atomically checks and increments a fixed-window IP rate limit using
 * `INSERT INTO rate_limits ... ON CONFLICT (key, window_start) DO UPDATE SET count = rate_limits.count + 1`.
 *
 * Fails closed (throws) if the database query fails or returns an unexpected shape.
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

  const db = options?.db ?? getDb();
  const key = buildRateLimitKey(ip, bucket);
  const nowMs = options?.nowMs ?? Date.now();
  const windowStart = getWindowStart(nowMs, windowSec);
  const resetAt = new Date(windowStart.getTime() + windowSec * 1000).toISOString();

  const rows = await db
    .insert(rateLimits)
    .values({
      key,
      windowStart,
      count: 1,
    })
    .onConflictDoUpdate({
      target: [rateLimits.key, rateLimits.windowStart],
      set: {
        count: sql`${rateLimits.count} + 1`,
      },
    })
    .returning({ count: rateLimits.count });

  const firstRow: unknown = Array.isArray(rows) ? rows[0] : undefined;
  const parsed = rateLimitCountRowSchema.parse(firstRow);

  return {
    allowed: parsed.count <= max,
    currentCount: parsed.count,
    remaining: Math.max(0, max - parsed.count),
    resetAt,
  };
}
