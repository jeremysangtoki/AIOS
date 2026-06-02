import { supabase } from './client.ts';
import type { SupabaseClient } from '@supabase/supabase-js';

export function getSupabase(): SupabaseClient {
  return supabase;
}
