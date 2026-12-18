import { nanoid } from 'nanoid';

import { MODELS, type ModelPricing } from '@/data/models';
import { MAX_WORKLOAD_LINES, type WorkloadLineInput } from '@/lib/schemas';

export const MAX_CSV_FILE_BYTES = 2 * 1024 * 1024;

export type CsvSourceFormat = 'openai' | 'anthropic' | 'generic';

export type ParseUsageCsvResult =
  | {
      readonly ok: true;
      readonly lines: WorkloadLineInput[];
      readonly source: CsvSourceFormat;
      readonly rowCount: number;
      readonly skippedModels: readonly string[];
      readonly truncatedCount: number;
    }
  | {
      readonly ok: false;
      readonly error: string;
    };

interface ModelAggregate {
  readonly model: ModelPricing;
  requests: number;
  inputTokens: number;
  outputTokens: number;
  cachedReadTokens: number;
}

const MODEL_HEADERS = ['model', 'model_id', 'model_name', 'snapshot'] as const;
const REQUEST_HEADERS = [
  'num_model_requests',
  'n_requests',
  'requests',
  'request_count',
  'count',
] as const;
const INPUT_TOKEN_HEADERS = [
  'input_tokens',
  'n_context_tokens_total',
  'prompt_tokens',
  'uncached_input_tokens',
  'input_tokens_uncached',
] as const;
const OUTPUT_TOKEN_HEADERS = [
  'output_tokens',
  'n_generated_tokens_total',
  'completion_tokens',
] as const;
const CACHED_INPUT_HEADERS = [
  'input_cached_tokens',
  'cache_read_input_tokens',
  'cached_tokens',
  'cached_input_tokens',
] as const;

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, '_');
}

function findColumnIndex(headers: readonly string[], candidates: readonly string[]): number {
  for (const candidate of candidates) {
    const idx = headers.indexOf(candidate);
    if (idx !== -1) {
      return idx;
    }
  }
  return -1;
}

function detectSourceFormat(headers: readonly string[]): CsvSourceFormat {
  if (
    headers.includes('num_model_requests') ||
    headers.includes('input_cached_tokens') ||
    headers.includes('n_context_tokens_total') ||
    headers.includes('n_generated_tokens_total')
  ) {
    return 'openai';
  }
  if (
    headers.includes('cache_read_input_tokens') ||
    headers.includes('cache_creation_input_tokens') ||
    headers.includes('uncached_input_tokens')
  ) {
    return 'anthropic';
  }
  return 'generic';
}

/**
 * Minimal RFC-4180 CSV parser supporting quoted values, escaped double quotes,
 * embedded commas/newlines, and UTF-8 BOM stripping.
 */
function parseCsvRows(rawCsv: string): string[][] {
  const input = rawCsv.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    const next = input[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\r' && next === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i += 1;
    } else if (char === '\n' || char === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((cells) => cells.some((cell) => cell.trim().length > 0));
}

function parseNonNegativeNumber(raw: string | undefined): number | null {
  if (raw === undefined) {
    return null;
  }
  const cleaned = raw.trim().replaceAll(',', '');
  if (cleaned === '') {
    return 0;
  }
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) {
    return null;
  }
  return num;
}

function resolveModel(
  rawModel: string,
  catalog: readonly ModelPricing[],
): ModelPricing | undefined {
  const normalized = rawModel.trim().toLowerCase();
  if (!normalized) {
    return undefined;
  }

  const exact = catalog.find((m) => m.id.toLowerCase() === normalized);
  if (exact) {
    return exact;
  }

  // Handle dated snapshot IDs like `gpt-6.3-astra-2026-10-01` or `claude-sonnet-5-5-20260901`.
  const byPrefix = [...catalog]
    .sort((a, b) => b.id.length - a.id.length)
    .find((m) => normalized.startsWith(`${m.id.toLowerCase()}-`));
  if (byPrefix) {
    return byPrefix;
  }

  return catalog.find((m) => m.name.toLowerCase() === normalized);
}

/**
 * Parses an OpenAI or Anthropic console usage CSV completely client-side and
 * aggregates usage per model into reviewable `WorkloadLineInput[]`.
 */
