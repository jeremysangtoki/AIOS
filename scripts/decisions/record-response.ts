import { getSupabase } from '../utils/providers.ts';
import type { RejectionCategory } from './types.ts';

export interface RecordResponseInput {
  rec_ids: string[];
  action: 'accept' | 'reject';
  category?: RejectionCategory;
  note?: string;
  surface_in_days?: number;
}

export interface RecordResponseResult {
  updated: number;
  not_found: string[];
  details: Array<{
    short_id: string;
    id: string;
    status: string;
    reason_category: string | null;
  }>;
}

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export async function recordRecommendationResponse(
  input: RecordResponseInput
): Promise<RecordResponseResult> {
  if (input.action === 'reject' && !input.category) {
    throw new Error('reject requires a category');
  }

  if (!input.rec_ids.length) {
    return { updated: 0, not_found: [], details: [] };
  }

  const sb = getSupabase();

  const { data: rows, error: fetchErr } = await sb
    .from('decisions')
    .select('id, short_id, status, source')
    .in('short_id', input.rec_ids)
    .eq('source', 'ai-recommendation')
    .eq('status', 'pending');

  if (fetchErr) throw new Error(`recordRecommendationResponse fetch error: ${fetchErr.message}`);

  const found = (rows as any[]) ?? [];
  const foundShortIds = new Set(found.map((r: any) => r.short_id));
  const not_found = input.rec_ids.filter((id) => !foundShortIds.has(id));

  if (!found.length) {
    return { updated: 0, not_found, details: [] };
  }

  const ids = found.map((r: any) => r.id);

  let updatePayload: Record<string, unknown>;
  if (input.action === 'accept') {
    updatePayload = {
      status: 'accepted',
      outcome_assessed_at: new Date(Date.now() + THIRTY_DAYS_MS).toISOString(),
      updated_at: new Date().toISOString(),
    };
  } else {
    const surfaceDays = input.surface_in_days ?? 7;
    updatePayload = {
      status: 'rejected',
      reason_category: input.category!,
      rejection_note: input.note ?? null,
      re_surface_at:
        input.category === 'later'
          ? new Date(Date.now() + surfaceDays * 24 * 60 * 60 * 1000).toISOString()
          : null,
      updated_at: new Date().toISOString(),
    };
  }

  const { data: updated, error: updateErr } = await sb
    .from('decisions')
    .update(updatePayload)
    .in('id', ids)
    .select('id, short_id, status, reason_category');

  if (updateErr) throw new Error(`recordRecommendationResponse update error: ${updateErr.message}`);

  return {
    updated: ((updated as any[]) ?? []).length,
    not_found,
    details: ((updated as any[]) ?? []).map((r: any) => ({
      short_id: r.short_id ?? '',
      id: r.id,
      status: r.status,
      reason_category: r.reason_category ?? null,
    })),
  };
}
