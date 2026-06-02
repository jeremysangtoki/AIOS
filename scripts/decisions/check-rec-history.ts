import { findSimilarDecisions } from './find-similar.ts';

export type RecHistoryAction = 'suppress' | 'boost' | 'emit_normal';

export interface RecHistoryResult {
  action: RecHistoryAction;
  reason?: string;
  historicalAcceptRate?: number;
  similarCount: number;
  acceptCount: number;
  disagreeCount: number;
  similarPast: Array<{
    short_id: string | null;
    question: string;
    status: string;
    reason_category: string | null;
    similarity: number;
  }>;
}

const SIMILARITY_THRESHOLD = 0.65;
const MIN_SIMILAR_RECS = 3;
const SUPPRESS_DISAGREE_RATE = 0.6;
const BOOST_ACCEPT_RATE = 0.8;

export async function checkRecHistory(
  recText: string,
  company?: string
): Promise<RecHistoryResult> {
  const similar = await findSimilarDecisions(recText, {
    threshold: SIMILARITY_THRESHOLD,
    limit: 20,
    company,
    sources: ['ai-recommendation'],
    statuses: ['accepted', 'rejected'],
  });

  const similarPast = similar.map((s) => ({
    short_id: s.short_id,
    question: s.question,
    status: s.status,
    reason_category: s.reason_category,
    similarity: s.similarity,
  }));

  const similarCount = similar.length;

  if (similarCount < MIN_SIMILAR_RECS) {
    return { action: 'emit_normal', similarCount, acceptCount: 0, disagreeCount: 0, similarPast };
  }

  const accepts = similar.filter((s) => s.status === 'accepted').length;
  const disagrees = similar.filter(
    (s) => s.status === 'rejected' && s.reason_category === 'disagree'
  ).length;
  const graded = accepts + disagrees;

  if (graded < 3) {
    return { action: 'emit_normal', similarCount, acceptCount: accepts, disagreeCount: disagrees, similarPast };
  }

  const disagreeRate = disagrees / graded;
  const acceptRate = accepts / graded;

  if (disagreeRate > SUPPRESS_DISAGREE_RATE) {
    return {
      action: 'suppress',
      reason: `Suppressed: ${disagrees}/${graded} similar past recs disagreed (${Math.round(disagreeRate * 100)}% disagree rate)`,
      similarCount,
      acceptCount: accepts,
      disagreeCount: disagrees,
      similarPast,
    };
  }

  if (acceptRate > BOOST_ACCEPT_RATE) {
    return {
      action: 'boost',
      reason: `Boosted: ${accepts}/${graded} similar past recs accepted`,
      historicalAcceptRate: Math.round(acceptRate * 100),
      similarCount,
      acceptCount: accepts,
      disagreeCount: disagrees,
      similarPast,
    };
  }

  return {
    action: 'emit_normal',
    similarCount,
    acceptCount: accepts,
    disagreeCount: disagrees,
    similarPast,
  };
}
