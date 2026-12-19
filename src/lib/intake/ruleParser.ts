import { getModelById, type ModelPricing, type TaskType } from '@/data/models';
import type { QualityRequirement } from '@/lib/engine';
import {
  INTAKE_TRACKED_FIELDS,
  MAX_WORKLOAD_LINES,
  intakeLlmOutputSchema,
  type IntakeLineOutput,
  type IntakeTrackedField,
} from '@/lib/schemas';

/**
 * Clearly labelled default values used when a plain-English description omits
 * specific fields. Every defaulted field is marked `"inferred"`.
 */
export const RULE_PARSER_DEFAULTS = {
  modelId: 'gpt-6.3-astra',
  requestsPerMonth: 10_000,
  avgInputTokens: 1_000,
  avgOutputTokens: 300,
  taskType: 'chat' as TaskType,
  qualityRequirement: 'good enough' as QualityRequirement,
  repeatedPrefixPct: 0,
  batchablePct: 0,
} as const;

/** Period multipliers used to normalize request counts to a 30-day month. */
export const PERIOD_TO_MONTH_MULTIPLIER = {
  day: 30,
  night: 30,
  week: 4,
  month: 1,
  year: 1 / 12,
} as const;

export interface RuleParseResult {
  readonly lines: IntakeLineOutput[];
  /** Overall extraction confidence in [0, 1] based on stated vs. inferred fields. */
  readonly confidence: number;
  readonly defaultsUsed: boolean;
}

interface ModelAlias {
  readonly pattern: RegExp;
  readonly modelId: string;
  /** True when the phrase matches an exact active registry model rather than a legacy alias. */
  readonly exact: boolean;
}

