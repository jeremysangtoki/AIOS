import { getSupabase } from '../utils/providers.ts';

const CHARSET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const MAX_ATTEMPTS = 8;

function randomBase62(length: number): string {
  let result = '';
  for (let i = 0; i < length; i++) {
    result += CHARSET[Math.floor(Math.random() * CHARSET.length)];
  }
  return result;
}

export async function generateUniqueShortId(): Promise<string> {
  const sb = getSupabase();
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const candidate = `rec_${randomBase62(6)}`;
    const { data } = await sb
      .from('decisions')
      .select('short_id')
      .eq('short_id', candidate)
      .limit(1);
    if (!data || (data as any[]).length === 0) return candidate;
  }
  throw new Error('Failed to generate unique short_id after 8 attempts');
}
