import { describe, expect, it } from 'vitest';

import { RULE_PARSER_DEFAULTS, parseWorkloadByRules } from '@/lib/intake/ruleParser';

describe('parseWorkloadByRules', () => {
  it('parses shorthand numbers (40k, 1.2M, 200,000) and converts day/week/night to monthly', () => {
    const result = parseWorkloadByRules(
      'We handle 40k support chats/day on gpt-4; we also run 200,000 tagging calls a week on claude haiku; plus nightly 1.2k docs summarise on gemini flash.',
    );

    expect(result).not.toBeNull();
    expect(result?.lines).toHaveLength(3);

    const chat = result?.lines[0];
    expect(chat?.requestsPerMonth).toBe(40_000 * 30); // 1,200,000
    expect(chat?.taskType).toBe('chat');
    expect(chat?.modelId).toBe('gpt-6.3-astra');
    expect(chat?.fieldSources.modelId).toBe('inferred'); // legacy "gpt-4" alias
    expect(chat?.fieldSources.requestsPerMonth).toBe('stated');

    const tagging = result?.lines[1];
    expect(tagging?.requestsPerMonth).toBe(200_000 * 4); // 800,000
    expect(tagging?.taskType).toBe('extraction');
    expect(tagging?.modelId).toBe('claude-haiku-5-5');

    const docs = result?.lines[2];
    expect(docs?.requestsPerMonth).toBe(1_200 * 30); // 36,000
    expect(docs?.taskType).toBe('summarisation');
    expect(docs?.batchablePct).toBe(100);
    expect(docs?.fieldSources.batchablePct).toBe('inferred'); // inferred from "nightly"
  });

  it('recognizes model aliases like "claude sonnet" and task keywords for code, RAG, and agentic', () => {
    const result = parseWorkloadByRules(
      '1.2M code review calls/month on claude sonnet; 200,000 RAG search queries/mo on deepseek pro; 40k autonomous agent runs/month on mistral large.',
    );

    expect(result).not.toBeNull();
    expect(result?.lines).toHaveLength(3);

    expect(result?.lines[0]?.provider).toBe('anthropic');
    expect(result?.lines[0]?.modelId).toBe('claude-sonnet-5-5');
    expect(result?.lines[0]?.taskType).toBe('code');
    expect(result?.lines[0]?.requestsPerMonth).toBe(1_200_000);

    expect(result?.lines[1]?.modelId).toBe('deepseek-v4-pro');
    expect(result?.lines[1]?.taskType).toBe('rag');
    expect(result?.lines[1]?.requestsPerMonth).toBe(200_000);

    expect(result?.lines[2]?.modelId).toBe('mistral-large-4-0');
    expect(result?.lines[2]?.taskType).toBe('agentic');
    expect(result?.lines[2]?.requestsPerMonth).toBe(40_000);
  });

  it('marks defaulted token counts as inferred and returns a higher confidence when fields are stated', () => {
    const minimal = parseWorkloadByRules('We use gpt-4 for customer support.');
    const detailed = parseWorkloadByRules(
      'We run 120,000 support chat calls/month on GPT-6.3 Astra with 2,000 input tokens and 350 output tokens, 60% repeated prefix, 20% batchable, where good enough quality is fine.',
    );

    expect(minimal).not.toBeNull();
    expect(detailed).not.toBeNull();

    expect(minimal?.lines[0]?.avgInputTokens).toBe(RULE_PARSER_DEFAULTS.avgInputTokens);
    expect(minimal?.lines[0]?.avgOutputTokens).toBe(RULE_PARSER_DEFAULTS.avgOutputTokens);
    expect(minimal?.lines[0]?.fieldSources.avgInputTokens).toBe('inferred');
    expect(minimal?.lines[0]?.fieldSources.avgOutputTokens).toBe('inferred');
    expect(minimal?.defaultsUsed).toBe(true);

    expect(detailed?.lines[0]?.avgInputTokens).toBe(2_000);
    expect(detailed?.lines[0]?.avgOutputTokens).toBe(350);
    expect(detailed?.lines[0]?.repeatedPrefixPct).toBe(60);
    expect(detailed?.lines[0]?.batchablePct).toBe(20);
    expect(detailed?.lines[0]?.fieldSources.modelId).toBe('stated');
    expect(detailed?.confidence).toBeGreaterThan(minimal!.confidence);
  });

  it('returns null for unparseable text with no model, volume, or task signals', () => {
    expect(parseWorkloadByRules('Hello there, just checking out this website!')).toBeNull();
    expect(parseWorkloadByRules('   ')).toBeNull();
  });
});