const MODEL_ALIASES: readonly ModelAlias[] = [
  // OpenAI — active + legacy aliases
  { pattern: /\bgpt[- ]?6\.3[- ]?astra\b/i, modelId: 'gpt-6.3-astra', exact: true },
  { pattern: /\bgpt[- ]?6\.2[- ]?sol\b/i, modelId: 'gpt-6.2-sol', exact: true },
  { pattern: /\bgpt[- ]?6[- ]?luna\b/i, modelId: 'gpt-6-luna', exact: true },
  { pattern: /\bastra\b/i, modelId: 'gpt-6.3-astra', exact: false },
  { pattern: /\bsol\b/i, modelId: 'gpt-6.2-sol', exact: false },
  { pattern: /\bluna\b/i, modelId: 'gpt-6-luna', exact: false },
  { pattern: /\bgpt[- ]?4o[- ]?mini\b/i, modelId: 'gpt-6-luna', exact: false },
  { pattern: /\bgpt[- ]?4(?:o|\.\d+|[- ]?turbo)?\b/i, modelId: 'gpt-6.3-astra', exact: false },
  { pattern: /\bgpt[- ]?5[- ]?mini\b/i, modelId: 'gpt-6.2-sol', exact: false },
  { pattern: /\bgpt[- ]?5[- ]?nano\b/i, modelId: 'gpt-6-luna', exact: false },
  { pattern: /\bgpt[- ]?5\b/i, modelId: 'gpt-6.3-astra', exact: false },

  // Anthropic — active + friendly aliases
  { pattern: /\bclaude[- ]?opus[- ]?5[-. ]?5\b/i, modelId: 'claude-opus-5-5', exact: true },
  { pattern: /\bclaude[- ]?sonnet[- ]?5[-. ]?5\b/i, modelId: 'claude-sonnet-5-5', exact: true },
  { pattern: /\bclaude[- ]?haiku[- ]?5[-. ]?5\b/i, modelId: 'claude-haiku-5-5', exact: true },
  {
    pattern: /\bclaude[- ]?(?:3(?:\.\d+)?[- ]?)?opus\b/i,
    modelId: 'claude-opus-5-5',
    exact: false,
  },
  {
    pattern: /\bclaude[- ]?(?:3(?:\.\d+)?[- ]?)?sonnet\b/i,
    modelId: 'claude-sonnet-5-5',
    exact: false,
  },
  {
    pattern: /\bclaude[- ]?(?:3(?:\.\d+)?[- ]?)?haiku\b/i,
    modelId: 'claude-haiku-5-5',
    exact: false,
  },
  { pattern: /\bopus\b/i, modelId: 'claude-opus-5-5', exact: false },
  { pattern: /\bsonnet\b/i, modelId: 'claude-sonnet-5-5', exact: false },
  { pattern: /\bhaiku\b/i, modelId: 'claude-haiku-5-5', exact: false },

  // Google Gemini
  { pattern: /\bgemini[- ]?4[- ]?carbon\b/i, modelId: 'gemini-4-carbon', exact: true },
  { pattern: /\bgemini[- ]?4[- ]?hydrogen\b/i, modelId: 'gemini-4-hydrogen', exact: true },
  {
    pattern: /\bgemini[- ]?3\.5[- ]?flash[- ]?lite\b/i,
    modelId: 'gemini-3.5-flash-lite',
    exact: true,
  },
  { pattern: /\bgemini[- ]?(?:pro|carbon|ultra)\b/i, modelId: 'gemini-4-carbon', exact: false },
  { pattern: /\bgemini[- ]?hydrogen\b/i, modelId: 'gemini-4-hydrogen', exact: false },
  { pattern: /\bgemini[- ]?flash[- ]?lite\b/i, modelId: 'gemini-3.5-flash-lite', exact: false },
  { pattern: /\bgemini[- ]?flash\b/i, modelId: 'gemini-4-hydrogen', exact: false },

  // Mistral
  { pattern: /\bmistral[- ]?large[- ]?4(?:-0)?\b/i, modelId: 'mistral-large-4-0', exact: true },
  {
    pattern: /\bmistral[- ]?small[- ]?4(?:-0-26-03)?\b/i,
    modelId: 'mistral-small-4-0-26-03',
    exact: true,
  },
  { pattern: /\bministral[- ]?3(?:b|\s*\(3b\))?\b/i, modelId: 'ministral-3b-2512', exact: true },
  { pattern: /\bmistral[- ]?large\b/i, modelId: 'mistral-large-4-0', exact: false },
  { pattern: /\bmistral[- ]?small\b/i, modelId: 'mistral-small-4-0-26-03', exact: false },
  { pattern: /\bministral\b/i, modelId: 'ministral-3b-2512', exact: false },

  // DeepSeek
  { pattern: /\bdeepseek[- ]?v4[- ]?pro\b/i, modelId: 'deepseek-v4-pro', exact: true },
  { pattern: /\bdeepseek[- ]?(?:v4\.1[- ]?)?flash\b/i, modelId: 'deepseek-flash', exact: true },
  {
    pattern: /\bdeepseek[- ]?(?:r1|v3|v4|reasoner|pro)\b/i,
    modelId: 'deepseek-v4-pro',
    exact: false,
  },
  { pattern: /\bdeepseek\b/i, modelId: 'deepseek-flash', exact: false },

  // Groq open-weight
  { pattern: /\bqwen[- ]?3\.8[- ]?27b\b/i, modelId: 'qwen/qwen3.8-27b', exact: true },
  { pattern: /\bqwen\b/i, modelId: 'qwen/qwen3.8-27b', exact: false },
  { pattern: /\bgpt[- ]?oss[- ]?120b\b/i, modelId: 'openai/gpt-oss-120b', exact: true },
  { pattern: /\bgpt[- ]?oss[- ]?20b\b/i, modelId: 'openai/gpt-oss-20b', exact: true },
];

