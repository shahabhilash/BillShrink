export { getDb, getSql, type Database } from './db';
export { getServerEnv } from './env';
export { getClientIp } from './ip';
export {
  buildRateLimitKey,
  getWindowStart,
  rateLimit,
  type RateLimitDbClient,
  type RateLimitOptions,
  type RateLimitResult,
} from './rate-limit';
export { getResendClient } from './resend';
export {
  alertSignups,
  leads,
  llmSpend,
  rateLimits,
  reports,
  type AlertSignupRow,
  type LeadRow,
  type LlmSpendDbRow,
  type RateLimitRow,
  type ReportRow,
} from './schema';
export {
  CHARS_PER_TOKEN_ESTIMATE,
  DEFAULT_LLM_ESTIMATE_PRICING,
  DailySpendCapError,
  ESTIMATED_OUTPUT_TOKENS,
  assertWithinSpendCap,
  estimateCost,
  getUtcDay,
  recordLlmSpend,
  type SpendCheckResult,
  type SpendGuardDb,
  type SpendGuardOptions,
} from './spend-guard';
