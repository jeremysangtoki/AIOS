import { embed, getSupabase } from '../utils/providers.ts';
import type { DecisionSource, DecisionStatus, SimilarDecision } from './types.ts';

export interface FindSimilarOptions {
  threshold?: number;
  limit?: number;
  company?: string;
  sources?: DecisionSource[];
  statuses?: DecisionStatus[];
}

export async function findSimilarDecisions(
  queryText: string,
  opts: FindSimilarOptions = {}
): Promise<SimilarDecision[]> {
  const {
    threshold = 0.5,
    limit = 10,
    company,
    sources,
    statuses = ['logged', 'accepted'],
  } = opts;

  const embedding = await embed(queryText, 'query');
  const sb = getSupabase();

  const { data: rpcData, error: rpcErr } = await (sb as any).rpc('semantic_search', {
    query_embedding: embedding,
    match_threshold: threshold,
    match_count: limit * 4,
  });

  if (rpcErr) throw new Error(`findSimilarDecisions RPC error: ${rpcErr.message}`);

  const rpcRows = (rpcData ?? []) as Array<{
    source_id: string;
    similarity: number;
  }>;

  if (!rpcRows.length) return [];

  const ids = rpcRows.map((r) => r.source_id);
  const { data: rows, error: rowErr } = await sb
    .from('decisions')
    .select(
      'id, short_id, question, chosen, rationale, status, source, reason_category, actual_outcome, company, created_at'
    )
    .in('id', ids);

  if (rowErr) throw new Error(`findSimilarDecisions row fetch error: ${rowErr.message}`);

  const rowMap = new Map(((rows as any[]) ?? []).map((r: any) => [r.id, r]));
  const simMap = new Map(rpcRows.map((r) => [r.source_id, r.similarity]));

  return rpcRows
    .map((r) => {
      const row = rowMap.get(r.source_id) as any;
      if (!row) return null;
      return {
        id: row.id,
        short_id: row.short_id ?? null,
        question: row.question,
        chosen: row.chosen ?? null,
        rationale: row.rationale ?? null,
        status: row.status,
        source: row.source,
        reason_category: row.reason_category ?? null,
        actual_outcome: row.actual_outcome ?? null,
        company: row.company ?? null,
        similarity: simMap.get(r.source_id) ?? 0,
        created_at: row.created_at,
      } as SimilarDecision;
    })
    .filter((r): r is SimilarDecision => {
      if (!r) return false;
      if (statuses && !statuses.includes(r.status as DecisionStatus)) return false;
      if (sources && !sources.includes(r.source as DecisionSource)) return false;
      if (company && r.company !== company) return false;
      return r.similarity >= threshold;
    })
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit);
}
