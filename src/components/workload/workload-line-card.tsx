'use client';

import { Trash2 } from 'lucide-react';
import type { FieldErrors, UseFormRegister, UseFormSetValue } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Tooltip } from '@/components/ui/tooltip';
import { getModelById } from '@/data/models';
import {
  QUALITY_REQUIREMENT_LABELS,
  QUALITY_REQUIREMENT_VALUES,
  TASK_TYPE_LABELS,
  TASK_TYPE_VALUES,
  getGroupedModels,
  type WorkloadFormValues,
} from '@/lib/schemas';

import { TokenHelpPopover } from './token-help-popover';

const GROUPED_MODELS = getGroupedModels();

interface WorkloadLineCardProps {
  index: number;
  canRemove: boolean;
  onRemove: () => void;
  register: UseFormRegister<WorkloadFormValues>;
  setValue: UseFormSetValue<WorkloadFormValues>;
  errors: FieldErrors<WorkloadFormValues>['lines'];
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) {
    return null;
  }
  return (
    <p id={id} role="alert" className="animate-shake-once text-xs font-medium text-destructive">
      {message}
    </p>
  );
}

export function WorkloadLineCard({
  index,
  canRemove,
  onRemove,
  register,
  setValue,
  errors,
}: WorkloadLineCardProps) {
  const lineErrors = errors?.[index];
  const prefix = `line-${index}`;

  const modelField = register(`lines.${index}.modelId`, {
    onChange: (event: React.ChangeEvent<HTMLSelectElement>) => {
      const selected = getModelById(event.target.value);
      if (selected) {
        setValue(`lines.${index}.provider`, selected.provider, {
          shouldValidate: true,
          shouldDirty: true,
        });
      }
    },
  });

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="text-base font-semibold">Workload Line {index + 1}</CardTitle>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onRemove}
          disabled={!canRemove}
          aria-label={`Remove workload line ${index + 1}`}
          className="text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Remove</span>
        </Button>
      </CardHeader>

      <CardContent className="space-y-5">
        <input type="hidden" {...register(`lines.${index}.id`)} />
        <input type="hidden" {...register(`lines.${index}.provider`)} />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={`${prefix}-label`}>Workload label (optional)</Label>
            <Input
              id={`${prefix}-label`}
              type="text"
              placeholder="e.g. Support chat, PR reviewer"
              aria-invalid={Boolean(lineErrors?.label)}
              aria-describedby={lineErrors?.label ? `${prefix}-label-error` : undefined}
              {...register(`lines.${index}.label`)}
            />
            <FieldError id={`${prefix}-label-error`} message={lineErrors?.label?.message} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`${prefix}-model`}>Current model</Label>
            <Select
              id={`${prefix}-model`}
              aria-invalid={Boolean(lineErrors?.modelId || lineErrors?.provider)}
              aria-describedby={
                lineErrors?.modelId || lineErrors?.provider ? `${prefix}-model-error` : undefined
              }
              {...modelField}
            >
              {GROUPED_MODELS.map((group) => (
                <optgroup key={group.provider} label={group.label}>
                  {group.models.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.name} (${model.inputPer1M.toFixed(2)} / ${model.outputPer1M.toFixed(2)}{' '}
                      per 1M)
                    </option>
                  ))}
                </optgroup>
              ))}
            </Select>
            <FieldError
              id={`${prefix}-model-error`}
              message={lineErrors?.modelId?.message ?? lineErrors?.provider?.message}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor={`${prefix}-requests`}>Requests / month</Label>
            <Input
              id={`${prefix}-requests`}
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              aria-invalid={Boolean(lineErrors?.requestsPerMonth)}
              aria-describedby={
                lineErrors?.requestsPerMonth
                  ? `${prefix}-requests-error`
                  : `${prefix}-requests-hint`
              }
              {...register(`lines.${index}.requestsPerMonth`)}
            />
            <p id={`${prefix}-requests-hint`} className="text-xs text-muted-foreground">
              Total API calls per 30-day month.
            </p>
            <FieldError
              id={`${prefix}-requests-error`}
              message={lineErrors?.requestsPerMonth?.message}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <Tooltip content="Include system instructions, history, and retrieved docs.">
                <Label
                  htmlFor={`${prefix}-input-tokens`}
                  className="cursor-help underline decoration-dotted underline-offset-4"
                >
                  Avg input tokens
                </Label>
              </Tooltip>
              <TokenHelpPopover />
            </div>
            <Input
              id={`${prefix}-input-tokens`}
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              aria-invalid={Boolean(lineErrors?.avgInputTokens)}
              aria-describedby={
                lineErrors?.avgInputTokens
                  ? `${prefix}-input-tokens-error`
                  : `${prefix}-input-tokens-hint`
              }
              {...register(`lines.${index}.avgInputTokens`)}
            />
            <p id={`${prefix}-input-tokens-hint`} className="text-xs text-muted-foreground">
              ~4 chars/token (~750 words per 1,000 tokens).
            </p>
            <FieldError
              id={`${prefix}-input-tokens-error`}
              message={lineErrors?.avgInputTokens?.message}
            />
          </div>

          <div className="space-y-1.5">
            <Tooltip content="Generated response length, including reasoning tokens if enabled.">
              <Label
                htmlFor={`${prefix}-output-tokens`}
                className="cursor-help underline decoration-dotted underline-offset-4"
              >
                Avg output tokens
              </Label>
            </Tooltip>
            <Input
              id={`${prefix}-output-tokens`}
              type="number"
              inputMode="numeric"
              min={1}
              step={1}
              aria-invalid={Boolean(lineErrors?.avgOutputTokens)}
              aria-describedby={
                lineErrors?.avgOutputTokens
                  ? `${prefix}-output-tokens-error`
                  : `${prefix}-output-tokens-hint`
              }
              {...register(`lines.${index}.avgOutputTokens`)}
            />
            <p id={`${prefix}-output-tokens-hint`} className="text-xs text-muted-foreground">
              Average reply tokens per call.
            </p>
            <FieldError
              id={`${prefix}-output-tokens-error`}
              message={lineErrors?.avgOutputTokens?.message}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor={`${prefix}-task`}>Task type</Label>
            <Select
              id={`${prefix}-task`}
              aria-invalid={Boolean(lineErrors?.taskType)}
              {...register(`lines.${index}.taskType`)}
            >
              {TASK_TYPE_VALUES.map((task) => (
                <option key={task} value={task}>
                  {TASK_TYPE_LABELS[task]}
                </option>
              ))}
            </Select>
            <FieldError id={`${prefix}-task-error`} message={lineErrors?.taskType?.message} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`${prefix}-quality`}>Quality requirement</Label>
            <Select
              id={`${prefix}-quality`}
              aria-invalid={Boolean(lineErrors?.qualityRequirement)}
              {...register(`lines.${index}.qualityRequirement`)}
            >
              {QUALITY_REQUIREMENT_VALUES.map((quality) => (
                <option key={quality} value={quality}>
                  {QUALITY_REQUIREMENT_LABELS[quality]}
                </option>
              ))}
            </Select>
            <FieldError
              id={`${prefix}-quality-error`}
              message={lineErrors?.qualityRequirement?.message}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`${prefix}-prefix-pct`}>Repeated prefix (%)</Label>
            <Input
              id={`${prefix}-prefix-pct`}
              type="number"
              inputMode="decimal"
              min={0}
              max={100}
              step={1}
              aria-invalid={Boolean(lineErrors?.repeatedPrefixPct)}
              aria-describedby={
                lineErrors?.repeatedPrefixPct
                  ? `${prefix}-prefix-pct-error`
                  : `${prefix}-prefix-pct-hint`
              }
              {...register(`lines.${index}.repeatedPrefixPct`)}
            />
            <p id={`${prefix}-prefix-pct-hint`} className="text-xs text-muted-foreground">
              Cacheable prefix share (0–100).
            </p>
            <FieldError
              id={`${prefix}-prefix-pct-error`}
              message={lineErrors?.repeatedPrefixPct?.message}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`${prefix}-batch-pct`}>Batchable traffic (%)</Label>
            <Input
              id={`${prefix}-batch-pct`}
              type="number"
              inputMode="decimal"
              min={0}
              max={100}
              step={1}
              aria-invalid={Boolean(lineErrors?.batchablePct)}
              aria-describedby={
                lineErrors?.batchablePct ? `${prefix}-batch-pct-error` : `${prefix}-batch-pct-hint`
              }
              {...register(`lines.${index}.batchablePct`)}
            />
            <p id={`${prefix}-batch-pct-hint`} className="text-xs text-muted-foreground">
              Calls able to wait 24h (0–100).
            </p>
            <FieldError
              id={`${prefix}-batch-pct-error`}
              message={lineErrors?.batchablePct?.message}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
