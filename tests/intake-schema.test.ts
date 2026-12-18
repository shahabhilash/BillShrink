import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { MAX_INTAKE_CHARS, intakeRequestSchema, parseIntakeLlmOutput } from '@/lib/schemas';
import { POST as postIntake } from '@/app/api/intake/route';

const VALID_LLM_OUTPUT = {
  lines: [
    {
      label: 'Support chatbot',
      provider: 'openai',
      modelId: 'gpt-6.3-astra',
      requestsPerMonth: 120_000,
      avgInputTokens: 2000,
      avgOutputTokens: 350,
      taskType: 'chat',
      qualityRequirement: 'good enough',
      repeatedPrefixPct: 60,
      batchablePct: 0,
      fieldSources: {
        provider: 'stated',
        modelId: 'stated',
        requestsPerMonth: 'stated',
        avgInputTokens: 'stated',
        avgOutputTokens: 'stated',
        taskType: 'stated',
        qualityRequirement: 'inferred',
        repeatedPrefixPct: 'stated',
        batchablePct: 'inferred',
      },
      inferredFields: ['qualityRequirement'],
    },
  ],
};

describe('intake schemas & LLM output validation', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('accepts valid LLM output and normalizes inferredFields to include all inferred fieldSources', () => {
    const result = parseIntakeLlmOutput(JSON.stringify(VALID_LLM_OUTPUT));

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.lines).toHaveLength(1);
      expect(result.data.lines[0]?.modelId).toBe('gpt-6.3-astra');
      expect(result.data.lines[0]?.inferredFields).toContain('qualityRequirement');
      expect(result.data.lines[0]?.inferredFields).toContain('batchablePct');
    }
  });

  it('rejects malformed or truncated JSON output', () => {
    const malformed = parseIntakeLlmOutput('{ "lines": [ { "modelId": "gpt-6.3-astra"');
    expect(malformed.ok).toBe(false);

    const plainText = parseIntakeLlmOutput('Sure! Here are your workloads.');
    expect(plainText.ok).toBe(false);
  });

  it('rejects unknown model IDs, provider mismatches, and out-of-range values', () => {
    const unknownModel = parseIntakeLlmOutput(
      JSON.stringify({
        lines: [{ ...VALID_LLM_OUTPUT.lines[0], modelId: 'gpt-99-fake' }],
      }),
    );
    expect(unknownModel.ok).toBe(false);

    const mismatchedProvider = parseIntakeLlmOutput(
      JSON.stringify({
        lines: [{ ...VALID_LLM_OUTPUT.lines[0], provider: 'anthropic', modelId: 'gpt-6.3-astra' }],
      }),
    );
    expect(mismatchedProvider.ok).toBe(false);

    const badPct = parseIntakeLlmOutput(
      JSON.stringify({
        lines: [{ ...VALID_LLM_OUTPUT.lines[0], repeatedPrefixPct: 150 }],
      }),
    );
    expect(badPct.ok).toBe(false);

    const badRequests = parseIntakeLlmOutput(
      JSON.stringify({
        lines: [{ ...VALID_LLM_OUTPUT.lines[0], requestsPerMonth: -10 }],
      }),
    );
    expect(badRequests.ok).toBe(false);
  });

  it('rejects intake descriptions longer than 1000 characters', () => {
    const tooLong = 'a'.repeat(MAX_INTAKE_CHARS + 1);
    expect(intakeRequestSchema.safeParse({ description: tooLong }).success).toBe(false);
    expect(
      intakeRequestSchema.safeParse({ description: 'a'.repeat(MAX_INTAKE_CHARS) }).success,
    ).toBe(true);
  });

  it('returns typed AI_UNAVAILABLE (503) when GEMINI_API_KEY is empty', async () => {
    vi.stubEnv('GEMINI_API_KEY', '');

    const request = new Request('http://localhost:3000/api/intake', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description: '50k chat calls per month on GPT-6.3 Astra' }),
    });

    const response = await postIntake(request);
    expect(response.status).toBe(503);

    const body: unknown = await response.json();
    expect(body).toMatchObject({
      error: { code: 'AI_UNAVAILABLE' },
    });
  });

  it('returns typed INPUT_TOO_LONG (400) when description exceeds 1000 characters', async () => {
    const request = new Request('http://localhost:3000/api/intake', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description: 'x'.repeat(MAX_INTAKE_CHARS + 1) }),
    });

    const response = await postIntake(request);
    expect(response.status).toBe(400);

    const body: unknown = await response.json();
    expect(body).toMatchObject({
      error: { code: 'INPUT_TOO_LONG' },
    });
  });
});
