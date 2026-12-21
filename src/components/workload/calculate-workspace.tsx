'use client';

import { useCallback, useEffect, useState } from 'react';
import { Calculator, Loader2 } from 'lucide-react';
import { LazyMotion, domAnimation, m, useReducedMotion } from 'motion/react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MOTION_DURATION, MOTION_EASE } from '@/lib/motion';
import { MAX_WORKLOAD_LINES, type WorkloadFormValues, type WorkloadLineInput } from '@/lib/schemas';

import { CsvImportPanel } from './csv-import-panel';
import { IntakePanel } from './intake-panel';
import { WorkloadForm } from './workload-form';

type WorkspaceMode = 'describe' | 'manual';

interface ExternalDraft {
  readonly version: number;
  readonly values: WorkloadFormValues;
}

const FORM_ID = 'workload-form';

export function CalculateWorkspace() {
  const [mode, setMode] = useState<WorkspaceMode>('manual');
  const [externalDraft, setExternalDraft] = useState<ExternalDraft | null>(null);
  const [confirmedNotice, setConfirmedNotice] = useState(false);
  const [status, setStatus] = useState({ progressPct: 100, lineCount: 1, isSubmitting: false });
  const shouldReduceMotion = useReducedMotion();

  // Auto-open "Describe it" when arriving via the one-click demo link (`/calculate?demo=1`).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') === '1') {
      setMode('describe');
    }
  }, []);

  const handleStatusChange = useCallback(
    (next: { progressPct: number; lineCount: number; isSubmitting: boolean }) => {
      setStatus(next);
    },
    [],
  );

  function handleConfirmLines(lines: WorkloadLineInput[]): void {
    setExternalDraft((prev) => ({
      version: (prev?.version ?? 0) + 1,
      values: { lines },
    }));
    setConfirmedNotice(true);
    setMode('manual');
  }

  function handleTabKeyDown(event: React.KeyboardEvent<HTMLDivElement>): void {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      setMode((prev) => (prev === 'describe' ? 'manual' : 'describe'));
    }
  }

  const pillTransition = shouldReduceMotion
    ? { duration: 0.01 }
    : { duration: MOTION_DURATION.fast, ease: MOTION_EASE };

  return (
    <LazyMotion features={domAnimation}>
      <div className="space-y-6">
        {/* Animated segmented control */}
        <div
          role="tablist"
          aria-label="Calculator input mode"
          onKeyDown={handleTabKeyDown}
          className="inline-grid w-full max-w-sm grid-cols-2 rounded-lg border border-border bg-muted p-1"
        >
          {(
            [
              { id: 'describe', label: 'Describe it' },
              { id: 'manual', label: 'Fill manually' },
            ] as const
          ).map((tab) => {
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                id={`tab-${tab.id}`}
                aria-selected={active}
                aria-controls={`panel-${tab.id}`}
                onClick={() => setMode(tab.id)}
                className={`relative z-10 min-h-[44px] rounded-md px-3 text-sm font-semibold transition-colors duration-fast ease-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 ${
                  active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {active && (
                  <m.span
                    layoutId="calc-mode-pill"
                    transition={pillTransition}
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 rounded-md bg-card shadow-sm"
                  />
                )}
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Two-column desktop layout / stacked mobile layout */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          <div className="space-y-6 lg:col-span-8">
            <div
              id="panel-describe"
              role="tabpanel"
              aria-labelledby="tab-describe"
              className={mode === 'describe' ? 'block' : 'hidden'}
            >
              <IntakePanel onConfirm={handleConfirmLines} />
              <CsvImportPanel onImport={handleConfirmLines} />
            </div>

            <div
              id="panel-manual"
              role="tabpanel"
              aria-labelledby="tab-manual"
              className={mode === 'manual' ? 'block' : 'hidden'}
            >
              {confirmedNotice && (
                <p
                  role="status"
                  className="mb-4 rounded-md border border-success/30 bg-success-subtle px-3 py-2 text-sm text-success"
                >
                  Workload lines loaded below. Review them and click{' '}
                  <strong>Calculate savings</strong> when ready.
                </p>
              )}

              <WorkloadForm
                formId={FORM_ID}
                externalDraft={externalDraft}
                onStatusChange={handleStatusChange}
              />
            </div>
          </div>

          {/* Sticky desktop sidebar: completeness progress + quick summary */}
          <aside
            aria-label="Form completion and actions"
            className="hidden lg:sticky lg:top-24 lg:col-span-4 lg:block"
          >
            <Card className="border-border shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Audit readiness</CardTitle>
                <CardDescription>
                  Everything stays in this tab and clears when closed.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-muted-foreground">Form completeness</span>
                    <span className="font-semibold tabular-nums text-foreground">
                      {status.progressPct}%
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label="Form completeness"
                    aria-valuenow={status.progressPct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-2 w-full overflow-hidden rounded-full bg-muted"
                  >
                    <div
                      className="h-full origin-left rounded-full bg-primary transition-transform duration-normal ease-brand"
                      style={{ transform: `scaleX(${status.progressPct / 100})` }}
                    />
                  </div>
                </div>

                <dl className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-md bg-muted/60 p-3">
                    <dt className="text-muted-foreground">Workload lines</dt>
                    <dd className="mt-1 font-display text-lg font-bold tabular-nums text-foreground">
                      {status.lineCount} / {MAX_WORKLOAD_LINES}
                    </dd>
                  </div>
                  <div className="rounded-md bg-muted/60 p-3">
                    <dt className="text-muted-foreground">Calculation</dt>
                    <dd className="mt-1 text-sm font-semibold text-foreground">Deterministic</dd>
                  </div>
                </dl>

                <Button
                  type={mode === 'manual' ? 'submit' : 'button'}
                  form={mode === 'manual' ? FORM_ID : undefined}
                  onClick={mode === 'describe' ? () => setMode('manual') : undefined}
                  size="lg"
                  disabled={status.isSubmitting}
                  className="w-full"
                >
                  {status.isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Calculating...
                    </>
                  ) : mode === 'describe' ? (
                    'Review manual form'
                  ) : (
                    <>
                      <Calculator className="h-4 w-4" aria-hidden="true" />
                      Calculate savings
                    </>
                  )}
                </Button>

                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Levers apply sequentially: downgrade → routing → caching → batch → Meterline
                  committed discount (20%). Zero double-counting.
                </p>
              </CardContent>
            </Card>
          </aside>
        </div>

        {/* Sticky mobile bottom action bar */}
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 p-3 backdrop-blur-md lg:hidden">
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-muted-foreground">
                  {status.lineCount} {status.lineCount === 1 ? 'line' : 'lines'}
                </span>
                <span className="font-semibold tabular-nums text-foreground">
                  {status.progressPct}% complete
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Form completeness"
                aria-valuenow={status.progressPct}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full origin-left rounded-full bg-primary transition-transform duration-normal ease-brand"
                  style={{ transform: `scaleX(${status.progressPct / 100})` }}
                />
              </div>
            </div>

            <Button
              type={mode === 'manual' ? 'submit' : 'button'}
              form={mode === 'manual' ? FORM_ID : undefined}
              onClick={mode === 'describe' ? () => setMode('manual') : undefined}
              disabled={status.isSubmitting}
              className="shrink-0"
            >
              {status.isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : mode === 'describe' ? (
                'Next: review'
              ) : (
                <>
                  <Calculator className="h-4 w-4" aria-hidden="true" />
                  Calculate
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </LazyMotion>
  );
}
