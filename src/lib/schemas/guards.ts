import { z } from 'zod';

export const rateLimitRpcRowSchema = z.object({
  allowed: z.boolean(),
  current_count: z.number().int().nonnegative(),
  remaining: z.number().int().nonnegative(),
  reset_at: z.string().min(1),
});

export const llmSpendRowSchema = z.object({
  cost_usd: z.coerce.number().finite().nonnegative(),
});

export const recordLlmSpendResultSchema = z.coerce.number().finite().nonnegative();

export type RateLimitRpcRow = z.infer<typeof rateLimitRpcRowSchema>;
export type LlmSpendRow = z.infer<typeof llmSpendRowSchema>;