const TASK_PATTERNS: ReadonlyArray<{ readonly task: TaskType; readonly pattern: RegExp }> = [
  {
    task: 'agentic',
    pattern: /\b(?:agentic|agents?|autonomous|tool[- ]?use|multi[- ]?step|workflows?|browser)\b/i,
  },
  {
    task: 'code',
    pattern:
      /\b(?:coding|code|pr\s+review|pull\s+requests?|debug(?:ging)?|refactor(?:ing)?|sql)\b/i,
  },
  {
    task: 'rag',
    pattern: /\b(?:rag|search|retrieval|knowledge\s+base|semantic|vector|docs?\s+q&?a)\b/i,
  },
  {
    task: 'summarisation',
    pattern: /\b(?:summari[sz](?:e|es|ing|ation)|summar(?:y|ies)|digest|tldr|recaps?)\b/i,
  },
  {
    task: 'extraction',
    pattern:
      /\b(?:tagging|tags?|classif(?:y|ies|ication)|extract(?:ion|ing)?|label(?:ing|s)?|pars(?:e|ing)|ner|categori[sz](?:e|ation))\b/i,
  },
  {
    task: 'chat',
    pattern: /\b(?:support|chatbots?|chats?|assistant|customer\s+service|q&?a|helpdesk|copilot)\b/i,
  },
];

const FIELD_WEIGHTS: Readonly<Record<IntakeTrackedField, number>> = {
  provider: 0.08,
  modelId: 0.22,
  requestsPerMonth: 0.22,
  taskType: 0.16,
  avgInputTokens: 0.1,
  avgOutputTokens: 0.1,
  qualityRequirement: 0.04,
  repeatedPrefixPct: 0.04,
  batchablePct: 0.04,
};

function parseHumanNumber(raw: string): number | null {
  const match = /^([0-9][0-9,]*(?:\.[0-9]+)?)\s*([kmb])?$/i.exec(raw.trim());
  if (!match || !match[1]) {
    return null;
  }

  const base = Number(match[1].replaceAll(',', ''));
  if (!Number.isFinite(base) || base <= 0) {
    return null;
  }

  const suffix = match[2]?.toLowerCase();
  const multiplier =
    suffix === 'k' ? 1_000 : suffix === 'm' ? 1_000_000 : suffix === 'b' ? 1_000_000_000 : 1;
  return base * multiplier;
}

function splitWorkloadClauses(text: string): string[] {
  const normalized = text
    .replace(/\r\n/g, '\n')
    .replace(
      /\s+(?:we\s+also\s+(?:run|use|have)|and\s+also|additionally[, ]+|plus[, ]+)\s*/gi,
      '\n',
    )
    .replace(/[;]\s+/g, '\n');

  const rawClauses = normalized
    .split('\n')
    .map((part) => part.replace(/^[-*•\d.)]+\s+/, '').trim())
    .filter((part) => part.length > 0);

  return rawClauses.length > 0 ? rawClauses : [text.trim()];
}

function extractModel(clause: string): { model: ModelPricing; stated: boolean } {
  for (const alias of MODEL_ALIASES) {
    if (alias.pattern.test(clause)) {
      const model = getModelById(alias.modelId);
      if (model) {
        return { model, stated: alias.exact };
      }
    }
  }

  const fallback = getModelById(RULE_PARSER_DEFAULTS.modelId);
  if (!fallback) {
    throw new Error(`Default model "${RULE_PARSER_DEFAULTS.modelId}" missing from registry`);
  }
  return { model: fallback, stated: false };
}

