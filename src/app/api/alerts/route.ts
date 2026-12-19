import { NextResponse } from 'next/server';
import { z } from 'zod';

import { alertSignupSchema } from '@/lib/schemas';
import { alertSignups, getClientIp, getDb, rateLimit } from '@/lib/server';

function getRateLimitPerMin(): number {
  const parsed = z.coerce.number().int().positive().safeParse(process.env.IP_RATE_LIMIT_PER_MIN);
  return parsed.success ? parsed.data : 5;
}

function isForeignKeyViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const code = 'code' in error ? error.code : undefined;
  const causeCode =
    'cause' in error &&
    typeof error.cause === 'object' &&
    error.cause !== null &&
    'code' in error.cause
      ? error.cause.code
      : undefined;
  return code === '23503' || causeCode === '23503';
}

export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = alertSignupSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message ?? 'Invalid email address.' },
      { status: 400 },
    );
  }

  const ip = getClientIp(request.headers);
  const maxPerMin = getRateLimitPerMin();
  try {
    const limitResult = await rateLimit(ip, 'alerts', maxPerMin, 60);
    if (!limitResult.allowed) {
      return NextResponse.json(
        { error: 'Too many signup attempts. Please wait a minute and try again.' },
        { status: 429 },
      );
    }
  } catch {
    return NextResponse.json(
      { error: 'Alert signups are temporarily unavailable. Please try again later.' },
      { status: 503 },
    );
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  const reportId = parsed.data.reportId ?? null;

  try {
    const db = getDb();
    try {
      await db
        .insert(alertSignups)
        .values({
          email: normalizedEmail,
          reportId,
        })
        .onConflictDoNothing({
          target: [alertSignups.email, alertSignups.reportId],
        });
    } catch (err) {
      if (isForeignKeyViolation(err) && reportId !== null) {
        await db
          .insert(alertSignups)
          .values({
            email: normalizedEmail,
            reportId: null,
          })
          .onConflictDoNothing({
            target: [alertSignups.email, alertSignups.reportId],
          });
      } else {
        throw err;
      }
    }
  } catch {
    return NextResponse.json(
      { error: 'Alert signups are temporarily unavailable. Please try again later.' },
      { status: 503 },
    );
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
