import { getSupabase } from '../utils/providers.ts';

export interface ExpireResult {
  expired: number;
}

const DEFAULT_EXPIRE_HOURS = 72;

export async function expirePending(): Promise<ExpireResult> {
  const expireHours = parseInt(
    process.env.REC_EXPIRE_HOURS ?? String(DEFAULT_EXPIRE_HOURS),
    10
  );
  const cutoff = new Date(Date.now() - expireHours * 60 * 60 * 1000).toISOString();

  const sb = getSupabase();
  const { data, error } = await sb
    .from('decisions')
    .update({ status: 'expired', updated_at: new Date().toISOString() })
    .eq('source', 'ai-recommendation')
    .eq('status', 'pending')
    .lt('created_at', cutoff)
    .select('id');

  if (error) throw new Error(`expirePending error: ${error.message}`);
  return { expired: ((data as any[]) ?? []).length };
}
