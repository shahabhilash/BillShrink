/** Standard 30-day billing month used for cache-window approximations. */
export const DAYS_PER_MONTH = 30;

/** Total minutes in a 30-day month (43,200). */
export const MINUTES_PER_MONTH = DAYS_PER_MONTH * 24 * 60;

/**
 * Assumption: Prompt caches have a 5-minute TTL window, so a continuously active
 * workload performs up to 1 cache write per 5-minute window per month (8,640 writes/mo),
 * capped at the slice's actual monthly request count.
 */
export const CACHE_WINDOW_MINUTES = 5;
export const CACHE_WINDOWS_PER_MONTH = MINUTES_PER_MONTH / CACHE_WINDOW_MINUTES;

/**
 * Assumption: When quality requirements allow routing ("good enough" or
 * "cheapest that works"), 60% of requests are assumed easy and routed to the
 * smallest (cheapest) model, while 40% stay on the recommended primary model.
 * Routing is disabled when quality is "must stay frontier".
 */
export const ROUTING_EASY_SHARE = 0.6;
export const ROUTING_HARD_SHARE = 1 - ROUTING_EASY_SHARE;

/** Flat committed-use discount applied by Meterline to the remaining list cost. */
export const METERLINE_COMMITTED_DISCOUNT = 0.2;

/** Thresholds for overall report verdict based on total monthly USD savings. */
export const HIGH_VERDICT_MONTHLY_SAVINGS_USD = 1000;
export const LOW_VERDICT_MONTHLY_SAVINGS_USD = 50;

export const MONTHS_PER_YEAR = 12;
export const TOKENS_PER_MILLION = 1_000_000;
