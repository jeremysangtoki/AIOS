import { getEnv } from './client.ts';

const VOYAGE_MODEL = 'voyage-3';
const VOYAGE_API_URL = 'https://api.voyageai.com/v1/embeddings';

export async function embed(
  text: string,
  type: 'document' | 'query' = 'document'
): Promise<number[]> {
  const results = await embedBatch([text], type);
  return results[0];
}

export async function embedBatch(
  texts: string[],
  type: 'document' | 'query' = 'document'
): Promise<number[][]> {
  const apiKey = getEnv('VOYAGE_API_KEY');
  const res = await fetch(VOYAGE_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ model: VOYAGE_MODEL, input: texts, input_type: type }),
  });
  if (!res.ok) throw new Error(`Voyage API error: ${res.status} ${await res.text()}`);
  const json = (await res.json()) as { data: { embedding: number[] }[] };
  return json.data.map((d) => d.embedding);
}

export function prepareDecisionText(input: {
  question: string;
  context?: string;
  chosen?: string;
  rationale?: string;
}): string {
  const parts: string[] = [input.question];
  if (input.context) parts.push(`Context: ${input.context}`);
  if (input.chosen) parts.push(`Decision: ${input.chosen}`);
  if (input.rationale) parts.push(`Rationale: ${input.rationale}`);
  return parts.join('\n');
}

export function vectorToSql(vec: number[]): string {
  return `[${vec.join(',')}]`;
}
