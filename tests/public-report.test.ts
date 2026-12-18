import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { calculate } from '@/lib/engine';
import { toEngineWorkloadLines } from '@/lib/schemas';
import { toPublicReportPayload } from '@/lib/server/public-report';

function collectKeysDeep(value: unknown, keys: Set<string> = new Set()): Set<string> {
  if (Array.isArray(value)) {
    for (const item of value) {
      collectKeysDeep(item, keys);
    }
    return keys;
  }
  if (typeof value === 'object' && value !== null) {
    for (const [k, v] of Object.entries(value)) {
      keys.add(k);
      collectKeysDeep(v, keys);
    }
  }
  return keys;
}

describe('public report payload privacy', () => {
  it('never exposes email, company, or extra PII fields in public payload', () => {
    const workload = {
      email: 'secret-founder@acme.com',
      company: 'Acme Secret Corp',
      lines: [
        {
          id: 'line-1',
          label: 'Support bot',
          provider: 'openai' as const,
          modelId: 'gpt-6.3-astra',
          requestsPerMonth: 50_000,
          avgInputTokens: 1500,
          avgOutputTokens: 400,
          taskType: 'chat' as const,
          qualityRequirement: 'good enough' as const,
          repeatedPrefixPct: 40,
          batchablePct: 20,
          email: 'nested-email@acme.com',
          company: 'Nested Corp',
        },
      ],
    };

    const result = calculate(toEngineWorkloadLines(workload.lines));

    const dirtyRow = {
      id: 'abc1234567',
      created_at: '2026-12-19T00:00:00.000Z',
      email: 'row-email@acme.com',
      company: 'Row Company Inc',
      workload,
      result: {
        ...result,
        email: 'result-email@acme.com',
        company: 'Result Company Inc',
      },
    };

    const publicPayload = toPublicReportPayload(dirtyRow);
    expect(publicPayload).not.toBeNull();

    const allKeys = collectKeysDeep(publicPayload);
    expect(allKeys.has('email')).toBe(false);
    expect(allKeys.has('company')).toBe(false);

    const serialized = JSON.stringify(publicPayload);
    expect(serialized).not.toContain('acme.com');
    expect(serialized).not.toContain('Acme Secret Corp');
    expect(serialized).not.toContain('Row Company Inc');

    // Public models, volumes, and savings remain intact
    expect(publicPayload?.workloads[0]?.modelId).toBe('gpt-6.3-astra');
    expect(publicPayload?.workloads[0]?.requestsPerMonth).toBe(50_000);
    expect(publicPayload?.report.totals.monthlySavings).toBe(result.totals.monthlySavings);
  });
});
