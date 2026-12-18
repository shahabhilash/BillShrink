'use client';

import { useState } from 'react';
import { Bell, CheckCircle2, Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { alertSignupSchema } from '@/lib/schemas';

interface AlertSignupFormProps {
  reportId?: string;
}

export function AlertSignupForm({ reportId }: AlertSignupFormProps) {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);

    const parsed = alertSignupSchema.safeParse({ email, reportId });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });

      if (!response.ok) {
        const body: unknown = await response.json().catch(() => null);
        const message =
          typeof body === 'object' &&
          body !== null &&
          'error' in body &&
          typeof body.error === 'string'
            ? body.error
            : 'Could not subscribe right now. Please try again.';
        setError(message);
        return;
      }

      setSubmitted(true);
      setEmail('');
    } catch {
      setError('Network error while subscribing. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div
        role="status"
        className="flex items-center gap-2 rounded-md border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
      >
        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>You&apos;re on the list. We&apos;ll email you when prices drop for your stack.</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="price-drop-email" className="text-sm font-medium text-foreground">
          Tell me when prices drop for my stack
        </Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="price-drop-email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (error) {
                setError(null);
              }
            }}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'price-drop-email-error' : undefined}
            className="sm:max-w-xs"
          />
          <Button type="submit" disabled={submitting} variant="secondary">
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Saving...
              </>
            ) : (
              <>
                <Bell className="h-4 w-4" aria-hidden="true" />
                Notify me
              </>
            )}
          </Button>
        </div>
      </div>

      {error && (
        <p
          id="price-drop-email-error"
          role="alert"
          className="text-xs font-medium text-destructive"
        >
          {error}
        </p>
      )}
    </form>
  );
}
