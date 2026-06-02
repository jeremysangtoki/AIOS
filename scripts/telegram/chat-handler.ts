// Plain-English Telegram agent.
// Messages from your phone are routed here — Claude answers using tool calls against your live data.
// Billing: Anthropic API (pay-as-you-go).
//
// This ships with a universal toolset that works for ANY business from day one:
//   - query_database: run a read-only SQL query against your Supabase tables
//   - query_decisions: read recent logged decisions
//   - log_decision: log a new decision
//   - query_outputs: read your latest brief
//
// As you build live integrations (email, calendar, CRM) with /connect-data, you can add
// matching tools here. Ask Claude Code: "add a tool to my Telegram agent for <integration>".

import Anthropic from '@anthropic-ai/sdk';
import { readFileSync } from 'fs';
import { readdir, readFile } from 'fs/promises';
import { join } from 'path';
import { supabase } from '../utils/client.ts';

const MAX_ITERATIONS = 5;
const MODEL = 'claude-sonnet-4-6';

function readContextFiles(): string {
  const root = join(process.cwd(), 'context');
  const files = ['personal-info.md', 'companies.md', 'strategy.md', 'current-data.md'];
  return files.map(f => {
    try {
      return `### context/${f}\n\n${readFileSync(join(root, f), 'utf-8')}`;
    } catch {
      return `### context/${f}\n\n[Not found]`;
    }
  }).join('\n\n---\n\n');
}

const AGENT_RULES = `
You are this business owner's AI OS assistant, accessible via Telegram.
You have tools to query and act on their business data. Use them whenever the question touches their data, decisions, or metrics.

Rules:
- Be direct and concise. These are Telegram messages, not essays.
- Plain text. No markdown tables, minimal asterisks.
- Lead with the answer. Add context only if it adds value.
- Maximum 3 to 4 sentences unless the question genuinely needs more.
- If data is unavailable or you don't know, say so clearly. Never invent data.
- Respect the owner's communication style and standing rules from their context files when drafting any text.
- For query_database: only ever run read-only SELECT statements. Never write, update, or delete.
`;

const TOOLS: Anthropic.Tool[] = [
  {
    name: 'query_database',
    description: 'Run a read-only SQL SELECT query against the business Supabase database. Use this for any question about numbers, records, counts, pipeline, clients, or anything stored in the database. Only SELECT statements are allowed. If you do not know the table names, query the information_schema first (e.g. SELECT table_name FROM information_schema.tables WHERE table_schema = \'public\').',
    input_schema: {
      type: 'object' as const,
      properties: {
        sql: { type: 'string', description: 'A single read-only SQL SELECT statement.' },
      },
      required: ['sql'],
    },
  },
  {
    name: 'query_decisions',
    description: 'Get recent decisions logged in the decision engine — question, chosen path, rationale, date.',
    input_schema: {
      type: 'object' as const,
      properties: {
        limit: { type: 'number', description: 'How many to return (default 10, max 25)' },
      },
      required: [],
    },
  },
  {
    name: 'log_decision',
    description: 'Log a business decision to the decision engine. Use when the owner explicitly wants to record a decision from Telegram.',
    input_schema: {
      type: 'object' as const,
      properties: {
        question: { type: 'string', description: 'The decision question or statement' },
        chosen: { type: 'string', description: 'What was decided' },
        rationale: { type: 'string', description: 'Why this choice was made' },
        tags: { type: 'array', items: { type: 'string' }, description: 'Optional tags' },
      },
      required: ['question', 'chosen'],
    },
  },
  {
    name: 'query_outputs',
    description: 'Read the latest brief or recent brief outputs. Use when asked about the morning brief, today\'s brief, or recent analysis.',
    input_schema: {
      type: 'object' as const,
      properties: {
        limit: { type: 'number', description: 'How many recent briefs to list (default 1)' },
      },
      required: [],
    },
  },
];

