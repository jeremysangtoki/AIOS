import { getSupabase as realGetSupabase } from './supabase.ts';
import { embed as realEmbed, embedBatch as realEmbedBatch } from './embeddings.ts';
import { complete as realComplete } from './anthropic.ts';

type GetSupabaseFn = typeof realGetSupabase;
type EmbedFn = typeof realEmbed;
type EmbedBatchFn = typeof realEmbedBatch;
type CompleteFn = typeof realComplete;

let _getSupabase: GetSupabaseFn = realGetSupabase;
let _embed: EmbedFn = realEmbed;
let _embedBatch: EmbedBatchFn = realEmbedBatch;
let _complete: CompleteFn = realComplete;

export function getSupabase() { return _getSupabase(); }
export function embed(text: string, type?: 'document' | 'query') { return _embed(text, type as any); }
export function embedBatch(texts: string[], type?: 'document' | 'query') { return _embedBatch(texts, type as any); }
export function complete(model: any, messages: any, opts?: any) { return _complete(model, messages, opts); }

export interface ProviderMocks {
  getSupabase?: GetSupabaseFn;
  embed?: EmbedFn;
  embedBatch?: EmbedBatchFn;
  complete?: CompleteFn;
}

export function installMocks(mocks: ProviderMocks): void {
  if (mocks.getSupabase) _getSupabase = mocks.getSupabase;
  if (mocks.embed) _embed = mocks.embed;
  if (mocks.embedBatch) _embedBatch = mocks.embedBatch;
  if (mocks.complete) _complete = mocks.complete;
}

export function resetProviders(): void {
  _getSupabase = realGetSupabase;
  _embed = realEmbed;
  _embedBatch = realEmbedBatch;
  _complete = realComplete;
}
