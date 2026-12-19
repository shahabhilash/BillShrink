'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { Calculator, Loader2, Plus } from 'lucide-react';
import { AnimatePresence, LazyMotion, domAnimation, m, useReducedMotion } from 'motion/react';
import { nanoid } from 'nanoid';
import { useFieldArray, useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { calculate } from '@/lib/engine';
import { resolveFadeUpVariants } from '@/lib/motion';
import {
  MAX_WORKLOAD_LINES,
  toEngineWorkloadLines,
  workloadFormSchema,
  type WorkloadFormValues,
  type WorkloadLineInput,
} from '@/lib/schemas';
import {
  WORKLOAD_STORAGE_KEY,
  loadWorkloadDraft,
  saveTempReport,
  saveWorkloadDraft,
} from '@/lib/storage/workload-storage';

import { WorkloadLineCard } from './workload-line-card';

function createDefaultLine(): WorkloadLineInput {
  return {
    id: nanoid(8),
    label: '',
    provider: 'openai',
    modelId: 'gpt-6.3-astra',
    requestsPerMonth: 50_000,
    avgInputTokens: 1500,
    avgOutputTokens: 400,
    taskType: 'chat',
    qualityRequirement: 'good enough',
    repeatedPrefixPct: 40,
    batchablePct: 20,
  };
}

function computeCompleteness(values: Partial<WorkloadFormValues>): number {
  const lines = values.lines;
  if (!Array.isArray(lines) || lines.length === 0) {
    return 0;
  }

  let totalFields = 0;
  let filledFields = 0;

  for (const line of lines) {
    if (!line) {
      continue;
    }
    const checks = [
      Boolean(line.modelId),
      Boolean(line.provider),
      Number(line.requestsPerMonth) >= 1,
      Number(line.avgInputTokens) >= 1,
      Number(line.avgOutputTokens) >= 1,
      Boolean(line.taskType),
      Boolean(line.qualityRequirement),
      line.repeatedPrefixPct !== undefined &&
        Number.isFinite(Number(line.repeatedPrefixPct)) &&
        Number(line.repeatedPrefixPct) >= 0 &&
        Number(line.repeatedPrefixPct) <= 100,
      line.batchablePct !== undefined &&
        Number.isFinite(Number(line.batchablePct)) &&
        Number(line.batchablePct) >= 0 &&
        Number(line.batchablePct) <= 100,
    ];
    totalFields += checks.length;
    filledFields += checks.filter(Boolean).length;
  }

  if (totalFields === 0) {
    return 0;
  }
  return Math.round((filledFields / totalFields) * 100);
}

interface WorkloadFormProps {
  formId?: string;
  externalDraft?: {
    readonly version: number;
    readonly values: WorkloadFormValues;
  } | null;
  onStatusChange?: (status: {
    progressPct: number;
    lineCount: number;
    isSubmitting: boolean;
  }) => void;
}

export function WorkloadForm({
  formId = 'workload-form',
  externalDraft = null,
  onStatusChange,
}: WorkloadFormProps) {
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();
  const cardVariants = resolveFadeUpVariants(shouldReduceMotion);
  const [hydrated, setHydrated] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<WorkloadFormValues>({
    resolver: zodResolver(workloadFormSchema),
    defaultValues: {
      lines: [createDefaultLine()],
    },
    mode: 'onBlur',
  });

  const {
    control,
    register,
    setValue,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = form;

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'lines',
  });

  // Restore draft strictly on the client after mount to avoid SSR hydration mismatches.
  useEffect(() => {
    const draft = loadWorkloadDraft();
    if (draft) {
      reset(draft);
    }
    setHydrated(true);
  }, [reset]);

  // Apply user-confirmed lines from AI intake or CSV import.
  useEffect(() => {
    if (!externalDraft) {
      return;
    }
    reset(externalDraft.values);
    saveWorkloadDraft(externalDraft.values);
  }, [externalDraft, reset]);

  // Persist every form update to localStorage and report progress once hydrated.
  useEffect(() => {
    if (!hydrated) {
      return;
    }

    onStatusChange?.({
      progressPct: computeCompleteness(form.getValues()),
      lineCount: fields.length,
      isSubmitting,
    });

    const subscription = watch((values) => {
      onStatusChange?.({
        progressPct: computeCompleteness(values as Partial<WorkloadFormValues>),
        lineCount: Array.isArray(values.lines) ? values.lines.length : fields.length,
        isSubmitting,
      });

      const parsed = workloadFormSchema.safeParse(values);
      if (parsed.success) {
        saveWorkloadDraft(parsed.data);
      } else if (Array.isArray(values.lines)) {
        try {
          window.localStorage.setItem(WORKLOAD_STORAGE_KEY, JSON.stringify(values));
        } catch {
          // Ignore storage errors.
        }
      }
    });

    return () => subscription.unsubscribe();
  }, [hydrated, watch, fields.length, isSubmitting, onStatusChange, form]);

  async function onSubmit(values: WorkloadFormValues): Promise<void> {
    setSubmitError(null);
    saveWorkloadDraft(values);

    let localReport;
    try {
      localReport = calculate(toEngineWorkloadLines(values.lines));
    } catch {
      setSubmitError('One or more selected models are unavailable. Please review your lines.');
      return;
    }

    try {
      const response = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });

      if (!response.ok) {
        const errorBody: unknown = await response.json().catch(() => null);
        const message =
          typeof errorBody === 'object' &&
          errorBody !== null &&
          'error' in errorBody &&
          typeof errorBody.error === 'string'
            ? errorBody.error
            : 'Unable to save report right now. Please try again.';
        setSubmitError(message);
        return;
      }

      const data: unknown = await response.json();
      if (
        typeof data !== 'object' ||
        data === null ||
        !('id' in data) ||
        typeof data.id !== 'string' ||
        data.id.length === 0
      ) {
        setSubmitError('Report created without a valid ID. Please try again.');
        return;
      }

      const createdAt =
        'createdAt' in data && typeof data.createdAt === 'string'
          ? data.createdAt
          : new Date().toISOString();

      saveTempReport({
        id: data.id,
        createdAt,
        report: localReport,
      });

      router.push(`/r/${data.id}`);
    } catch {
      setSubmitError('Network error while contacting the report API. Please try again.');
    }
  }

  return (
    <form id={formId} onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      <LazyMotion features={domAnimation}>
        <div className="space-y-4">
          <AnimatePresence initial={false}>
            {fields.map((field, index) => (
              <m.div
                key={field.id}
                initial="hidden"
                animate="visible"
                exit="exit"
                variants={cardVariants}
              >
                <WorkloadLineCard
                  index={index}
                  canRemove={fields.length > 1}
                  onRemove={() => remove(index)}
                  register={register}
                  setValue={setValue}
                  errors={errors.lines}
                />
              </m.div>
            ))}
          </AnimatePresence>
        </div>
      </LazyMotion>

      {errors.lines?.root?.message && (
        <p role="alert" className="animate-shake-once text-sm font-medium text-destructive">
          {errors.lines.root.message}
        </p>
      )}

      {submitError && (
        <div
          role="alert"
          className="animate-shake-once rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {submitError}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => append(createDefaultLine())}
            disabled={fields.length >= MAX_WORKLOAD_LINES}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add workload line
          </Button>
          <span className="text-xs text-muted-foreground">
            {fields.length} / {MAX_WORKLOAD_LINES} lines
          </span>
        </div>

        <Button type="submit" size="lg" disabled={isSubmitting} className="hidden lg:inline-flex">
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Calculating...
            </>
          ) : (
            <>
              <Calculator className="h-4 w-4" aria-hidden="true" />
              Calculate savings
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
