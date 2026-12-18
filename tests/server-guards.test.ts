import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import {
  DailySpendCapError,
  assertWithinSpendCap,
  buildRateLimitKey,
  estimateCost,
  getClientIp,
  rateLimit,
  recordLlmSpend,
  type SpendGuardClient,
} from '@/lib/server';

describe('getClientIp', () => {
  it('extracts the first IP from x-forwarded-for and falls back properly', () => {
    const forwarded = new Headers({ 'x-forwarded-for': '203.0.113.10, 10.0.0.1' });
    expect(getClientIp(forwarded)).toBe('203.0.113.10');

    const realIp = new Headers({ 'x-real-ip': '198.51.100.4' });
    expect(getClientIp(realIp)).toBe('198.51.100.4');

    const cfIp = new Headers({ 'cf-connecting-ip': '192.0.2.7' });
    expect(getClientIp(cfIp)).toBe('192.0.2.7');

    expect(getClientIp(new Headers())).toBe('unknown');
  });
});

describe('rateLimit', () => {
  it('allows requests under the limit and blocks once exceeded using atomic RPC', async () => {
    const rpc = vi.fn().mockResolvedValueOnce({
      data: [
        {
          allowed: true,
          current_count: 1,
          remaining: 4,
          reset_at: '2026-12-19T00:01:00.000Z',
        },
      ],
      error: null,
    });

    const first = await rateLimit('203.0.113.10', 'report', 5, 60, {
      client: { rpc } as never,
    });

    expect(first.allowed).toBe(true);
    expect(first.remaining).toBe(4);
    expect(first.currentCount).toBe(1);
    expect(rpc).toHaveBeenCalledWith('check_and_increment_rate_limit', {
      p_key: buildRateLimitKey('203.0.113.10', 'report'),
      p_window_seconds: 60,
      p_max: 5,
    });
    expect(buildRateLimitKey('203.0.113.10', 'report')).not.toContain('203.0.113.10');

    rpc.mockResolvedValueOnce({
      data: [
        {
          allowed: false,
          current_count: 6,
          remaining: 0,
          reset_at: '2026-12-19T00:01:00.000Z',
        },
      ],
      error: null,
    });

    const blocked = await rateLimit('203.0.113.10', 'report', 5, 60, {
      client: { rpc } as never,
    });

    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.currentCount).toBe(6);
  });

  it('fails closed when the rate limit RPC returns an error', async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: null,
      error: { message: 'connection failed' },
    });

    await expect(
      rateLimit('198.51.100.2', 'llm', 5, 60, { client: { rpc } as never }),
    ).rejects.toThrow(/Rate limit check failed/);
  });
});

describe('spendGuard', () => {
  it('estimates LLM call cost deterministically from input characters', () => {
    const cost = estimateCost(4000, { inputPerMillionUsd: 1.5, outputPerMillionUsd: 7.5 }, 1000);
    // 4000 chars / 4 = 1000 input tokens ($0.0015) + 1000 output tokens ($0.0075) = $0.009
    expect(cost).toBe(0.009);
  });

  it('allows spend within the daily cap and refuses with DailySpendCapError when exceeded', async () => {
    const maybeSingle = vi
      .fn()
      .mockResolvedValueOnce({ data: { cost_usd: 1.2 }, error: null })
      .mockResolvedValueOnce({ data: { cost_usd: 1.995 }, error: null });

    const eq = vi.fn(() => ({ maybeSingle }));
    const select = vi.fn(() => ({ eq }));
    const from = vi.fn(() => ({ select }));
    const rpc = vi.fn();

    const mockClient = { from, rpc } as unknown as SpendGuardClient;

    const ok = await assertWithinSpendCap(0.05, {
      client: mockClient,
      capUsd: 2,
      day: '2026-12-19',
    });

    expect(ok.todayUsd).toBe(1.2);
    expect(ok.capUsd).toBe(2);

    await expect(
      assertWithinSpendCap(0.01, {
        client: mockClient,
        capUsd: 2,
        day: '2026-12-19',
      }),
    ).rejects.toBeInstanceOf(DailySpendCapError);
  });

  it('records actual LLM spend via atomic RPC', async () => {
    const rpc = vi.fn().mockResolvedValue({ data: 1.234567, error: null });
    const mockClient = { from: vi.fn(), rpc } as unknown as SpendGuardClient;

    const updated = await recordLlmSpend(0.034567, {
      client: mockClient,
      day: '2026-12-19',
    });

    expect(updated).toBe(1.234567);
    expect(rpc).toHaveBeenCalledWith('record_llm_spend', {
      p_day: '2026-12-19',
      p_cost_usd: 0.034567,
    });
  });
});
