import { NextResponse } from 'next/server';
import { z } from 'zod';

import { calculateCostUsd } from '@/lib/engine';
import { parseWorkloadByRules } from '@/lib/intake/ruleParser';
import {
  MAX_INTAKE_CHARS,
  intakeRequestSchema,
  parseIntakeLlmOutput,
  type IntakeErrorCode,
} from '@/lib/schemas';
import {
  DEFAULT_LLM_ESTIMATE_PRICING,
  DailySpendCapError,
  assertWithinSpendCap,
  estimateCost,
  getClientIp,
  rateLimit,
  recordLlmSpend,
} from '@/lib/server';
import {
  INTAKE_GEMINI_MODEL,
  INTAKE_TIMEOUT_MS,
  buildIntakeSystemPrompt,
} from '@/lib/server/intake-prompt';

const geminiResponseSchema = z.object({
  candidates: z
    .array(
      z.object({
        content: z.object({
          parts: z.array(
            z.object({
              text: z.string().optional(),
            }),
          ),
        }),
      }),
    )
    .optional(),
  usageMetadata: z
    .object({
      promptTokenCount: z.number().int().nonnegative().optional(),
      candidatesTokenCount: z.number().int().nonnegative().optional(),
    })
    .optional(),
});

function errorResponse(code: IntakeErrorCode, message: string, status: number): NextResponse {
  return NextResponse.json({ error: { code, message } }, { status });
}

function fallbackOrError(
  description: string,
  code: IntakeErrorCode,
  message: string,
  status: number,
): NextResponse {
  const ruleResult = parseWorkloadByRules(description);
  if (ruleResult) {
    return NextResponse.json(
      {
        lines: ruleResult.lines,
        model: 'rule-parser-fallback',
        fallback: {
          reason: code,
          message,
          confidence: ruleResult.confidence,
        },
      },
      { status: 200 },
    );
  }
  return errorResponse(code, message, status);
}

function getRateLimitPerMin(): number {
  const parsed = z.coerce.number().int().positive().safeParse(process.env.IP_RATE_LIMIT_PER_MIN);
  return parsed.success ? parsed.data : 5;
}

function getDailyCapUsd(): number {
  const parsed = z.coerce.number().positive().safeParse(process.env.LLM_DAILY_CAP_USD);
  return parsed.success ? parsed.data : 2;
}

function isAbortOrTimeoutError(err: unknown): boolean {
  if (!(err instanceof Error)) {
    return false;
  }
  return err.name === 'TimeoutError' || err.name === 'AbortError';
}

