import { z } from 'zod';

export const rateLimitCountRowSchema = z.object({
  count: z.coerce.number().int().positive(),
});

export const llmSpendRowSchema = z.object({
  costUsd: z.coerce.number().finite().nonnegative(),
});

export const recordLlmSpendRowSchema = z.object({
  costUsd: z.coerce.number().finite().nonnegative(),
});

export type RateLimitCountRow = z.infer<typeof rateLimitCountRowSchema>;
export type LlmSpendRow = z.infer<typeof llmSpendRowSchema>;
