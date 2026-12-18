import { NextResponse } from 'next/server';
import { z } from 'zod';

import { alertSignupSchema } from '@/lib/schemas';
import { getClientIp, getSupabaseAdmin, rateLimit } from '@/lib/server';

function getRateLimitPerMin(): number {
  const parsed = z.coerce.number().int().positive().safeParse(process.env.IP_RATE_LIMIT_PER_MIN);
  return parsed.success ? parsed.data : 5;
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

  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('alert_signups').upsert(
      {
        email: parsed.data.email.toLowerCase(),
        report_id: parsed.data.reportId ?? null,
      },
      { onConflict: 'email,report_id', ignoreDuplicates: true },
    );

    if (error) {
      return NextResponse.json(
        { error: 'Could not save your alert signup right now. Please try again.' },
        { status: 502 },
      );
    }
  } catch {
    return NextResponse.json(
      { error: 'Alert signups are temporarily unavailable. Please try again later.' },
      { status: 503 },
    );
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
