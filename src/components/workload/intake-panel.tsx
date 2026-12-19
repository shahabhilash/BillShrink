'use client';

import { useEffect, useState } from 'react';
import { Check, Loader2, Trash2, X } from 'lucide-react';
import { LazyMotion, domAnimation, m, useReducedMotion } from 'motion/react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { EXAMPLE_WORKLOAD_DESCRIPTION } from '@/data/demo';
import { getModelById } from '@/data/models';
import { MOTION_EASE, staggerContainerVariants, staggerItemVariants } from '@/lib/motion';
import {
  MAX_INTAKE_CHARS,
  QUALITY_REQUIREMENT_LABELS,
  QUALITY_REQUIREMENT_VALUES,
  TASK_TYPE_LABELS,
  TASK_TYPE_VALUES,
  getGroupedModels,
  intakeErrorResponseSchema,
  intakeLineToFormLine,
  intakeSuccessResponseSchema,
  type IntakeLineOutput,
  type IntakeTrackedField,
  type WorkloadLineInput,
} from '@/lib/schemas';

const GROUPED_MODELS = getGroupedModels();

const LOADING_MESSAGES = [
  'Reading your workload description...',
  'Matching models to the verified pricing registry...',
  'Extracting volumes, token hints, and caching share...',
  'Validating every extracted field...',
] as const;

const COMPACT_SELECT =
  'h-10 w-full min-w-[140px] rounded-md border border-input bg-background px-2 text-xs text-foreground ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1';

interface IntakePanelProps {
  onConfirm: (lines: WorkloadLineInput[]) => void;
}

function InferredBadge({ show }: { show: boolean }) {
  if (!show) {
    return null;
  }
  return (
    <span className="animate-badge-pulse-once ml-1 inline-flex items-center rounded border border-warning/40 bg-warning-subtle px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-warning">
      inferred
    </span>
  );
}

