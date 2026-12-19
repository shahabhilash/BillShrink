import { nanoid } from 'nanoid';
import { NextResponse } from 'next/server';
import { z } from 'zod';

import { calculate } from '@/lib/engine';
import { reportRequestSchema, toEngineWorkloadLines } from '@/lib/schemas';
import { getClientIp, getDb, rateLimit, reports } from '@/lib/server';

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

  const parsed = reportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Validation failed.',
        details: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  const ip = getClientIp(request.headers);
  const maxPerMin = getRateLimitPerMin();
  try {
    const limitResult = await rateLimit(ip, 'reports', maxPerMin, 60);
    if (!limitResult.allowed) {
      return NextResponse.json(
        { error: 'Too many report requests. Please wait a minute and try again.' },
        { status: 429 },
      );
    }
  } catch {
    return NextResponse.json(
      { error: 'Report storage is temporarily unavailable. Please try again.' },
      { status: 503 },
    );
  }

  const workload = { lines: parsed.data.lines };
  let result;
  try {
    result = calculate(toEngineWorkloadLines(workload.lines));
  } catch {
    return NextResponse.json(
      { error: 'Unable to calculate report for the provided models.' },
      { status: 400 },
    );
  }

  const id = nanoid(10);
  const createdAt = new Date();

  try {
    const db = getDb();
    await db.insert(reports).values({
      id,
      workload,
      result,
      createdAt,
    });
  } catch {
    return NextResponse.json(
      { error: 'Report storage is temporarily unavailable. Please try again.' },
      { status: 503 },
    );
  }

  return NextResponse.json({ id, createdAt: createdAt.toISOString() }, { status: 201 });
}
