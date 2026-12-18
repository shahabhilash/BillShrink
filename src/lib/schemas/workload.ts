import { z } from 'zod';

import {
  MODELS,
  getModelById,
  type ModelPricing,
  type Provider,
  type TaskType,
} from '@/data/models';
import type { QualityRequirement, WorkloadLine } from '@/lib/engine';

export const MAX_WORKLOAD_LINES = 10;

export const PROVIDER_VALUES: readonly [Provider, ...Provider[]] = [
  'openai',
  'anthropic',
  'google',
  'mistral',
  'deepseek',
  'groq',
];

export const TASK_TYPE_VALUES: readonly [TaskType, ...TaskType[]] = [
  'chat',
  'extraction',
  'summarisation',
  'code',
  'rag',
  'agentic',
];

export const QUALITY_REQUIREMENT_VALUES: readonly [QualityRequirement, ...QualityRequirement[]] = [
  'must stay frontier',
  'good enough',
  'cheapest that works',
];

export const PROVIDER_LABELS: Readonly<Record<Provider, string>> = {
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  google: 'Google Gemini',
  mistral: 'Mistral',
  deepseek: 'DeepSeek',
  groq: 'Open-weight (Groq)',
};

export const TASK_TYPE_LABELS: Readonly<Record<TaskType, string>> = {
  chat: 'Chat & Q&A',
  extraction: 'Data Extraction',
  summarisation: 'Summarisation',
  code: 'Code Generation & Review',
  rag: 'RAG (Search + Synthesis)',
  agentic: 'Agentic / Tool Use',
};

export const QUALITY_REQUIREMENT_LABELS: Readonly<Record<QualityRequirement, string>> = {
  'must stay frontier': 'Must stay frontier',
  'good enough': 'Good enough (strong+)',
  'cheapest that works': 'Cheapest that works (basic+)',
};

export const providerSchema = z.enum(PROVIDER_VALUES);
export const taskTypeSchema = z.enum(TASK_TYPE_VALUES);
export const qualityRequirementSchema = z.enum(QUALITY_REQUIREMENT_VALUES);

/**
 * Shared Zod schema for a single workload line (used by form, API, and LLM output validation).
 */
export const workloadLineInputSchema = z
  .object({
    id: z.string().min(1).max(64),
    label: z.string().trim().max(80).optional(),
    provider: providerSchema,
    modelId: z.string().min(1, 'Please select a model'),
    requestsPerMonth: z.coerce
      .number({ invalid_type_error: 'Enter a valid number' })
      .finite('Enter a finite number')
      .int('Must be a whole number')
      .min(1, 'Must be at least 1 request per month')
      .max(1_000_000_000, 'Value is too large'),
    avgInputTokens: z.coerce
      .number({ invalid_type_error: 'Enter a valid number' })
      .finite('Enter a finite number')
      .int('Must be a whole number')
      .min(1, 'Must be at least 1 token')
      .max(2_000_000, 'Must be 2,000,000 tokens or less'),
    avgOutputTokens: z.coerce
      .number({ invalid_type_error: 'Enter a valid number' })
      .finite('Enter a finite number')
      .int('Must be a whole number')
      .min(1, 'Must be at least 1 token')
      .max(500_000, 'Must be 500,000 tokens or less'),
    taskType: taskTypeSchema,
    qualityRequirement: qualityRequirementSchema,
    repeatedPrefixPct: z.coerce
      .number({ invalid_type_error: 'Enter a valid percentage' })
      .finite('Enter a finite number')
      .min(0, 'Must be between 0 and 100')
      .max(100, 'Must be between 0 and 100'),
    batchablePct: z.coerce
      .number({ invalid_type_error: 'Enter a valid percentage' })
      .finite('Enter a finite number')
      .min(0, 'Must be between 0 and 100')
      .max(100, 'Must be between 0 and 100'),
  })
  .superRefine((line, ctx) => {
    const model = getModelById(line.modelId);
    if (!model) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['modelId'],
        message: 'Selected model does not exist in the pricing registry',
      });
      return;
    }
    if (model.provider !== line.provider) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['modelId'],
        message: `Model does not belong to provider "${line.provider}"`,
      });
    }
  });

export const workloadFormSchema = z.object({
  lines: z
    .array(workloadLineInputSchema)
    .min(1, 'Add at least 1 workload line')
    .max(MAX_WORKLOAD_LINES, `Maximum ${MAX_WORKLOAD_LINES} workload lines allowed`),
});

export const reportRequestSchema = workloadFormSchema;

export type WorkloadLineInput = z.infer<typeof workloadLineInputSchema>;
export type WorkloadFormValues = z.infer<typeof workloadFormSchema>;

export function toEngineWorkloadLines(lines: readonly WorkloadLineInput[]): WorkloadLine[] {
  return lines.map((line) => ({
    id: line.id,
    label: line.label && line.label.length > 0 ? line.label : undefined,
    modelId: line.modelId,
    task: line.taskType,
    quality: line.qualityRequirement,
    requestsPerMonth: line.requestsPerMonth,
    avgInputTokens: line.avgInputTokens,
    avgOutputTokens: line.avgOutputTokens,
    repeatedPrefixShare: line.repeatedPrefixPct / 100,
    batchableShare: line.batchablePct / 100,
  }));
}

export function getGroupedModels(): ReadonlyArray<{
  provider: Provider;
  label: string;
  models: readonly ModelPricing[];
}> {
  return PROVIDER_VALUES.map((provider) => ({
    provider,
    label: PROVIDER_LABELS[provider],
    models: MODELS.filter((m) => m.provider === provider),
  })).filter((group) => group.models.length > 0);
}
