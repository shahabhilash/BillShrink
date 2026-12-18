'use client';

import { useState } from 'react';

import type { WorkloadFormValues, WorkloadLineInput } from '@/lib/schemas';

import { CsvImportPanel } from './csv-import-panel';
import { IntakePanel } from './intake-panel';
import { WorkloadForm } from './workload-form';

interface ExternalDraft {
  readonly version: number;
  readonly values: WorkloadFormValues;
}

export function CalculateWorkspace() {
  const [externalDraft, setExternalDraft] = useState<ExternalDraft | null>(null);
  const [confirmedNotice, setConfirmedNotice] = useState(false);

  function handleConfirmLines(lines: WorkloadLineInput[]): void {
    setExternalDraft((prev) => ({
      version: (prev?.version ?? 0) + 1,
      values: { lines },
    }));
    setConfirmedNotice(true);
  }

  return (
    <div>
      <IntakePanel onConfirm={handleConfirmLines} />
      <CsvImportPanel onImport={handleConfirmLines} />

      {confirmedNotice && (
        <p
          role="status"
          className="mb-4 rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-900"
        >
          Workload lines loaded into the form below. Review them and click{' '}
          <strong>Calculate savings</strong> when ready.
        </p>
      )}

      <WorkloadForm externalDraft={externalDraft} />
    </div>
  );
}
