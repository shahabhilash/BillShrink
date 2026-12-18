'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { Calculator, Loader2, Plus } from 'lucide-react';
import { nanoid } from 'nanoid';
import { useFieldArray, useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { calculate } from '@/lib/engine';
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

interface WorkloadFormProps {
  externalDraft?: {
    readonly version: number;
    readonly values: WorkloadFormValues;
  } | null;
}

export function WorkloadForm({ externalDraft = null }: WorkloadFormProps) {
  const router = useRouter();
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

  // Apply user-confirmed lines from the AI intake review table.
  useEffect(() => {
    if (!externalDraft) {
      return;
    }
    reset(externalDraft.values);
    saveWorkloadDraft(externalDraft.values);
  }, [externalDraft, reset]);

  // Persist every form update to localStorage once initial hydration completes.
  useEffect(() => {
    if (!hydrated) {
      return;
    }

    const subscription = watch((values) => {
      const parsed = workloadFormSchema.safeParse(values);
      if (parsed.success) {
        saveWorkloadDraft(parsed.data);
      } else if (Array.isArray(values.lines)) {
        // Save raw draft even when a user is mid-edit (e.g. clearing a number input).
        try {
          window.localStorage.setItem(WORKLOAD_STORAGE_KEY, JSON.stringify(values));
        } catch {
          // Ignore storage errors.
        }
      }
    });

    return () => subscription.unsubscribe();
  }, [hydrated, watch]);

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
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      <div className="space-y-4">
        {fields.map((field, index) => (
          <WorkloadLineCard
            key={field.id}
            index={index}
            canRemove={fields.length > 1}
            onRemove={() => remove(index)}
            register={register}
            setValue={setValue}
            errors={errors.lines}
          />
        ))}
      </div>

      {errors.lines?.root?.message && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {errors.lines.root.message}
        </p>
      )}

      {submitError && (
        <div
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {submitError}
        </div>
      )}

      <div className="flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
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

        <Button type="submit" size="lg" disabled={isSubmitting} className="w-full sm:w-auto">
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
