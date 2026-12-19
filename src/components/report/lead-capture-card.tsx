'use client';

import { useState } from 'react';
import { Calendar, CheckCircle2, Loader2, Mail } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  SPEND_BAND_LABELS,
  SPEND_BAND_VALUES,
  leadApiResponseSchema,
  leadSubmitSchema,
  type SpendBand,
} from '@/lib/schemas';

const DEFAULT_BOOKING_URL =
  'mailto:hello@meterline.example?subject=Meterline%20committed%20capacity%20review';

const SELECT_CLASSES =
  'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';

interface LeadCaptureCardProps {
  reportId: string;
  monthlySavingsUsd: number;
}

function getBookingUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_BOOKING_URL?.trim();
  if (
    envUrl &&
    (envUrl.startsWith('https://') || envUrl.startsWith('http://') || envUrl.startsWith('mailto:'))
  ) {
    return envUrl;
  }
  return DEFAULT_BOOKING_URL;
}

export function LeadCaptureCard({ reportId, monthlySavingsUsd }: LeadCaptureCardProps) {
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [spendBand, setSpendBand] = useState<SpendBand | ''>('');
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ emailSent: boolean; note?: string } | null>(null);

  const showBookingCta = monthlySavingsUsd > 1000;
  const bookingUrl = getBookingUrl();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);

    const parsed = leadSubmitSchema.safeParse({
      email,
      company: company.trim() || undefined,
      role: role.trim() || undefined,
      spendBand: spendBand || undefined,
      reportId,
      consent,
      website,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please check your details and try again.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });

      const body: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const message =
          typeof body === 'object' &&
          body !== null &&
          'error' in body &&
          typeof body.error === 'string'
            ? body.error
            : 'Unable to submit your request right now. Please try again.';
        setError(message);
        return;
      }

      const apiParsed = leadApiResponseSchema.safeParse(body);
      if (apiParsed.success) {
        setResult({
          emailSent: apiParsed.data.emailSent,
          note: apiParsed.data.note,
        });
      } else {
        setResult({ emailSent: true });
      }
    } catch {
      setError('Network error while submitting. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card id="book-call" className="scroll-mt-8 border-border">
      <CardHeader>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="text-xl">Get this report by email</CardTitle>
            <CardDescription>
              We&apos;ll send a private copy of report{' '}
              <code className="font-mono text-xs">#{reportId}</code> to your inbox. Your email and
              company are never shown on the public report page.
            </CardDescription>
          </div>

          {showBookingCta && (
            <Button
              asChild
              size="default"
              className="w-fit shrink-0 shadow-[0_0_24px_-4px_hsl(var(--primary)/0.55)] ring-1 ring-primary/40"
            >
              <a
                href={bookingUrl}
                target={bookingUrl.startsWith('http') ? '_blank' : undefined}
                rel={bookingUrl.startsWith('http') ? 'noopener noreferrer' : undefined}
              >
                <Calendar className="h-4 w-4" aria-hidden="true" />
                Book a call with Meterline
              </a>
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent>
        {result ? (
          <div
            role="status"
            className="space-y-1 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-950"
          >
            <p className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              {result.emailSent
                ? 'Report link sent — check your inbox.'
                : 'Request saved successfully.'}
            </p>
            {result.note && <p className="text-xs text-emerald-900">{result.note}</p>}
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {/* Hidden honeypot input for bots */}
            <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
              <Label htmlFor="lead-website">Website</Label>
              <Input
                id="lead-website"
                name="website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(event) => setWebsite(event.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="lead-email">
                  Work email <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="lead-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lead-company">Company</Label>
                <Input
                  id="lead-company"
                  type="text"
                  autoComplete="organization"
                  placeholder="Acme Inc."
                  value={company}
                  onChange={(event) => setCompany(event.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lead-role">Role</Label>
                <Input
                  id="lead-role"
                  type="text"
                  autoComplete="organization-title"
                  placeholder="CTO, Head of AI, Staff Engineer..."
                  value={role}
                  onChange={(event) => setRole(event.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="lead-spend-band">Monthly LLM spend band</Label>
                <select
                  id="lead-spend-band"
                  className={SELECT_CLASSES}
                  value={spendBand}
                  onChange={(event) => setSpendBand(event.target.value as SpendBand | '')}
                >
                  <option value="">Select a spend band</option>
                  {SPEND_BAND_VALUES.map((band) => (
                    <option key={band} value={band}>
                      {SPEND_BAND_LABELS[band]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <input
                id="lead-consent"
                type="checkbox"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
                className="mt-1 h-4 w-4 rounded border-input text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              />
              <Label htmlFor="lead-consent" className="text-xs font-normal text-muted-foreground">
                I agree to receive this report link by email and optional follow-up on LLM cost
                optimization. My email and company will never be displayed on the public report.
              </Label>
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-destructive">
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button type="submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    Email me this report
                  </>
                )}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
