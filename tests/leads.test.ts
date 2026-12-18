import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { isHoneypotTriggered, leadSubmitSchema } from '@/lib/schemas';
import { buildReportEmail } from '@/lib/server/email-templates';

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

  it('escapes HTML in transactional report email template', () => {
    const email = buildReportEmail(
      'https://billshrink.example/r/abc1234567',
      '<script>alert(1)</script>',
    );

    expect(email.html).not.toContain('<script>');
    expect(email.html).toContain('&lt;script&gt;');
    expect(email.text).toContain('https://billshrink.example/r/abc1234567');
  });
});
