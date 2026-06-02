import Anthropic from '@anthropic-ai/sdk';
import { getEnv } from './client.ts';

let _client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!_client) _client = new Anthropic({ apiKey: getEnv('ANTHROPIC_API_KEY') });
  return _client;
}

export type CompleteMessage = { role: 'user' | 'assistant'; content: string };

export async function complete(
  model: string,
  messages: CompleteMessage[],
  opts: { system?: string; max_tokens?: number } = {}
): Promise<string> {
  const client = getClient();
  const response = await client.messages.create({
    model,
    max_tokens: opts.max_tokens ?? 1000,
    ...(opts.system ? { system: opts.system } : {}),
    messages: messages as Anthropic.MessageParam[],
  });
  const block = response.content[0];
  return block.type === 'text' ? block.text : '';
}
