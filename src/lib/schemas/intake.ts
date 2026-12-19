import { nanoid } from 'nanoid';
import { z } from 'zod';

import { getModelById } from '@/data/models';

import {
  MAX_WORKLOAD_LINES,
  providerSchema,
  qualityRequirementSchema,
  taskTypeSchema,
  type WorkloadLineInput,
} from './workload';

export const MAX_INTAKE_CHARS = 1000;

export const INTAKE_ERROR_CODES = [
  'INVALID_INPUT',
  'INPUT_TOO_LONG',
  'RATE_LIMITED',
  'DAILY_CAP_EXCEEDED',
  'AI_UNAVAILABLE',
  'TIMEOUT',
  'UPSTREAM_API_ERROR',
  'INVALID_LLM_OUTPUT',
] as const;

export type IntakeErrorCode = (typeof INTAKE_ERROR_CODES)[number];

export const INTAKE_TRACKED_FIELDS = [
  'provider',
  'modelId',
  'requestsPerMonth',
  'avgInputTokens',
  'avgOutputTokens',
  'taskType',
  'qualityRequirement',
  'repeatedPrefixPct',
  'batchablePct',
] as const;

export type IntakeTrackedField = (typeof INTAKE_TRACKED_FIELDS)[number];

export const intakeTrackedFieldSchema = z.enum(INTAKE_TRACKED_FIELDS);
export const fieldSourceSchema = z.enum(['stated', 'inferred']);

export const fieldSourcesSchema = z.object({
  provider: fieldSourceSchema,
  modelId: fieldSourceSchema,
  requestsPerMonth: fieldSourceSchema,
  avgInputTokens: fieldSourceSchema,
  avgOutputTokens: fieldSourceSchema,
  taskType: fieldSourceSchema,
  qualityRequirement: fieldSourceSchema,
  repeatedPrefixPct: fieldSourceSchema,
  batchablePct: fieldSourceSchema,
});

export const intakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(1, 'Describe your workload first')
    .max(MAX_INTAKE_CHARS, `Description must be ${MAX_INTAKE_CHARS} characters or fewer`),
});

export const intakeLineOutputSchema = z
  .object({
    label: z.string().trim().max(80).optional(),
    provider: providerSchema,
    modelId: z.string().min(1),
    requestsPerMonth: z.number().finite().int().min(1).max(1_000_000_000),
    avgInputTokens: z.number().finite().int().min(1).max(2_000_000),
    avgOutputTokens: z.number().finite().int().min(1).max(500_000),
    taskType: taskTypeSchema,
    qualityRequirement: qualityRequirementSchema,
    repeatedPrefixPct: z.number().finite().min(0).max(100),
    batchablePct: z.number().finite().min(0).max(100),
    fieldSources: fieldSourcesSchema,
    inferredFields: z.array(intakeTrackedFieldSchema),
  })
  .superRefine((line, ctx) => {
    const model = getModelById(line.modelId);
    if (!model) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['modelId'],
        message: `Unknown model ID: "${line.modelId}"`,
      });
      return;
    }
    if (model.provider !== line.provider) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['modelId'],
        message: `Model "${line.modelId}" does not belong to provider "${line.provider}"`,
      });
    }
  });

export const intakeLlmOutputSchema = z.object({
  lines: z
    .array(intakeLineOutputSchema)
    .min(1, 'At least one workload line must be extracted')
    .max(MAX_WORKLOAD_LINES, `Maximum ${MAX_WORKLOAD_LINES} workload lines allowed`),
});

export const intakeErrorResponseSchema = z.object({
  error: z.object({
    code: z.enum(INTAKE_ERROR_CODES),
    message: z.string(),
  }),
});

export const intakeSuccessResponseSchema = z.object({
  lines: z.array(intakeLineOutputSchema).min(1).max(MAX_WORKLOAD_LINES),
  model: z.string(),
  fallback: z
    .object({
      reason: z.enum(INTAKE_ERROR_CODES),
      message: z.string(),
      confidence: z.number().min(0).max(1),
    })
    .optional(),
});

export type IntakeRequest = z.infer<typeof intakeRequestSchema>;
export type IntakeLineOutput = z.infer<typeof intakeLineOutputSchema>;
export type IntakeLlmOutput = z.infer<typeof intakeLlmOutputSchema>;
export type IntakeErrorResponse = z.infer<typeof intakeErrorResponseSchema>;

export type ParseIntakeResult =
  | { readonly ok: true; readonly data: IntakeLlmOutput }
  | { readonly ok: false; readonly reason: string };

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return fenced?.[1]?.trim() ?? trimmed;
}

/**
 * Safely parses and Zod-validates raw LLM output text, normalizing `inferredFields`
 * to match every entry marked `"inferred"` in `fieldSources`.
 */
export function parseIntakeLlmOutput(rawText: string): ParseIntakeResult {
  let jsonValue: unknown;
  try {
    jsonValue = JSON.parse(stripCodeFences(rawText));
  } catch {
    return { ok: false, reason: 'Model output was not valid JSON' };
  }

  const parsed = intakeLlmOutputSchema.safeParse(jsonValue);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      ok: false,
      reason: firstIssue
        ? `${firstIssue.path.join('.') || 'root'}: ${firstIssue.message}`
        : 'Model output failed schema validation',
    };
  }

  const normalizedLines: IntakeLineOutput[] = parsed.data.lines.map((line) => {
    const inferredSet = new Set<IntakeTrackedField>(line.inferredFields);
    for (const field of INTAKE_TRACKED_FIELDS) {
      if (line.fieldSources[field] === 'inferred') {
        inferredSet.add(field);
      }
    }
    return {
      ...line,
      inferredFields: Array.from(inferredSet),
    };
  });

  return {
    ok: true,
    data: { lines: normalizedLines },
  };
}

export function intakeLineToFormLine(line: IntakeLineOutput): WorkloadLineInput {
  return {
    id: nanoid(8),
    label: line.label ?? '',
    provider: line.provider,
    modelId: line.modelId,
    requestsPerMonth: line.requestsPerMonth,
    avgInputTokens: line.avgInputTokens,
    avgOutputTokens: line.avgOutputTokens,
    taskType: line.taskType,
    qualityRequirement: line.qualityRequirement,
    repeatedPrefixPct: line.repeatedPrefixPct,
    batchablePct: line.batchablePct,
  };
}