async function executeTool(name: string, input: Record<string, unknown>): Promise<string> {
  try {
    switch (name) {
      case 'query_database': {
        const sql = String(input.sql ?? '').trim();
        if (!sql) return 'Error: sql is required';
        // Guardrail: read-only. Reject anything that isn't a SELECT / WITH.
        const lowered = sql.toLowerCase();
        if (!/^(select|with)\b/.test(lowered) || /\b(insert|update|delete|drop|alter|truncate|create|grant|revoke)\b/.test(lowered)) {
          return 'Error: only read-only SELECT queries are allowed.';
        }
        const { data, error } = await supabase.rpc('exec_sql', { query: sql }).then(
          (r: any) => r,
          () => ({ data: null, error: { message: 'rpc_unavailable' } })
        );
        if (error && error.message === 'rpc_unavailable') {
          return 'Error: direct SQL is not enabled. Ask Claude Code to add a read-only exec_sql function, or query a known table by name instead.';
        }
        if (error) return `Error: ${error.message}`;
        return JSON.stringify(data ?? []);
      }

      case 'query_decisions': {
        const limit = Math.min(Number(input.limit ?? 10), 25);
        const { data, error } = await supabase
          .from('decisions')
          .select('question, chosen, rationale, created_at, tags, status')
          .order('created_at', { ascending: false })
          .limit(limit);
        if (error) return `Error: ${error.message}`;
        return JSON.stringify(data ?? []);
      }

      case 'log_decision': {
        const { logDecision } = await import('../decisions/log-decision.ts');
        const result = await logDecision({
          question: String(input.question ?? ''),
          chosen: String(input.chosen ?? ''),
          rationale: String(input.rationale ?? ''),
          source: 'telegram-agent',
          status: 'logged',
          tags: Array.isArray(input.tags) ? input.tags.map(String) : ['telegram-agent'],
        });
        return JSON.stringify({ id: result.id, short_id: result.short_id });
      }

      case 'query_outputs': {
        const limit = Math.min(Number(input.limit ?? 1), 5);
        const briefsDir = join(process.cwd(), 'outputs', 'briefs');
        try {
          const files = (await readdir(briefsDir))
            .filter(f => f.endsWith('.md'))
            .sort()
            .reverse()
            .slice(0, limit);
          if (files.length === 0) return 'No brief outputs found yet.';
          const results = [];
          for (const file of files) {
            const content = await readFile(join(briefsDir, file), 'utf-8');
            results.push({ file, preview: content.slice(0, 2000) + (content.length > 2000 ? '…[truncated]' : '') });
          }
          return JSON.stringify(results);
        } catch {
          return 'No brief outputs found yet.';
        }
      }

      default:
        return `Unknown tool: ${name}`;
    }
  } catch (err: any) {
    return `Tool error: ${err.message}`;
  }
}

export async function handleChat(userMessage: string): Promise<string> {
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY ?? '' });
  const contextBlock = readContextFiles();
  const systemText = `${contextBlock}\n\n---\n\n${AGENT_RULES}`;

  const messages: Anthropic.MessageParam[] = [
    { role: 'user', content: userMessage },
  ];

  let lastText = '';

  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 1024,
      system: [
        {
          type: 'text',
          text: systemText,
          cache_control: { type: 'ephemeral' },
        },
      ],
      tools: TOOLS,
      messages,
    });

    for (const block of response.content) {
      if (block.type === 'text') lastText = block.text;
    }

    if (response.stop_reason === 'end_turn') break;

    if (response.stop_reason === 'tool_use') {
      messages.push({ role: 'assistant', content: response.content });

      const toolResults: Anthropic.ToolResultBlockParam[] = [];
      for (const block of response.content) {
        if (block.type === 'tool_use') {
          const result = await executeTool(block.name, block.input as Record<string, unknown>);
          toolResults.push({ type: 'tool_result', tool_use_id: block.id, content: result });
        }
      }
      messages.push({ role: 'user', content: toolResults });
    } else {
      break;
    }
  }

  const reply = lastText.trim() || 'No response generated.';
  return reply.length > 4000 ? reply.slice(0, 3997) + '…' : reply;
}
