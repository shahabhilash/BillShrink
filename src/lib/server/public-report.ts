import 'server-only';

import { z } from 'zod';

import type { Provider, TaskType } from '@/data/models';
import type { Report } from '@/lib/engine';
import { reportSchema, workloadFormSchema } from '@/lib/schemas';

import { getSupabaseAdmin } from './supabase';

export interface PublicWorkloadSummary {
  readonly id: string;
  readonly provider: Provider;
  readonly modelId: string;
  readonly taskType: TaskType;
  readonly requestsPerMonth: number;
  readonly avgInputTokens: number;
  readonly avgOutputTokens: number;
}

export interface PublicReportPayload {
  readonly id: string;
  readonly createdAt: string;
  readonly workloads: readonly PublicWorkloadSummary[];
  readonly report: Report;
}

const rawReportRowSchema = z.object({
  id: z.string().min(1).max(64),
  created_at: z.string().min(1),
  workload: z.unknown(),
  result: z.unknown(),
});

/**
 * Strictly projects a database report row onto a public-safe payload containing
 * only models, volumes, and deterministic savings — never `email`, `company`, or
 * any other lead/PII fields even if injected into raw objects.
 */
export function toPublicReportPayload(rawRow: unknown): PublicReportPayload | null {
  const rowParsed = rawReportRowSchema.safeParse(rawRow);
  if (!rowParsed.success) {
    return null;
  }

  const reportParsed = reportSchema.safeParse(rowParsed.data.result);
  if (!reportParsed.success) {
    return null;
  }

  const workloadParsed = workloadFormSchema.safeParse(rowParsed.data.workload);
  const workloads: PublicWorkloadSummary[] = workloadParsed.success
    ? workloadParsed.data.lines.map((line) => ({
        id: line.id,
        provider: line.provider,
        modelId: line.modelId,
        taskType: line.taskType,
        requestsPerMonth: line.requestsPerMonth,
        avgInputTokens: line.avgInputTokens,
        avgOutputTokens: line.avgOutputTokens,
      }))
    : [];

  return {
    id: rowParsed.data.id,
    createdAt: rowParsed.data.created_at,
    workloads,
    report: reportParsed.data,
  };
}

export async function fetchPublicReport(reportId: string): Promise<PublicReportPayload | null> {
  const id = reportId.trim();
  if (!id || id.length > 64) {
    return null;
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('reports')
      .select('id, created_at, workload, result')
      .eq('id', id)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    return toPublicReportPayload(data);
  } catch {
    return null;
  }
}

export function getAppBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (raw && (raw.startsWith('https://') || raw.startsWith('http://'))) {
    return raw.replace(/\/+$/, '');
  }
  return 'http://localhost:3000';
}
