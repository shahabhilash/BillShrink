import { nanoid } from 'nanoid';
import { NextResponse } from 'next/server';

import { calculate } from '@/lib/engine';
import { reportRequestSchema, toEngineWorkloadLines } from '@/lib/schemas';
import { getSupabaseAdmin } from '@/lib/server';

/**
 * Validates the submitted workload lines with Zod, recomputes the entire cost
 * optimization report SERVER-SIDE (never trusting client totals), persists the
 * report to Supabase, and returns the generated `nanoid(10)` report ID.
 */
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

  // Always recompute deterministically on the server — ignore any client-sent cost/result fields.
  const workload = { lines: parsed.data.lines };
  const result = calculate(toEngineWorkloadLines(workload.lines));
  const id = nanoid(10);
  const createdAt = new Date().toISOString();

  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('reports').insert({
      id,
      workload,
      result,
      created_at: createdAt,
    });

    if (error) {
      return NextResponse.json(
        { error: 'Unable to save report right now. Please try again.' },
        { status: 502 },
      );
    }
  } catch {
    return NextResponse.json(
      { error: 'Report storage is temporarily unavailable. Please try again.' },
      { status: 503 },
    );
  }

  return NextResponse.json({ id, createdAt }, { status: 201 });
}
