import { z } from 'zod';

export const alertSignupSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').max(254),
  reportId: z.string().trim().min(1).max(64).optional(),
});

export type AlertSignupInput = z.infer<typeof alertSignupSchema>;
