export const PRICING_LAST_CHECKED = '2026-12-18';

export type Provider = 'openai' | 'anthropic' | 'google' | 'mistral' | 'deepseek' | 'groq';

export type ModelSize = 'flagship' | 'mid' | 'smallest';

export type TaskType = 'chat' | 'extraction' | 'summarisation' | 'code' | 'rag' | 'agentic';

export type CapabilityTier = 'frontier' | 'strong' | 'basic';

export type ModelTiers = Readonly<Record<TaskType, CapabilityTier>>;

export interface ModelPricing {
  readonly id: string;
  readonly provider: Provider;
  readonly name: string;
  readonly size: ModelSize;
  readonly inputPer1M: number;
  readonly outputPer1M: number;
  readonly cacheReadPer1M: number | null;
  readonly cacheWritePer1M: number | null;
  /** Fractional discount off standard rates (0 to 1), or null if no batch API discount is offered. */
  readonly batchDiscount: number | null;
  readonly tiers: ModelTiers;
}

/**
 * Verified model pricing (USD per 1M tokens) as of 2026-12-18.
 *
 * Conventions:
 * - Standard short-context synchronous pricing is stored when tiered by context length.
 * - `cacheWritePer1M` stores the shortest paid write TTL (5m for Anthropic, 30m for OpenAI),
 *   or `null` when writes are free/implicit or not separately billed.
 * - DeepSeek stores peak rates (conservative baseline); off-peak hours are 50% lower.
 * - Preview/unverified discounts are stored conservatively as `null`.
 *
 * See `PRICING_SOURCES.md` and `MODEL_TIERS.md` for citations, caveats, and UNVERIFIED flags.
 */
