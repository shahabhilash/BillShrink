import { describe, expect, it } from 'vitest';

import {
  buildStatelessReportUrl,
  decodeWorkloadsFromParam,
  encodeWorkloadsToParam,
} from '@/lib/storage/share-url';

const sampleValues = {
  lines: [
    {
      id: 'w1',
      label: 'Support bot',
      provider: 'openai' as const,
      modelId: 'gpt-6.3-astra',
      requestsPerMonth: 50_000,
      avgInputTokens: 1500,
      avgOutputTokens: 350,
      taskType: 'chat' as const,
      qualityRequirement: 'good enough' as const,
      repeatedPrefixPct: 40,
      batchablePct: 20,
    },
  ],
};

describe('stateless share URL encoding', () => {
  it('round-trips validated workload lines via URL-safe base64', () => {
    const encoded = encodeWorkloadsToParam(sampleValues);
    expect(encoded).not.toMatch(/[+/=]/);

    const decoded = decodeWorkloadsFromParam(encoded);
    expect(decoded).toEqual(sampleValues);

    const url = buildStatelessReportUrl('https://billshrink.example', sampleValues);
    expect(url).toContain('https://billshrink.example/calculate/results?d=');
  });

  it('rejects corrupted or schema-invalid encoded payloads', () => {
    expect(decodeWorkloadsFromParam(null)).toBeNull();
    expect(decodeWorkloadsFromParam('not-valid-base64!!!')).toBeNull();

    const invalidPayload = Buffer.from(JSON.stringify({ lines: [{ modelId: 'fake' }] })).toString(
      'base64url',
    );
    expect(decodeWorkloadsFromParam(invalidPayload)).toBeNull();
  });
});
