import { getSupabase } from '../utils/providers.ts';

const SUCCESS_KEYWORDS = ['success', 'right call', 'worked', 'positive', 'yes'];

function computeSuccessRate(
  decisions: Array<{ actual_outcome: string | null }>
): number | null {
  const rated = decisions.filter((d) => d.actual_outcome !== null);
  if (!rated.length) return null;
  const successes = rated.filter((d) =>
    SUCCESS_KEYWORDS.some((kw) => d.actual_outcome!.toLowerCase().includes(kw))
  ).length;
  return Math.round((successes / rated.length) * 100) / 100;
}

export async function refreshPatterns(
  options: { dryRun?: boolean } = {}
): Promise<{ upserted: number }> {
  const { dryRun = false } = options;
  const sb = getSupabase();

  const { data, error } = await sb
    .from('decisions')
    .select('id, company, tags, actual_outcome, status')
    .in('status', ['logged', 'accepted'])
    .not('tags', 'eq', '[]');

  if (error) throw new Error(`refresh-patterns fetch error: ${error.message}`);

  const rows = ((data as any[]) ?? []).filter((r: any) => {
    const tags = r.tags as string[];
    return !tags.includes('demo') && tags.length > 0;
  });

  const groups = new Map<string, typeof rows>();
  for (const row of rows) {
    const tags = row.tags as string[];
    const key = `${row.company ?? 'unknown'}::${tags[0]}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(row);
  }

  let upserted = 0;
  for (const [key, decisions] of groups) {
    if (decisions.length < 3) continue;
    const [company, tag] = key.split('::');
    const patternName = `${company} / ${tag}`;
    const success_rate = computeSuccessRate(decisions);

    if (dryRun) {
      console.log(
        `[dry-run] Would upsert: "${patternName}" (${decisions.length} decisions, success_rate: ${success_rate})`
      );
      upserted++;
      continue;
    }

    const { error: upsertErr } = await (sb as any)
      .from('decision_patterns')
      .upsert(
        {
          pattern_name: patternName,
          description: `Decisions tagged "${tag}" for ${company}`,
          similar_decisions: decisions.map((d: any) => d.id),
          success_rate,
          total_decisions: decisions.length,
          last_used_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'pattern_name' }
      );

    if (upsertErr) {
      console.error(`refresh-patterns: upsert error for "${patternName}":`, upsertErr.message);
      continue;
    }
    upserted++;
  }

  return { upserted };
}

const isMain =
  process.argv[1] &&
  (process.argv[1].endsWith('/refresh-patterns.ts') ||
    process.argv[1].endsWith('/refresh-patterns.js'));

if (isMain) {
  const dryRun = process.argv.includes('--dry-run');
  refreshPatterns({ dryRun })
    .then(({ upserted }) => {
      console.log(`refresh-patterns: ${dryRun ? '[dry-run] ' : ''}${upserted} patterns upserted`);
      process.exit(0);
    })
    .catch((err) => {
      console.error('refresh-patterns failed:', err);
      process.exit(1);
    });
}
