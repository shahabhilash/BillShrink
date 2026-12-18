import { nanoid } from 'nanoid';
import { NextResponse } from 'next/server';

import { calculate } from '@/lib/engine';
import { reportRequestSchema, toEngineWorkloadLines } from '@/lib/schemas';

/**
 * Stub report API endpoint.
 * Validates the payload with Zod, runs deterministic cost math, and returns
 * a temporary report ID without database persistence yet.
 */
export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body' }, { status: 400 });
  }

  const parsed = reportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Validation failed',
        details: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  const report = calculate(toEngineWorkloadLines(parsed.data.lines));
  const id = nanoid(10);

  return NextResponse.json(
    {
      id,
      status: 'stub',
      createdAt: new Date().toISOString(),
      report,
    },
    { status: 201 },
  );
}