function extractRequestsPerMonth(clause: string): { value: number; stated: boolean } {
  const numToken = '([0-9][0-9,]*(?:\\.[0-9]+)?\\s*[kmb]?)';
  const unitToken =
    '(?:requests?|calls?|chats?|docs?|documents?|messages?|queries?|tickets?|items?|emails?|prompts?|runs?|jobs?|tasks?|summaries|reviews?)';
  const descriptorGap = '(?:[a-z0-9&_-]+\\s+){0,3}';

  // Pattern 1: "40k support chats/day", "1.2M code review calls per month", "15,000 docs/night"
  const explicitUnitPeriod = new RegExp(
    `${numToken}\\s+${descriptorGap}${unitToken}?\\s*(?:/|per\\s+|a\\s+|each\\s+)(day|daily|night|nightly|week|weekly|month|monthly|mo|year|yearly|annual)\\b`,
    'i',
  );
  const directPeriod = new RegExp(
    `${numToken}\\s*(?:${unitToken}\\s*)?(?:/|per\\s+|a\\s+|each\\s+)(day|daily|night|nightly|week|weekly|month|monthly|mo|year|yearly|annual)\\b`,
    'i',
  );
  const m1 = directPeriod.exec(clause) ?? explicitUnitPeriod.exec(clause);
  if (m1?.[1] && m1[2]) {
    const raw = parseHumanNumber(m1[1]);
    if (raw !== null) {
      const periodKey = m1[2].toLowerCase();
      const mult =
        periodKey.startsWith('day') || periodKey === 'daily'
          ? PERIOD_TO_MONTH_MULTIPLIER.day
          : periodKey.startsWith('night')
            ? PERIOD_TO_MONTH_MULTIPLIER.night
            : periodKey.startsWith('week')
              ? PERIOD_TO_MONTH_MULTIPLIER.week
              : periodKey.startsWith('year') || periodKey === 'annual'
                ? PERIOD_TO_MONTH_MULTIPLIER.year
                : PERIOD_TO_MONTH_MULTIPLIER.month;
      return {
        value: Math.min(1_000_000_000, Math.max(1, Math.round(raw * mult))),
        stated: true,
      };
    }
  }

  // Pattern 2: "nightly 15,000 docs" / "daily 200k tickets" / "weekly 40k summaries"
  const prefixPeriod = new RegExp(
    `\\b(daily|nightly|weekly|monthly|yearly|annual)\\s+(?:~|about|around)?\\s*${numToken}\\s*${unitToken}\\b`,
    'i',
  );
  const m2 = prefixPeriod.exec(clause);
  if (m2?.[1] && m2[2]) {
    const raw = parseHumanNumber(m2[2]);
    if (raw !== null) {
      const p = m2[1].toLowerCase();
      const mult =
        p === 'daily'
          ? PERIOD_TO_MONTH_MULTIPLIER.day
          : p === 'nightly'
            ? PERIOD_TO_MONTH_MULTIPLIER.night
            : p === 'weekly'
              ? PERIOD_TO_MONTH_MULTIPLIER.week
              : p === 'yearly' || p === 'annual'
                ? PERIOD_TO_MONTH_MULTIPLIER.year
                : PERIOD_TO_MONTH_MULTIPLIER.month;
      return {
        value: Math.min(1_000_000_000, Math.max(1, Math.round(raw * mult))),
        stated: true,
      };
    }
  }

  // Pattern 3: bare count with unit (e.g. "200,000 calls", "40k tickets", "40k support chats")
  const bareWithUnit = new RegExp(`${numToken}\\s*(?:${descriptorGap})?${unitToken}\\b`, 'i');
  const m3 = bareWithUnit.exec(clause);
  if (m3?.[1]) {
    const raw = parseHumanNumber(m3[1]);
    if (raw !== null) {
      const mult = /\b(?:nightly|overnight|every\s+night)\b/i.test(clause)
        ? PERIOD_TO_MONTH_MULTIPLIER.night
        : /\b(?:daily|every\s+day)\b/i.test(clause)
          ? PERIOD_TO_MONTH_MULTIPLIER.day
          : /\b(?:weekly|every\s+week)\b/i.test(clause)
            ? PERIOD_TO_MONTH_MULTIPLIER.week
            : PERIOD_TO_MONTH_MULTIPLIER.month;
      return {
        value: Math.min(1_000_000_000, Math.max(1, Math.round(raw * mult))),
        stated: true,
      };
    }
  }

  return { value: RULE_PARSER_DEFAULTS.requestsPerMonth, stated: false };
}

function extractTokens(
  clause: string,
  kind: 'input' | 'output',
): { value: number; stated: boolean } {
  const label = kind === 'input' ? '(?:input|in|prompt)' : '(?:output|out|completion)';
  const regex = new RegExp(
    `([0-9][0-9,]*(?:\\.[0-9]+)?\\s*[kmb]?)\\s*(?:avg\\s+|average\\s+)?${label}(?:\\s+tokens?)?\\b`,
    'i',
  );
  const match = regex.exec(clause);
  if (match?.[1]) {
    const parsed = parseHumanNumber(match[1]);
    if (parsed !== null) {
      const max = kind === 'input' ? 2_000_000 : 500_000;
      return {
        value: Math.min(max, Math.max(1, Math.round(parsed))),
        stated: true,
      };
    }
  }

  return {
    value:
      kind === 'input' ? RULE_PARSER_DEFAULTS.avgInputTokens : RULE_PARSER_DEFAULTS.avgOutputTokens,
    stated: false,
  };
}

