import { nanoid } from 'nanoid';
import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { z } from 'zod';

import { isHoneypotTriggered, leadSubmitSchema } from '@/lib/schemas';
import { getClientIp, getSupabaseAdmin, rateLimit } from '@/lib/server';
import { buildReportEmail } from '@/lib/server/email-templates';
import { getAppBaseUrl } from '@/lib/server/public-report';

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

  const parsed = leadSubmitSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message ?? 'Invalid lead submission.' },
      { status: 400 },
    );
  }

  // Honeypot triggered — pretend success without persisting or sending email.
  if (isHoneypotTriggered(parsed.data)) {
    return NextResponse.json({ ok: true, emailSent: true }, { status: 200 });
  }

  const ip = getClientIp(request.headers);
  const maxPerMin = getRateLimitPerMin();
  try {
    const limitResult = await rateLimit(ip, 'leads', maxPerMin, 60);
    if (!limitResult.allowed) {
      return NextResponse.json(
        { error: 'Too many submissions. Please wait a minute and try again.' },
        { status: 429 },
      );
    }
  } catch {
    return NextResponse.json(
      { error: 'Lead submissions are temporarily unavailable. Please try again later.' },
      { status: 503 },
    );
  }

  const leadId = nanoid(10);
  const email = parsed.data.email.toLowerCase();
  const company = parsed.data.company?.trim() || null;
  const role = parsed.data.role?.trim() || null;
  const spendBand = parsed.data.spendBand ?? null;
  const reportId = parsed.data.reportId?.trim() || null;

  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('leads').insert({
      id: leadId,
      email,
      company,
      role,
      spend_band: spendBand,
      report_id: reportId,
    });

    if (error) {
      // If a stale or temporary reportId fails the FK check, keep the lead without dropping it.
      if (error.code === '23503' && reportId !== null) {
        const retry = await supabase.from('leads').insert({
          id: leadId,
          email,
          company,
          role,
          spend_band: spendBand,
          report_id: null,
        });
        if (retry.error) {
          return NextResponse.json(
            { error: 'Could not save your request right now. Please try again.' },
            { status: 502 },
          );
        }
      } else {
        return NextResponse.json(
          { error: 'Could not save your request right now. Please try again.' },
          { status: 502 },
        );
      }
    }
  } catch {
    return NextResponse.json(
      { error: 'Lead storage is temporarily unavailable. Please try again later.' },
      { status: 503 },
    );
  }

  // Send transactional email via Resend; degrade gracefully if delivery fails.
  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const resendFrom = process.env.RESEND_FROM?.trim();

  if (!resendApiKey || !resendFrom) {
    return NextResponse.json(
      {
        ok: true,
        emailSent: false,
        note: 'Your request was saved, though email delivery is currently unavailable. Please bookmark this report link.',
      },
      { status: 201 },
    );
  }

  const baseUrl = getAppBaseUrl();
  const reportUrl = reportId
    ? `${baseUrl}/r/${encodeURIComponent(reportId)}`
    : `${baseUrl}/calculate`;
  const template = buildReportEmail(reportUrl, company ?? undefined);

  try {
    const resend = new Resend(resendApiKey);
    const { error: sendError } = await resend.emails.send({
      from: resendFrom,
      to: email,
      subject: template.subject,
      html: template.html,
      text: template.text,
    });

    if (sendError) {
      return NextResponse.json(
        {
          ok: true,
          emailSent: false,
          note: 'Your request was saved, though we could not send the email right now. Please bookmark this report link.',
        },
        { status: 201 },
      );
    }
  } catch {
    return NextResponse.json(
      {
        ok: true,
        emailSent: false,
        note: 'Your request was saved, though we could not send the email right now. Please bookmark this report link.',
      },
      { status: 201 },
    );
  }

  return NextResponse.json({ ok: true, emailSent: true }, { status: 201 });
}