export async function POST(request: Request): Promise<NextResponse> {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return errorResponse('INVALID_INPUT', 'Invalid JSON request body.', 400);
  }

  // Distinguish >1000 char payloads explicitly so clients receive INPUT_TOO_LONG.
  if (
    typeof rawBody === 'object' &&
    rawBody !== null &&
    'description' in rawBody &&
    typeof rawBody.description === 'string' &&
    rawBody.description.trim().length > MAX_INTAKE_CHARS
  ) {
    return errorResponse(
      'INPUT_TOO_LONG',
      `Description exceeds the ${MAX_INTAKE_CHARS}-character limit.`,
      400,
    );
  }

  const parsedRequest = intakeRequestSchema.safeParse(rawBody);
  if (!parsedRequest.success) {
    const firstIssue = parsedRequest.error.issues[0];
    return errorResponse('INVALID_INPUT', firstIssue?.message ?? 'Invalid request input.', 400);
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return errorResponse(
      'AI_UNAVAILABLE',
      'AI workload parsing is currently disabled. Use the manual calculator below.',
      503,
    );
  }

  const ip = getClientIp(request.headers);
  const maxPerMin = getRateLimitPerMin();
  try {
    const limitResult = await rateLimit(ip, 'intake', maxPerMin, 60);
    if (!limitResult.allowed) {
      return errorResponse(
        'RATE_LIMITED',
        `Too many parsing requests. Please wait until ${new Date(limitResult.resetAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' })} UTC or use the manual form below.`,
        429,
      );
    }
  } catch {
    return errorResponse(
      'AI_UNAVAILABLE',
      'Rate limiter is temporarily unavailable. Use the manual calculator below.',
      503,
    );
  }

  const systemPrompt = buildIntakeSystemPrompt();
  const userDescription = parsedRequest.data.description;
  const estimatedUsd = estimateCost(systemPrompt.length + userDescription.length);
  const capUsd = getDailyCapUsd();

  try {
    await assertWithinSpendCap(estimatedUsd, { capUsd });
  } catch (err) {
    if (err instanceof DailySpendCapError) {
      return fallbackOrError(
        userDescription,
        'DAILY_CAP_EXCEEDED',
        'Daily AI quota reached. Deterministic cost optimization is still available below, and AI parsing resets at 00:00 UTC.',
        429,
      );
    }
    return fallbackOrError(
      userDescription,
      'AI_UNAVAILABLE',
      'Spend guard is temporarily unavailable. Use the manual calculator below.',
      503,
    );
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${INTAKE_GEMINI_MODEL}:generateContent`;

  let upstreamResponse: Response;
  try {
    upstreamResponse = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: userDescription }],
          },
        ],
        generationConfig: {
          temperature: 0,
          responseMimeType: 'application/json',
        },
      }),
      signal: AbortSignal.timeout(INTAKE_TIMEOUT_MS),
    });
  } catch (err) {
    if (isAbortOrTimeoutError(err)) {
      return fallbackOrError(
        userDescription,
        'TIMEOUT',
        'AI parsing timed out after 10 seconds. Please retry or use the manual form below.',
        504,
      );
    }
    return fallbackOrError(
      userDescription,
      'UPSTREAM_API_ERROR',
      'Could not reach the AI provider. Please use the manual form below.',
      502,
    );
  }

  if (!upstreamResponse.ok) {
    return fallbackOrError(
      userDescription,
      'UPSTREAM_API_ERROR',
      'The AI provider returned an error. Please use the manual form below.',
      502,
    );
  }

  let upstreamJson: unknown;
  try {
    upstreamJson = await upstreamResponse.json();
  } catch {
    return fallbackOrError(
      userDescription,
      'INVALID_LLM_OUTPUT',
      'The AI provider returned malformed JSON. Please use the manual form below.',
      502,
    );
  }

  const parsedEnvelope = geminiResponseSchema.safeParse(upstreamJson);
  if (!parsedEnvelope.success) {
    return fallbackOrError(
      userDescription,
      'INVALID_LLM_OUTPUT',
      'Unexpected response format from the AI provider. Please use the manual form below.',
      502,
    );
  }

  const promptTokens = parsedEnvelope.data.usageMetadata?.promptTokenCount;
  const outputTokens = parsedEnvelope.data.usageMetadata?.candidatesTokenCount;
  const actualCostUsd =
    promptTokens !== undefined && outputTokens !== undefined
      ? calculateCostUsd({ inputTokens: promptTokens, outputTokens }, DEFAULT_LLM_ESTIMATE_PRICING)
      : estimatedUsd;

  try {
    await recordLlmSpend(actualCostUsd);
  } catch {
    // Log-safe failure: do not block returning a valid parsed response after provider billing occurred.
  }

  const textOutput =
    parsedEnvelope.data.candidates?.[0]?.content.parts
      .map((part) => part.text ?? '')
      .join('')
      .trim() ?? '';

  if (!textOutput) {
    return fallbackOrError(
      userDescription,
      'INVALID_LLM_OUTPUT',
      'The AI provider returned an empty response. Please use the manual form below.',
      502,
    );
  }

  const validated = parseIntakeLlmOutput(textOutput);
  if (!validated.ok) {
    return fallbackOrError(
      userDescription,
      'INVALID_LLM_OUTPUT',
      `Could not validate AI output (${validated.reason}). Please use the manual form below.`,
      502,
    );
  }

  return NextResponse.json(
    {
      lines: validated.data.lines,
      model: INTAKE_GEMINI_MODEL,
    },
    { status: 200 },
  );
}