export function IntakePanel({ onConfirm }: IntakePanelProps) {
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const [reviewLines, setReviewLines] = useState<IntakeLineOutput[] | null>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (!isLoading) {
      setLoadingMsgIdx(0);
      return;
    }
    const interval = window.setInterval(() => {
      setLoadingMsgIdx((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 1800);
    return () => window.clearInterval(interval);
  }, [isLoading]);

  const charCount = description.length;
  const isOverLimit = charCount > MAX_INTAKE_CHARS;

  // Support one-click demo link from `/` (`/calculate?demo=1`) without SSR hydration mismatch.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') === '1') {
      setDescription(EXAMPLE_WORKLOAD_DESCRIPTION);
    }
  }, []);

  function isInferred(line: IntakeLineOutput, field: IntakeTrackedField): boolean {
    return line.inferredFields.includes(field) || line.fieldSources[field] === 'inferred';
  }

  function updateReviewLine<K extends keyof IntakeLineOutput>(
    index: number,
    key: K,
    value: IntakeLineOutput[K],
  ): void {
    setReviewLines((prev) => {
      if (!prev) {
        return prev;
      }
      return prev.map((line, i) => {
        if (i !== index) {
          return line;
        }
        const updated: IntakeLineOutput = { ...line, [key]: value };
        // Editing a field marks it as user-confirmed (no longer inferred).
        if ((updated.inferredFields as readonly string[]).includes(key)) {
          updated.inferredFields = updated.inferredFields.filter((f) => f !== key);
          if (key in updated.fieldSources) {
            const trackedKey = key as IntakeTrackedField;
            updated.fieldSources = { ...updated.fieldSources, [trackedKey]: 'stated' };
          }
        }
        return updated;
      });
    });
  }

  function handleModelChange(index: number, modelId: string): void {
    const selected = getModelById(modelId);
    if (!selected) {
      return;
    }
    setReviewLines((prev) => {
      if (!prev) {
        return prev;
      }
      return prev.map((line, i) => {
        if (i !== index) {
          return line;
        }
        return {
          ...line,
          provider: selected.provider,
          modelId: selected.id,
          fieldSources: {
            ...line.fieldSources,
            provider: 'stated',
            modelId: 'stated',
          },
          inferredFields: line.inferredFields.filter((f) => f !== 'provider' && f !== 'modelId'),
        };
      });
    });
  }

  function removeReviewLine(index: number): void {
    setReviewLines((prev) => {
      if (!prev) {
        return prev;
      }
      const next = prev.filter((_, i) => i !== index);
      return next.length > 0 ? next : null;
    });
  }

  async function handleParse(): Promise<void> {
    const trimmed = description.trim();
    if (!trimmed) {
      setErrorMessage('Enter a short description of your LLM workload first.');
      return;
    }
    if (trimmed.length > MAX_INTAKE_CHARS) {
      setErrorMessage(`Description must be ${MAX_INTAKE_CHARS} characters or fewer.`);
      return;
    }

    setErrorMessage(null);
    setFallbackNotice(null);
    setReviewLines(null);
    setIsLoading(true);

    try {
      const response = await fetch('/api/intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: trimmed }),
      });

      const body: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const parsedError = intakeErrorResponseSchema.safeParse(body);
        if (parsedError.success) {
          setErrorMessage(
            `${parsedError.data.error.message} (code: ${parsedError.data.error.code})`,
          );
        } else {
          setErrorMessage(
            'Could not parse your description right now. You can fill in the manual form below.',
          );
        }
        return;
      }

      const parsedSuccess = intakeSuccessResponseSchema.safeParse(body);
      if (!parsedSuccess.success) {
        setErrorMessage(
          'Received an unexpected response from the parser. Please use the manual form below.',
        );
        return;
      }

      if (parsedSuccess.data.fallback) {
        const pct = Math.round(parsedSuccess.data.fallback.confidence * 100);
        setFallbackNotice(
          `AI parser unavailable (${parsedSuccess.data.fallback.reason}) — used deterministic rule-based parser (${pct}% confidence). Review every "inferred" badge carefully.`,
        );
      }
      setReviewLines(parsedSuccess.data.lines);
    } catch {
      setErrorMessage(
        'Network error while parsing. The manual calculator below works completely offline from AI.',
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleConfirm(): void {
    if (!reviewLines || reviewLines.length === 0) {
      return;
    }
    onConfirm(reviewLines.map(intakeLineToFormLine));
    setFallbackNotice(null);
    setReviewLines(null);
  }

  return (
    <section aria-label="AI workload intake" className="mb-8 space-y-4">
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-lg">Describe your workload (optional)</CardTitle>
              <CardDescription>
                Paste a plain-English summary and review the extracted lines before calculating.
                Leave blank to use the manual form below.
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setDescription(EXAMPLE_WORKLOAD_DESCRIPTION);
                setErrorMessage(null);
              }}
              className="w-fit"
            >
              Use example
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="intake-description">Workload description</Label>
            <textarea
              id="intake-description"
              rows={4}
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                if (errorMessage) {
                  setErrorMessage(null);
                }
              }}
              placeholder={EXAMPLE_WORKLOAD_DESCRIPTION}
              aria-invalid={isOverLimit}
              aria-describedby="intake-description-hint"
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            />
            <div className="flex items-center justify-between text-xs">
              <p id="intake-description-hint" className="text-muted-foreground">
                AI only extracts fields — all cost math runs deterministically.
              </p>
              <span
                className={isOverLimit ? 'font-medium text-destructive' : 'text-muted-foreground'}
              >
                {charCount} / {MAX_INTAKE_CHARS}
              </span>
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
            >
              {errorMessage}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              onClick={handleParse}
              disabled={isLoading || isOverLimit}
              size="sm"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Parsing workload...
                </>
              ) : (
                'Extract workload lines'
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {isLoading && (
        <Card role="status" aria-live="polite" className="border-border">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
              <span>{LOADING_MESSAGES[loadingMsgIdx]}</span>
            </CardTitle>
            <CardDescription>
              All extracted values will be shown for your review before anything calculates.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-3/4" />
          </CardContent>
        </Card>
      )}

      {reviewLines && (
        <LazyMotion features={domAnimation}>
          <Card className="border-warning/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Review extracted lines before calculating</CardTitle>
              {fallbackNotice && (
                <p
                  role="status"
                  className="rounded-md border border-warning/40 bg-warning-subtle px-3 py-2 text-xs text-warning"
                >
                  {fallbackNotice}
                </p>
              )}
              <CardDescription>
                Fields marked{' '}
                <span className="inline-flex items-center rounded border border-warning/40 bg-warning-subtle px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-warning">
                  inferred
                </span>{' '}
                were assumed because they were not stated in your description. Edit any value to
                confirm it, then load lines into the calculator below.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground">
                      <th className="pb-2 pr-3 font-medium">Label</th>
                      <th className="pb-2 pr-3 font-medium">Model</th>
                      <th className="pb-2 pr-3 font-medium">Requests/mo</th>
                      <th className="pb-2 pr-3 font-medium">In tok</th>
                      <th className="pb-2 pr-3 font-medium">Out tok</th>
                      <th className="pb-2 pr-3 font-medium">Task</th>
                      <th className="pb-2 pr-3 font-medium">Quality</th>
                      <th className="pb-2 pr-3 font-medium">Prefix %</th>
                      <th className="pb-2 pr-3 font-medium">Batch %</th>
                      <th className="pb-2 font-medium">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <m.tbody
                    initial={shouldReduceMotion ? false : 'hidden'}
                    animate="visible"
                    variants={staggerContainerVariants}
                    className="divide-y divide-border"
                  >
                    {reviewLines.map((line, index) => (
                      <m.tr
                        key={`${line.modelId}-${index}`}
                        variants={shouldReduceMotion ? undefined : staggerItemVariants}
                        transition={{ duration: 0.22, ease: MOTION_EASE }}
                        className="align-top"
                      >
                        <td className="py-2.5 pr-3">
                          <Input
                            aria-label={`Extracted line ${index + 1} label`}
                            className="h-9 min-w-[120px] text-xs"
                            value={line.label ?? ''}
                            onChange={(e) => updateReviewLine(index, 'label', e.target.value)}
                          />
                        </td>
                        <td className="py-2.5 pr-3">
                          <select
                            aria-label={`Extracted line ${index + 1} model`}
                            className={COMPACT_SELECT}
                            value={line.modelId}
                            onChange={(e) => handleModelChange(index, e.target.value)}
                          >
                            {GROUPED_MODELS.map((group) => (
                              <optgroup key={group.provider} label={group.label}>
                                {group.models.map((model) => (
                                  <option key={model.id} value={model.id}>
                                    {model.name}
                                  </option>
                                ))}
                              </optgroup>
                            ))}
                          </select>
                          <div className="mt-1">
                            <InferredBadge
                              show={isInferred(line, 'modelId') || isInferred(line, 'provider')}
                            />
                          </div>
                        </td>
                        <td className="py-2.5 pr-3">
                          <Input
                            aria-label={`Extracted line ${index + 1} requests per month`}
                            type="number"
                            min={1}
                            className="h-9 w-24 text-xs"
                            value={line.requestsPerMonth}
                            onChange={(e) =>
                              updateReviewLine(
                                index,
                                'requestsPerMonth',
                                Math.max(1, Number(e.target.value) || 1),
                              )
                            }
                          />
                          <div className="mt-1">
                            <InferredBadge show={isInferred(line, 'requestsPerMonth')} />
                          </div>
                        </td>
                        <td className="py-2.5 pr-3">
                          <Input
                            aria-label={`Extracted line ${index + 1} average input tokens`}
                            type="number"
                            min={1}
                            className="h-9 w-20 text-xs"
                            value={line.avgInputTokens}
                            onChange={(e) =>
                              updateReviewLine(
                                index,
                                'avgInputTokens',
                                Math.max(1, Number(e.target.value) || 1),
                              )
                            }
                          />
                          <div className="mt-1">
                            <InferredBadge show={isInferred(line, 'avgInputTokens')} />
                          </div>
                        </td>
                        <td className="py-2.5 pr-3">
                          <Input
                            aria-label={`Extracted line ${index + 1} average output tokens`}
                            type="number"
                            min={1}
                            className="h-9 w-20 text-xs"
                            value={line.avgOutputTokens}
                            onChange={(e) =>
                              updateReviewLine(
                                index,
                                'avgOutputTokens',
                                Math.max(1, Number(e.target.value) || 1),
                              )
                            }
                          />
                          <div className="mt-1">
                            <InferredBadge show={isInferred(line, 'avgOutputTokens')} />
                          </div>
                        </td>
                        <td className="py-2.5 pr-3">
                          <select
                            aria-label={`Extracted line ${index + 1} task type`}
                            className={COMPACT_SELECT}
                            value={line.taskType}
                            onChange={(e) =>
                              updateReviewLine(
                                index,
                                'taskType',
                                e.target.value as IntakeLineOutput['taskType'],
                              )
                            }
                          >
                            {TASK_TYPE_VALUES.map((task) => (
                              <option key={task} value={task}>
                                {TASK_TYPE_LABELS[task]}
                              </option>
                            ))}
                          </select>
                          <div className="mt-1">
                            <InferredBadge show={isInferred(line, 'taskType')} />
                          </div>
                        </td>
                        <td className="py-2.5 pr-3">
                          <select
                            aria-label={`Extracted line ${index + 1} quality requirement`}
                            className={COMPACT_SELECT}
                            value={line.qualityRequirement}
                            onChange={(e) =>
                              updateReviewLine(
                                index,
                                'qualityRequirement',
                                e.target.value as IntakeLineOutput['qualityRequirement'],
                              )
                            }
                          >
                            {QUALITY_REQUIREMENT_VALUES.map((quality) => (
                              <option key={quality} value={quality}>
                                {QUALITY_REQUIREMENT_LABELS[quality]}
                              </option>
                            ))}
                          </select>
                          <div className="mt-1">
                            <InferredBadge show={isInferred(line, 'qualityRequirement')} />
                          </div>
                        </td>
                        <td className="py-2.5 pr-3">
                          <Input
                            aria-label={`Extracted line ${index + 1} repeated prefix percent`}
                            type="number"
                            min={0}
                            max={100}
                            className="h-9 w-16 text-xs"
                            value={line.repeatedPrefixPct}
                            onChange={(e) =>
                              updateReviewLine(
                                index,
                                'repeatedPrefixPct',
                                Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                              )
                            }
                          />
                          <div className="mt-1">
                            <InferredBadge show={isInferred(line, 'repeatedPrefixPct')} />
                          </div>
                        </td>
                        <td className="py-2.5 pr-3">
                          <Input
                            aria-label={`Extracted line ${index + 1} batchable percent`}
                            type="number"
                            min={0}
                            max={100}
                            className="h-9 w-16 text-xs"
                            value={line.batchablePct}
                            onChange={(e) =>
                              updateReviewLine(
                                index,
                                'batchablePct',
                                Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                              )
                            }
                          />
                          <div className="mt-1">
                            <InferredBadge show={isInferred(line, 'batchablePct')} />
                          </div>
                        </td>
                        <td className="py-2.5">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Remove extracted line ${index + 1}`}
                            onClick={() => removeReviewLine(index)}
                            className="h-9 w-9 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </Button>
                        </td>
                      </m.tr>
                    ))}
                  </m.tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button type="button" size="sm" onClick={handleConfirm}>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Confirm &amp; load into form
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setReviewLines(null)}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  Discard
                </Button>
              </div>
            </CardContent>
          </Card>
        </LazyMotion>
      )}
    </section>
  );
}