function extractTask(clause: string): { value: TaskType; stated: boolean } {
  for (const entry of TASK_PATTERNS) {
    if (entry.pattern.test(clause)) {
      return { value: entry.task, stated: true };
    }
  }
  return { value: RULE_PARSER_DEFAULTS.taskType, stated: false };
}

function extractQuality(clause: string): { value: QualityRequirement; stated: boolean } {
  if (
    /\b(?:must\s+stay\s+frontier|frontier\s+only|highest\s+quality|best\s+quality|no\s+downgrade|mission[- ]?critical)\b/i.test(
      clause,
    )
  ) {
    return { value: 'must stay frontier', stated: true };
  }
  if (
    /\b(?:cheapest|lowest\s+cost|budget|cost[- ]?sensitive|as\s+cheap\s+as\s+possible)\b/i.test(
      clause,
    )
  ) {
    return { value: 'cheapest that works', stated: true };
  }
  if (/\b(?:good\s+enough|decent|balanced|acceptable|fine|moderate)\b/i.test(clause)) {
    return { value: 'good enough', stated: true };
  }
  return { value: RULE_PARSER_DEFAULTS.qualityRequirement, stated: false };
}

function extractRepeatedPrefixPct(clause: string): { value: number; stated: boolean } {
  const match =
    /(\d{1,3}(?:\.\d+)?)\s*%\s*(?:of\s+(?:the\s+)?(?:prompt|input|tokens?)\s+)?(?:is\s+(?:a\s+)?)?(?:repeated|shared|cached|prefix|system\s+prompt)/i.exec(
      clause,
    ) ??
    /(?:repeated|shared|cached|prefix|system\s+prompt)[^.]{0,30}?(\d{1,3}(?:\.\d+)?)\s*%/i.exec(
      clause,
    );

  if (match?.[1]) {
    const num = Number(match[1]);
    if (Number.isFinite(num)) {
      return { value: Math.min(100, Math.max(0, num)), stated: true };
    }
  }
  return { value: RULE_PARSER_DEFAULTS.repeatedPrefixPct, stated: false };
}

function extractBatchablePct(clause: string): { value: number; stated: boolean } {
  if (/\b(?:fully|100%)\s+batch(?:able)?\b/i.test(clause)) {
    return { value: 100, stated: true };
  }
  const match =
    /(\d{1,3}(?:\.\d+)?)\s*%\s*(?:batch(?:able)?|async)/i.exec(clause) ??
    /(?:batch(?:able)?|async)[^.]{0,20}?(\d{1,3}(?:\.\d+)?)\s*%/i.exec(clause);
  if (match?.[1]) {
    const num = Number(match[1]);
    if (Number.isFinite(num)) {
      return { value: Math.min(100, Math.max(0, num)), stated: true };
    }
  }
  if (/\b(?:nightly|overnight|batch\s+job|offline)\b/i.test(clause)) {
    return { value: 100, stated: false };
  }
  return { value: RULE_PARSER_DEFAULTS.batchablePct, stated: false };
}

function buildLabel(task: TaskType, index: number): string {
  const names: Readonly<Record<TaskType, string>> = {
    chat: 'Chat workload',
    extraction: 'Extraction / tagging',
    summarisation: 'Summarisation',
    code: 'Code workload',
    rag: 'Search / RAG',
    agentic: 'Agentic workflow',
  };
  return index === 0 ? names[task] : `${names[task]} ${index + 1}`;
}

function scoreLineConfidence(fieldSources: IntakeLineOutput['fieldSources']): number {
  let score = 0;
  for (const field of INTAKE_TRACKED_FIELDS) {
    if (fieldSources[field] === 'stated') {
      score += FIELD_WEIGHTS[field];
    }
  }
  return Number(score.toFixed(2));
}