export function parseUsageCsv(
  rawCsv: string,
  catalog: readonly ModelPricing[] = MODELS,
): ParseUsageCsvResult {
  if (!rawCsv || rawCsv.trim().length === 0) {
    return {
      ok: false,
      error: 'The CSV file is empty. Upload an OpenAI or Anthropic usage export with header rows.',
    };
  }

  const rows = parseCsvRows(rawCsv);
  const headerRow = rows[0];
  if (!headerRow || rows.length < 2) {
    return {
      ok: false,
      error:
        'No data rows found. Make sure the CSV includes a header row and at least one usage row.',
    };
  }

  const headers = headerRow.map(normalizeHeader);
  const modelCol = findColumnIndex(headers, MODEL_HEADERS);
  const inputCol = findColumnIndex(headers, INPUT_TOKEN_HEADERS);
  const outputCol = findColumnIndex(headers, OUTPUT_TOKEN_HEADERS);
  const requestsCol = findColumnIndex(headers, REQUEST_HEADERS);
  const cachedCol = findColumnIndex(headers, CACHED_INPUT_HEADERS);

  if (modelCol === -1 || inputCol === -1 || outputCol === -1) {
    return {
      ok: false,
      error:
        'Missing required CSV columns. Expected model, input tokens (input_tokens / n_context_tokens_total), and output tokens (output_tokens / n_generated_tokens_total).',
    };
  }

  const source = detectSourceFormat(headers);
  const aggregates = new Map<string, ModelAggregate>();
  const skippedSet = new Set<string>();
  let processedRows = 0;

  for (let rowIndex = 1; rowIndex < rows.length; rowIndex += 1) {
    const cells = rows[rowIndex];
    if (!cells) {
      continue;
    }

    const rawModel = cells[modelCol]?.trim() ?? '';
    if (!rawModel) {
      continue;
    }

    const inputVal = parseNonNegativeNumber(cells[inputCol]);
    const outputVal = parseNonNegativeNumber(cells[outputCol]);
    const requestsVal = requestsCol !== -1 ? parseNonNegativeNumber(cells[requestsCol]) : 1;
    const cachedVal = cachedCol !== -1 ? parseNonNegativeNumber(cells[cachedCol]) : 0;

    if (inputVal === null || outputVal === null || requestsVal === null || cachedVal === null) {
      return {
        ok: false,
        error: `Invalid numeric value on row ${rowIndex + 1}. Ensure requests and token counts are non-negative numbers.`,
      };
    }

    if (requestsVal === 0 && inputVal === 0 && outputVal === 0) {
      continue;
    }

    const model = resolveModel(rawModel, catalog);
    if (!model) {
      skippedSet.add(rawModel);
      continue;
    }

    processedRows += 1;
    const existing = aggregates.get(model.id);
    // OpenAI `input_tokens` / `n_context_tokens_total` may exclude or include cached tokens depending on export.
    // Anthropic `uncached_input_tokens` excludes `cache_read_input_tokens`, so add them when separate.
    const addCachedToInput =
      headers[inputCol] === 'uncached_input_tokens' ||
      headers[inputCol] === 'input_tokens_uncached';
    const totalRowInput = addCachedToInput ? inputVal + cachedVal : inputVal;

    if (existing) {
      existing.requests += requestsVal;
      existing.inputTokens += totalRowInput;
      existing.outputTokens += outputVal;
      existing.cachedReadTokens += cachedVal;
    } else {
      aggregates.set(model.id, {
        model,
        requests: requestsVal,
        inputTokens: totalRowInput,
        outputTokens: outputVal,
        cachedReadTokens: cachedVal,
      });
    }
  }

  if (aggregates.size === 0) {
    const skippedList = Array.from(skippedSet).slice(0, 5);
    const suffix = skippedList.length > 0 ? ` Unrecognized models: ${skippedList.join(', ')}.` : '';
    return {
      ok: false,
      error: `No rows matched models in the BillShrink pricing registry.${suffix} Add them manually below instead.`,
    };
  }

  const sortedAggregates = Array.from(aggregates.values()).sort(
    (a, b) => b.inputTokens + b.outputTokens - (a.inputTokens + a.outputTokens),
  );
  const kept = sortedAggregates.slice(0, MAX_WORKLOAD_LINES);
  const truncatedCount = Math.max(0, sortedAggregates.length - MAX_WORKLOAD_LINES);

  const lines: WorkloadLineInput[] = kept.map((agg) => {
    const safeRequests = Math.max(1, Math.round(agg.requests));
    const avgInputTokens = Math.min(
      2_000_000,
      Math.max(1, Math.round(agg.inputTokens / safeRequests)),
    );
    const avgOutputTokens = Math.min(
      500_000,
      Math.max(1, Math.round(agg.outputTokens / safeRequests)),
    );
    const repeatedPrefixPct =
      agg.inputTokens > 0
        ? Math.min(100, Math.max(0, Math.round((agg.cachedReadTokens / agg.inputTokens) * 100)))
        : 0;

    return {
      id: nanoid(8),
      label: `${agg.model.name} (CSV)`,
      provider: agg.model.provider,
      modelId: agg.model.id,
      requestsPerMonth: safeRequests,
      avgInputTokens,
      avgOutputTokens,
      taskType: 'chat',
      qualityRequirement: 'good enough',
      repeatedPrefixPct,
      batchablePct: 0,
    };
  });

  return {
    ok: true,
    lines,
    source,
    rowCount: processedRows,
    skippedModels: Array.from(skippedSet),
    truncatedCount,
  };
}
