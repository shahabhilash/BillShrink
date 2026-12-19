import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import {
  DailySpendCapError,
  assertWithinSpendCap,
  buildRateLimitKey,
  estimateCost,
  getClientIp,
  getWindowStart,
  rateLimit,
  recordLlmSpend,
  type RateLimitOptions,
  type SpendGuardDb,
} from '@/lib/server';

function createInsertMock(returningImpl: () => Promise<unknown>) {
  const returning = vi.fn(returningImpl);
  const onConflictDoUpdate = vi.fn(() => ({ returning }));
  const values = vi.fn(() => ({ onConflictDoUpdate }));
  const insert = vi.fn(() => ({ values }));
  return { insert, values, onConflictDoUpdate, returning };
}

function createSelectMock(limitImpl: () => Promise<unknown>) {
  const limit = vi.fn(limitImpl);
  const where = vi.fn(() => ({ limit }));
  const from = vi.fn(() => ({ where }));
  const select = vi.fn(() => ({ from }));
  return { select, from, where, limit };
}

describe('getClientIp', () => {
  it('extracts the first IP from x-forwarded-for and falls back properly', () => {
    expect(getClientIp(new Headers({ 'x-forwarded-for': '203.0.113.10, 10.0.0.1' }))).toBe(
      '203.0.113.10',
    );
    expect(getClientIp(new Headers({ 'x-real-ip': '198.51.100.4' }))).toBe('198.51.100.4');
    expect(getClientIp(new Headers({ 'cf-connecting-ip': '192.0.2.7' }))).toBe('192.0.2.7');
    expect(getClientIp(new Headers())).toBe('unknown');
  });
});

describe('rateLimit (Neon + Drizzle atomic upsert)', () => {
  it('allows requests under limit and blocks once count exceeds max', async () => {
    const fixedNowMs = Date.UTC(2026, 11, 19, 8, 0, 25);
    const expectedWindow = getWindowStart(fixedNowMs, 60);

    const mock = createInsertMock(async () => [{ count: 1 }]);
    const db = { insert: mock.insert } as unknown as NonNullable<RateLimitOptions['db']>;

    const first = await rateLimit('203.0.113.10', 'intake', 5, 60, {
      db,
      nowMs: fixedNowMs,
    });

    expect(first.allowed).toBe(true);
    expect(first.currentCount).toBe(1);
    expect(first.remaining).toBe(4);
    expect(first.resetAt).toBe(new Date(expectedWindow.getTime() + 60_000).toISOString());

    const insertedKey = buildRateLimitKey('203.0.113.10', 'intake');
    expect(insertedKey).not.toContain('203.0.113.10');
    expect(mock.values).toHaveBeenCalledWith({
      key: insertedKey,
      windowStart: expectedWindow,
      count: 1,
    });
    expect(mock.onConflictDoUpdate).toHaveBeenCalledTimes(1);

    const blockedMock = createInsertMock(async () => [{ count: 6 }]);
    const blocked = await rateLimit('203.0.113.10', 'intake', 5, 60, {
      db: { insert: blockedMock.insert } as unknown as NonNullable<RateLimitOptions['db']>,
      nowMs: fixedNowMs,
    });

    expect(blocked.allowed).toBe(false);
    expect(blocked.currentCount).toBe(6);
    expect(blocked.remaining).toBe(0);
  });

  it('fails closed when the database upsert throws or returns invalid data', async () => {
    const failingMock = createInsertMock(async () => {
      throw new Error('connection refused');
    });

    await expect(
      rateLimit('198.51.100.2', 'intake', 5, 60, {
        db: { insert: failingMock.insert } as unknown as NonNullable<RateLimitOptions['db']>,
      }),
    ).rejects.toThrow(/connection refused/);

    const badRowMock = createInsertMock(async () => [{ count: -1 }]);
    await expect(
      rateLimit('198.51.100.2', 'intake', 5, 60, {
        db: { insert: badRowMock.insert } as unknown as NonNullable<RateLimitOptions['db']>,
      }),
    ).rejects.toThrow();
  });
});

describe('spendGuard (Neon + Drizzle)', () => {
  it('estimates LLM call cost deterministically from input characters', () => {
    const cost = estimateCost(4000, { inputPerMillionUsd: 1.5, outputPerMillionUsd: 7.5 }, 1000);
    expect(cost).toBe(0.009);
  });

  it('allows spend within daily cap and throws DailySpendCapError when exceeded', async () => {
    const selectOk = createSelectMock(async () => [{ costUsd: '1.200000' }]);
    const dbOk = { select: selectOk.select, insert: vi.fn() } as unknown as SpendGuardDb;

    const allowed = await assertWithinSpendCap(0.05, {
      db: dbOk,
      capUsd: 2,
      day: '2026-12-19',
    });

    expect(allowed.todayUsd).toBe(1.2);
    expect(allowed.capUsd).toBe(2);

    const selectOver = createSelectMock(async () => [{ costUsd: '1.995000' }]);
    const dbOver = { select: selectOver.select, insert: vi.fn() } as unknown as SpendGuardDb;

    await expect(
      assertWithinSpendCap(0.01, {
        db: dbOver,
        capUsd: 2,
        day: '2026-12-19',
      }),
    ).rejects.toBeInstanceOf(DailySpendCapError);
  });

  it('records actual LLM spend atomically via INSERT ... ON CONFLICT DO UPDATE', async () => {
    const insertMock = createInsertMock(async () => [{ costUsd: '1.234567' }]);
    const db = { select: vi.fn(), insert: insertMock.insert } as unknown as SpendGuardDb;

    const updated = await recordLlmSpend(0.034567, {
      db,
      day: '2026-12-19',
    });

    expect(updated).toBe(1.234567);
    expect(insertMock.values).toHaveBeenCalledWith({
      day: '2026-12-19',
      costUsd: '0.034567',
    });
    expect(insertMock.onConflictDoUpdate).toHaveBeenCalledTimes(1);
  });
});