function parseSingleClause(
  clause: string,
  index: number,
): {
  line: IntakeLineOutput;
  confidence: number;
  hasAnySignal: boolean;
} {
  const modelMatch = extractModel(clause);
  const requestsMatch = extractRequestsPerMonth(clause);
  const inputTokensMatch = extractTokens(clause, 'input');
  const outputTokensMatch = extractTokens(clause, 'output');
  const taskMatch = extractTask(clause);
  const qualityMatch = extractQuality(clause);
  const prefixMatch = extractRepeatedPrefixPct(clause);
  const batchMatch = extractBatchablePct(clause);

  const hasExplicitModelAlias = MODEL_ALIASES.some((alias) => alias.pattern.test(clause));
  const hasAnySignal =
    hasExplicitModelAlias ||
    requestsMatch.stated ||
    inputTokensMatch.stated ||
    outputTokensMatch.stated ||
    taskMatch.stated;

  const fieldSources: IntakeLineOutput['fieldSources'] = {
    provider: modelMatch.stated ? 'stated' : 'inferred',
    modelId: modelMatch.stated ? 'stated' : 'inferred',
    requestsPerMonth: requestsMatch.stated ? 'stated' : 'inferred',
    avgInputTokens: inputTokensMatch.stated ? 'stated' : 'inferred',
    avgOutputTokens: outputTokensMatch.stated ? 'stated' : 'inferred',
    taskType: taskMatch.stated ? 'stated' : 'inferred',
    qualityRequirement: qualityMatch.stated ? 'stated' : 'inferred',
    repeatedPrefixPct: prefixMatch.stated ? 'stated' : 'inferred',
    batchablePct: batchMatch.stated ? 'stated' : 'inferred',
  };

  const inferredFields: IntakeTrackedField[] = INTAKE_TRACKED_FIELDS.filter(
    (field) => fieldSources[field] === 'inferred',
  );

  const line: IntakeLineOutput = {
    label: buildLabel(taskMatch.value, index),
    provider: modelMatch.model.provider,
    modelId: modelMatch.model.id,
    requestsPerMonth: requestsMatch.value,
    avgInputTokens: inputTokensMatch.value,
    avgOutputTokens: outputTokensMatch.value,
    taskType: taskMatch.value,
    qualityRequirement: qualityMatch.value,
    repeatedPrefixPct: prefixMatch.value,
    batchablePct: batchMatch.value,
    fieldSources,
    inferredFields,
  };

  return {
    line,
    confidence: scoreLineConfidence(fieldSources),
    hasAnySignal,
  };
}

/**
 * Deterministic, LLM-free plain-English workload parser.
 * Extracts up to `MAX_WORKLOAD_LINES` structured lines validated against `intakeLlmOutputSchema`,
 * marks every field as `"stated"` or `"inferred"`, uses clearly labelled token defaults,
 * and returns a confidence score in `[0, 1]`.
 */
export function parseWorkloadByRules(description: string): RuleParseResult | null {
  const trimmed = description.trim();
  if (!trimmed) {
    return null;
  }

  const clauses = splitWorkloadClauses(trimmed).slice(0, MAX_WORKLOAD_LINES);
  const parsedClauses = clauses
    .map((clause, index) => parseSingleClause(clause, index))
    .filter((entry) => entry.hasAnySignal);

  if (parsedClauses.length === 0) {
    return null;
  }

  const candidateLines = parsedClauses.map((entry) => entry.line);
  const validated = intakeLlmOutputSchema.safeParse({ lines: candidateLines });
  if (!validated.success) {
    return null;
  }

  const avgConfidence =
    parsedClauses.reduce((sum, entry) => sum + entry.confidence, 0) / parsedClauses.length;
  const defaultsUsed = validated.data.lines.some((line) => line.inferredFields.length > 0);

  return {
    lines: validated.data.lines,
    confidence: Number(avgConfidence.toFixed(2)),
    defaultsUsed,
  };
}
