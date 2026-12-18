import { describe, expect, it } from 'vitest';

import { parseUsageCsv } from '@/lib/csv/usage-csv';

describe('parseUsageCsv', () => {
  it('aggregates OpenAI usage CSV rows per model including snapshot IDs and cached prefix share', () => {
    const csv = [
      'model,num_model_requests,input_tokens,input_cached_tokens,output_tokens',
      'gpt-6.3-astra-2026-10-01,1000,1000000,500000,200000',
      'gpt-6.3-astra,1000,1000000,500000,400000',
      'claude-opus-5-5,500,500000,0,100000',
    ].join('\n');

    const result = parseUsageCsv(csv);
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    expect(result.source).toBe('openai');
    expect(result.rowCount).toBe(3);
    expect(result.lines).toHaveLength(2);

    const astra = result.lines.find((line) => line.modelId === 'gpt-6.3-astra');
    expect(astra).toBeDefined();
    expect(astra?.requestsPerMonth).toBe(2000);
    expect(astra?.avgInputTokens).toBe(1000);
    expect(astra?.avgOutputTokens).toBe(300);
    expect(astra?.repeatedPrefixPct).toBe(50);

    const opus = result.lines.find((line) => line.modelId === 'claude-opus-5-5');
    expect(opus?.requestsPerMonth).toBe(500);
    expect(opus?.avgInputTokens).toBe(1000);
    expect(opus?.avgOutputTokens).toBe(200);
  });

  it('aggregates Anthropic usage CSV rows adding separate cache_read_input_tokens to total input', () => {
    const csv = [
      'model,requests,uncached_input_tokens,cache_read_input_tokens,output_tokens',
      'claude-sonnet-5-5,1000,600000,400000,250000',
    ].join('\n');

    const result = parseUsageCsv(csv);
    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }

    expect(result.source).toBe('anthropic');
    expect(result.lines[0]?.provider).toBe('anthropic');
    expect(result.lines[0]?.modelId).toBe('claude-sonnet-5-5');
    expect(result.lines[0]?.avgInputTokens).toBe(1000);
    expect(result.lines[0]?.avgOutputTokens).toBe(250);
    expect(result.lines[0]?.repeatedPrefixPct).toBe(40);
  });

  it('returns clear error messages for empty, missing-header, or invalid numeric CSV files', () => {
    expect(parseUsageCsv('').ok).toBe(false);
    expect(parseUsageCsv('foo,bar\n1,2').ok).toBe(false);
    expect(parseUsageCsv('model,input_tokens,output_tokens\ngpt-6.3-astra,abc,100').ok).toBe(false);

    const unknownOnly = parseUsageCsv(
      'model,input_tokens,output_tokens\nunknown-legacy-model,1000,200',
    );
    expect(unknownOnly.ok).toBe(false);
    if (!unknownOnly.ok) {
      expect(unknownOnly.error).toContain('unknown-legacy-model');
    }
  });
});
