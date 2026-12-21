import { describe, expect, it } from 'vitest';

import { isHoneypotTriggered, leadSubmitSchema } from '@/lib/schemas';

describe('lead validation', () => {
  it('accepts a valid lead submission with optional metadata', () => {
    const parsed = leadSubmitSchema.safeParse({
      email: 'founder@example.com',
      company: 'Acme AI',
      role: 'CTO',
      spendBand: '10k_to_50k',
      reportId: 'abc1234567',
      consent: true,
      website: '',
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(isHoneypotTriggered(parsed.data)).toBe(false);
    }
  });

  it('rejects invalid email, missing consent, and invalid spend band', () => {
    expect(
      leadSubmitSchema.safeParse({
        email: 'not-an-email',
        consent: true,
      }).success,
    ).toBe(false);

    expect(
      leadSubmitSchema.safeParse({
        email: 'user@example.com',
        consent: false,
      }).success,
    ).toBe(false);

    expect(
      leadSubmitSchema.safeParse({
        email: 'user@example.com',
        spendBand: 'million_dollars',
        consent: true,
      }).success,
    ).toBe(false);
  });

  it('detects triggered honeypot field', () => {
    const parsed = leadSubmitSchema.parse({
      email: 'bot@spam.example',
      consent: true,
      website: 'https://spam.example',
    });

    expect(isHoneypotTriggered(parsed)).toBe(true);
  });
});
