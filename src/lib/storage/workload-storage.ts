import { z } from 'zod';

import type { Report } from '@/lib/engine';
import { reportSchema, workloadFormSchema, type WorkloadFormValues } from '@/lib/schemas';

export const WORKLOAD_STORAGE_KEY = 'billshrink:workload-form:v1';
export const TEMP_REPORT_STORAGE_KEY = 'billshrink:temp-report:v1';

const storedReportPayloadSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  report: reportSchema,
});

export interface StoredReportPayload {
  readonly id: string;
  readonly createdAt: string;
  readonly report: Report;
}

export function loadWorkloadDraft(): WorkloadFormValues | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(WORKLOAD_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    const result = workloadFormSchema.safeParse(parsed);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function saveWorkloadDraft(values: WorkloadFormValues): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(WORKLOAD_STORAGE_KEY, JSON.stringify(values));
  } catch {
    // Ignore quota or private-browsing storage errors.
  }
}

export function saveTempReport(payload: StoredReportPayload): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.sessionStorage.setItem(TEMP_REPORT_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage errors.
  }
}

export function loadTempReport(): StoredReportPayload | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const raw = window.sessionStorage.getItem(TEMP_REPORT_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    const result = storedReportPayloadSchema.safeParse(parsed);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
