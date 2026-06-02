import { embed, getSupabase } from '../utils/providers.ts';
import { prepareDecisionText } from '../utils/embeddings.ts';
import { generateUniqueShortId } from './short-id.ts';
import { findSimilarDecisions } from './find-similar.ts';
import type { DecisionSource, DecisionStatus, SimilarDecision } from './types.ts';

export interface LogDecisionInput {
  question: string;
  context?: string;
  options?: string[];
  chosen?: string;
  rationale?: string;
  expected_outcome?: string;
  confidence_score?: number;
  tags?: string[];
  company?: string;
  source?: DecisionSource;
  status?: DecisionStatus;
  module?: string;
  issue_signature?: string;
}

export interface LogDecisionResult {
  id: string;
  short_id: string | null;
  matches: SimilarDecision[];
}

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export async function logDecision(input: LogDecisionInput): Promise<LogDecisionResult> {
  const source = input.source ?? 'manual';
  const status = input.status ?? (source === 'ai-recommendation' ? 'pending' : 'logged');

  let matches: SimilarDecision[] = [];
  try {
    matches = await findSimilarDecisions(input.question, { company: input.company });
  } catch {
    // best-effort
  }

  let short_id: string | null = null;
  if (source === 'ai-recommendation') {
    try {
      short_id = await generateUniqueShortId();
    } catch {
      // best-effort
    }
  }

  const outcome_assessed_at =
    status === 'pending'
      ? null
      : new Date(Date.now() + THIRTY_DAYS_MS).toISOString();

  const sb = getSupabase();
  const { data, error } = await sb
    .from('decisions')
    .insert({
      question: input.question,
      context: input.context ?? null,
      options: input.options ?? [],
      chosen: input.chosen ?? null,
      rationale: input.rationale ?? null,
      expected_outcome: input.expected_outcome ?? null,
      tags: input.tags ?? [],
      company: input.company ?? null,
      confidence_score: input.confidence_score ?? null,
      source,
      status,
      module: input.module ?? null,
      issue_signature: input.issue_signature ?? null,
      short_id,
      outcome_assessed_at,
    })
    .select('id, short_id')
    .single();

  if (error) throw new Error(`logDecision insert error: ${error.message}`);

  const id = (data as any).id as string;

  // async embed — non-fatal
  (async () => {
    try {
      const text = prepareDecisionText(input);
      const embedding = await embed(text, 'document');
      await sb
        .from('decisions')
        .update({ embedding })
        .eq('id', id);
    } catch {
      // non-fatal
    }
  })();

  return { id, short_id: (data as any).short_id ?? null, matches };
}
