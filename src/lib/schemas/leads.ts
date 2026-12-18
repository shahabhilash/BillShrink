import { z } from 'zod';

export const SPEND_BAND_VALUES = [
  'under_500',
  '500_to_2k',
  '2k_to_10k',
  '10k_to_50k',
  'over_50k',
] as const;

export type SpendBand = (typeof SPEND_BAND_VALUES)[number];

export const SPEND_BAND_LABELS: Readonly<Record<SpendBand, string>> = {
  under_500: 'Under $500 / month',
  '500_to_2k': '$500 – $2,000 / month',
  '2k_to_10k': '$2,000 – $10,000 / month',
  '10k_to_50k': '$10,000 – $50,000 / month',
  over_50k: '$50,000+ / month',
};

export const spendBandSchema = z.enum(SPEND_BAND_VALUES);

export const leadSubmitSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .email('Enter a valid email address')
    .max(254),
  company: z.string().trim().max(120, 'Company name is too long').optional(),
  role: z.string().trim().max(120, 'Role is too long').optional(),
  spendBand: spendBandSchema.optional(),
  reportId: z.string().trim().min(1).max(64).optional(),
  consent: z.boolean().refine((value) => value === true, {
    message: 'Please accept the consent checkbox to continue.',
  }),
  /** Hidden honeypot field — real users leave this empty. */
  website: z.string().max(200).optional(),
});

export const leadApiResponseSchema = z.object({
  ok: z.literal(true),
  emailSent: z.boolean(),
  note: z.string().optional(),
});

export type LeadSubmitInput = z.infer<typeof leadSubmitSchema>;
export type LeadApiResponse = z.infer<typeof leadApiResponseSchema>;

export function isHoneypotTriggered(input: Pick<LeadSubmitInput, 'website'>): boolean {
  return typeof input.website === 'string' && input.website.trim().length > 0;
}