export const MODELS: readonly ModelPricing[] = [
  // OpenAI — short-context (<= 272K input tokens), 30m cache write TTL
  {
    id: 'gpt-6.3-astra',
    provider: 'openai',
    name: 'GPT-6.3 Astra',
    size: 'flagship',
    inputPer1M: 8.0,
    outputPer1M: 40.0,
    cacheReadPer1M: 0.4,
    cacheWritePer1M: 10.0,
    batchDiscount: 0.5,
    tiers: {
      chat: 'frontier',
      extraction: 'frontier',
      summarisation: 'frontier',
      code: 'frontier',
      rag: 'frontier',
      agentic: 'frontier',
    },
  },
  {
    id: 'gpt-6.2-sol',
    provider: 'openai',
    name: 'GPT-6.2 Sol',
    size: 'mid',
    inputPer1M: 2.0,
    outputPer1M: 10.0,
    cacheReadPer1M: 0.1,
    cacheWritePer1M: 2.5,
    batchDiscount: 0.5,
    tiers: {
      chat: 'strong',
      extraction: 'strong',
      summarisation: 'strong',
      code: 'strong',
      rag: 'strong',
      agentic: 'strong',
    },
  },
  {
    id: 'gpt-6-luna',
    provider: 'openai',
    name: 'GPT-6 Luna',
    size: 'smallest',
    inputPer1M: 0.1,
    outputPer1M: 0.5,
    cacheReadPer1M: 0.01,
    cacheWritePer1M: 0.125,
    batchDiscount: 0.5,
    tiers: {
      chat: 'basic',
      extraction: 'basic',
      summarisation: 'basic',
      code: 'basic',
      rag: 'basic',
      agentic: 'basic',
    },
  },

  // Anthropic — 5m cache write TTL; Haiku 5.5 rates are for prompts <= 100K tokens
  {
    id: 'claude-opus-5-5',
    provider: 'anthropic',
    name: 'Claude Opus 5.5',
    size: 'flagship',
    inputPer1M: 4.0,
    outputPer1M: 20.0,
    cacheReadPer1M: 0.2,
    cacheWritePer1M: 5.0,
    batchDiscount: 0.5,
    tiers: {
      chat: 'frontier',
      extraction: 'frontier',
      summarisation: 'frontier',
      code: 'frontier',
      rag: 'frontier',
      agentic: 'frontier',
    },
  },
  {
    id: 'claude-sonnet-5-5',
    provider: 'anthropic',
    name: 'Claude Sonnet 5.5',
    size: 'mid',
    inputPer1M: 2.0,
    outputPer1M: 10.0,
    cacheReadPer1M: 0.1,
    cacheWritePer1M: 2.5,
    batchDiscount: 0.5,
    tiers: {
      chat: 'strong',
      extraction: 'strong',
      summarisation: 'strong',
      code: 'frontier',
      rag: 'strong',
      agentic: 'strong',
    },
  },
  {
    id: 'claude-haiku-5-5',
    provider: 'anthropic',
    name: 'Claude Haiku 5.5',
    size: 'smallest',
    inputPer1M: 0.1,
    outputPer1M: 0.5,
    cacheReadPer1M: 0.01,
    cacheWritePer1M: 0.125,
    batchDiscount: 0.5,
    tiers: {
      chat: 'basic',
      extraction: 'strong',
      summarisation: 'basic',
      code: 'basic',
      rag: 'basic',
      agentic: 'basic',
    },
  },

  // Google Gemini — global standard tier; output includes thinking/reasoning tokens
  {
    id: 'gemini-4-carbon',
    provider: 'google',
    name: 'Gemini 4 Carbon',
    size: 'flagship',
    inputPer1M: 4.0,
    outputPer1M: 20.0,
    cacheReadPer1M: 0.2,
    cacheWritePer1M: null,
    batchDiscount: 0.5,
    tiers: {
      chat: 'frontier',
      extraction: 'frontier',
      summarisation: 'frontier',
      code: 'frontier',
      rag: 'frontier',
      agentic: 'frontier',
    },
  },
  {
    id: 'gemini-4-hydrogen',
    provider: 'google',
    name: 'Gemini 4 Hydrogen',
    size: 'mid',
    inputPer1M: 1.5,
    outputPer1M: 7.5,
    cacheReadPer1M: 0.075,
    cacheWritePer1M: null,
    batchDiscount: 0.5,
    tiers: {
      chat: 'strong',
      extraction: 'strong',
      summarisation: 'strong',
      code: 'strong',
      rag: 'strong',
      agentic: 'strong',
    },
  },
  {
    id: 'gemini-3.5-flash-lite',
    provider: 'google',
    name: 'Gemini 3.5 Flash-Lite',
    size: 'smallest',
    inputPer1M: 0.3,
    outputPer1M: 2.5,
    cacheReadPer1M: 0.03,
    cacheWritePer1M: null,
    batchDiscount: 0.5,
    tiers: {
      chat: 'basic',
      extraction: 'basic',
      summarisation: 'basic',
      code: 'basic',
      rag: 'basic',
      agentic: 'basic',
    },
  },

  // Mistral — global standard rates; Mistral Large 4 uses preview/discounted rate (see PRICING_SOURCES.md)
  {
    id: 'mistral-large-4-0',
    provider: 'mistral',
    name: 'Mistral Large 4',
    size: 'flagship',
    inputPer1M: 0.7,
    outputPer1M: 2.1,
    cacheReadPer1M: 0.07,
    cacheWritePer1M: null,
    batchDiscount: 0.5,
    tiers: {
      chat: 'strong',
      extraction: 'frontier',
      summarisation: 'strong',
      code: 'frontier',
      rag: 'strong',
      agentic: 'strong',
    },
  },
  {
    id: 'mistral-small-4-0-26-03',
    provider: 'mistral',
    name: 'Mistral Small 4',
    size: 'mid',
    inputPer1M: 0.15,
    outputPer1M: 0.6,
    cacheReadPer1M: null,
    cacheWritePer1M: null,
    batchDiscount: 0.5,
    tiers: {
      chat: 'strong',
      extraction: 'strong',
      summarisation: 'strong',
      code: 'strong',
      rag: 'strong',
      agentic: 'basic',
    },
  },
  {
    id: 'ministral-3b-2512',
    provider: 'mistral',
    name: 'Ministral 3 (3B)',
    size: 'smallest',
    inputPer1M: 0.1,
    outputPer1M: 0.1,
    cacheReadPer1M: null,
    cacheWritePer1M: null,
    batchDiscount: 0.5,
    tiers: {
      chat: 'basic',
      extraction: 'basic',
      summarisation: 'basic',
      code: 'basic',
      rag: 'basic',
      agentic: 'basic',
    },
  },

  // DeepSeek — only 2 active first-party API models; peak rates stored (off-peak is 50% lower)
  {
    id: 'deepseek-v4-pro',
    provider: 'deepseek',
    name: 'DeepSeek-V4-Pro',
    size: 'flagship',
    inputPer1M: 1.32,
    outputPer1M: 3.96,
    cacheReadPer1M: 0.044,
    cacheWritePer1M: null,
    batchDiscount: null,
    tiers: {
      chat: 'strong',
      extraction: 'frontier',
      summarisation: 'strong',
      code: 'frontier',
      rag: 'strong',
      agentic: 'strong',
    },
  },
  {
    id: 'deepseek-flash',
    provider: 'deepseek',
    name: 'DeepSeek-V4.1-Flash',
    size: 'smallest',
    inputPer1M: 0.3,
    outputPer1M: 1.2,
    cacheReadPer1M: 0.006,
    cacheWritePer1M: null,
    batchDiscount: null,
    tiers: {
      chat: 'strong',
      extraction: 'strong',
      summarisation: 'strong',
      code: 'strong',
      rag: 'strong',
      agentic: 'basic',
    },
  },

  // Open-weight models hosted on Groq (Meta Llama moved to Enterprise / Contact Sales)
  {
    id: 'qwen/qwen3.8-27b',
    provider: 'groq',
    name: 'Qwen 3.8 27B (Groq Preview)',
    size: 'flagship',
    inputPer1M: 0.8,
    outputPer1M: 4.0,
    cacheReadPer1M: null,
    cacheWritePer1M: null,
    batchDiscount: null,
    tiers: {
      chat: 'strong',
      extraction: 'strong',
      summarisation: 'strong',
      code: 'strong',
      rag: 'basic',
      agentic: 'basic',
    },
  },
  {
    id: 'openai/gpt-oss-120b',
    provider: 'groq',
    name: 'GPT-OSS 120B (Groq)',
    size: 'mid',
    inputPer1M: 0.33,
    outputPer1M: 0.71,
    cacheReadPer1M: 0.17,
    cacheWritePer1M: null,
    batchDiscount: 0.5,
    tiers: {
      chat: 'strong',
      extraction: 'strong',
      summarisation: 'strong',
      code: 'strong',
      rag: 'basic',
      agentic: 'basic',
    },
  },
  {
    id: 'openai/gpt-oss-20b',
    provider: 'groq',
    name: 'GPT-OSS 20B (Groq)',
    size: 'smallest',
    inputPer1M: 0.17,
    outputPer1M: 0.36,
    cacheReadPer1M: 0.09,
    cacheWritePer1M: null,
    batchDiscount: 0.5,
    tiers: {
      chat: 'basic',
      extraction: 'basic',
      summarisation: 'basic',
      code: 'basic',
      rag: 'basic',
      agentic: 'basic',
    },
  },
] as const;

export function getModelById(id: string): ModelPricing | undefined {
  return MODELS.find((model) => model.id === id);
}

export function getModelsByProvider(provider: Provider): ModelPricing[] {
  return MODELS.filter((model) => model.provider === provider);
}
