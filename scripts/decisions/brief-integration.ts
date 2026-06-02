import { appendFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import { getSupabase } from '../utils/providers.ts';
import { expirePending } from './expire-pending.ts';
import { checkRecHistory } from './check-rec-history.ts';
import { logDecision } from './log-decision.ts';

export interface PendingRec {
  id: string;
  short_id: string;
  question: string;
  created_at: string;
}

export interface ReviewRow {
  id: string;
  short_id: string | null;
  question: string;
  chosen: string | null;
  outcome_assessed_at: string;
}

export interface RevisitRow {
  id: string;
  short_id: string;
  question: string;
  re_surface_at: string;
}

export interface PreBriefState {
  expired_now: number;
  pending_count: number;
  gate_active: boolean;
  pending_recs: PendingRec[];
  reviews_due: ReviewRow[];
  revisits_due: RevisitRow[];
}

export async function runPreBrief(): Promise<PreBriefState> {
  const { expired } = await expirePending();
  const sb = getSupabase();
  const now = new Date().toISOString();

  const [pendingResult, reviewsResult, revisitsResult] = await Promise.all([
    sb
      .from('decisions')
      .select('id, short_id, question, created_at')
      .eq('source', 'ai-recommendation')
      .eq('status', 'pending')
      .order('created_at', { ascending: true }),

    sb
      .from('decisions')
      .select('id, short_id, question, chosen, outcome_assessed_at')
      .lte('outcome_assessed_at', now)
      .is('actual_outcome', null)
      .in('status', ['logged', 'accepted'])
      .limit(5),

    sb
      .from('decisions')
      .select('id, short_id, question, re_surface_at')
      .eq('source', 'ai-recommendation')
      .eq('status', 'rejected')
      .eq('reason_category', 'later')
      .lte('re_surface_at', now)
      .not('re_surface_at', 'is', null)
      .limit(5),
  ]);

  if (pendingResult.error) throw pendingResult.error;
  if (reviewsResult.error) throw reviewsResult.error;
  if (revisitsResult.error) throw revisitsResult.error;

  const pending_recs = ((pendingResult.data as any[]) ?? []).map((r: any) => ({
    id: r.id,
    short_id: r.short_id ?? '',
    question: r.question,
    created_at: r.created_at,
  }));

  const reviews_due = ((reviewsResult.data as any[]) ?? []).map((r: any) => ({
    id: r.id,
    short_id: r.short_id ?? null,
    question: r.question,
    chosen: r.chosen ?? null,
    outcome_assessed_at: r.outcome_assessed_at,
  }));

  const revisits_due = ((revisitsResult.data as any[]) ?? []).map((r: any) => ({
    id: r.id,
    short_id: r.short_id ?? '',
    question: r.question,
    re_surface_at: r.re_surface_at,
  }));

  return {
    expired_now: expired,
    pending_count: pending_recs.length,
    gate_active: pending_recs.length >= 3,
    pending_recs,
    reviews_due,
    revisits_due,
  };
}

export function buildSection7PromptFragment(state: PreBriefState): string {
  if (state.gate_active) return '';
  return `

---

## Section 7 Instructions

After completing Sections 1-6, add a Section 7 titled "## 7. Today's Recommendations".

Generate 0-3 specific, actionable recommendations for the business based on the data above.

Rules:
- Each rec must start with the literal prefix \`[REC]\` on its own line
- Format: \`[REC] **<recommendation text>** <rationale>\`
- Recommendation text in bold, rationale in plain text after
- Maximum 3 recs; if nothing is genuinely warranted emit exactly: \`[REC] (none)\`
- Be specific — reference actual data points from the brief
- Focus on highest leverage toward the business's key goals and current priorities from the context files`;
}

export interface PostProcessResult {
  brief: string;
  emitted: Array<{ short_id: string; text: string; boosted: boolean }>;
  suppressed: Array<{ text: string; reason: string }>;
}

export async function postProcessBrief(
  brief: string,
  module = 'daily-brief'
): Promise<PostProcessResult> {
  const lines = brief.split('\n');
  const processed: string[] = [];
  const emitted: Array<{ short_id: string; text: string; boosted: boolean }> = [];
  const suppressed: Array<{ text: string; reason: string }> = [];

  for (const line of lines) {
    if (!line.trimStart().startsWith('[REC]')) {
      processed.push(line);
      continue;
    }

    const recBody = line.replace(/^\[REC\]\s*/, '').trim();
    if (recBody === '(none)') continue;

    const boldMatch = recBody.match(/^\*\*(.+?)\*\*\s*(.*)/s);
    const recText = boldMatch ? boldMatch[1].trim() : recBody;
    const rationale = boldMatch ? boldMatch[2].trim() : '';

    const historyResult = await checkRecHistory(recText);

    if (historyResult.action === 'suppress') {
      suppressed.push({ text: recText, reason: historyResult.reason ?? 'suppressed' });
      const debugDir = join(process.cwd(), 'outputs', 'briefs');
      mkdirSync(debugDir, { recursive: true });
      try {
        appendFileSync(
          join(debugDir, 'debug-log.jsonl'),
          JSON.stringify({
            ts: new Date().toISOString(),
            suppressed: recText,
            reason: historyResult.reason,
          }) + '\n'
        );
      } catch {
        // non-fatal
      }
      continue;
    }

    const issue_signature = recText
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, '')
      .trim()
      .slice(0, 80);

    const logResult = await logDecision({
      question: recText,
      rationale,
      source: 'ai-recommendation',
      status: 'pending',
      module,
      issue_signature,
    });

    const shortId = logResult.short_id ?? 'rec_unknown';
    let replacedLine: string;

    if (historyResult.action === 'boost') {
      const rate = historyResult.historicalAcceptRate ?? 0;
      const k = historyResult.similarCount;
      replacedLine = `[${shortId}, boosted: ${rate}% on ${k} similar past] **${recText}** ${rationale}`.trim();
    } else {
      replacedLine = `[${shortId}] **${recText}** ${rationale}`.trim();
    }

    processed.push(replacedLine);
    emitted.push({ short_id: shortId, text: recText, boosted: historyResult.action === 'boost' });
  }

  return { brief: processed.join('\n'), emitted, suppressed };
}

export function renderSection7Gated(state: PreBriefState): string {
  if (!state.gate_active) return '';
  const recList = state.pending_recs
    .map((r) => {
      const ageHours = Math.round(
        (Date.now() - new Date(r.created_at).getTime()) / (1000 * 60 * 60)
      );
      return `- \`${r.short_id}\` — ${r.question.slice(0, 80)} *(${ageHours}h ago)*`;
    })
    .join('\n');

  return `\n## 7. Today's Recommendations\n\n⚠️ **3+ pending recs — clear these before new ones are generated.**\n\nPending:\n${recList}\n\nUse \`/decide accept rec_xxxxxx\` or \`/decide reject rec_xxxxxx <category>\` to respond.`;
}

export function renderReviewsDueBlock(state: PreBriefState): string {
  if (!state.reviews_due.length) return '';
  const rows = state.reviews_due
    .map(
      (r) =>
        `- **${r.question.slice(0, 80)}** — decision: *${r.chosen ?? 'unknown'}* | due: ${r.outcome_assessed_at.slice(0, 10)}`
    )
    .join('\n');
  return `\n### Decisions due for review\n\n${rows}\n\nLog outcomes: \`/decide review\``;
}

export function renderRevisitBlock(state: PreBriefState): string {
  if (!state.revisits_due.length) return '';
  const rows = state.revisits_due
    .map((r) => `- \`${r.short_id}\` — ${r.question.slice(0, 80)}`)
    .join('\n');
  return `\n### Revisit (deferred)\n\n${rows}\n\nThese were deferred and are due. Use \`/decide accept ${state.revisits_due[0]?.short_id}\` or re-reject.`;
}

export async function markRevisitsSurfaced(state: PreBriefState): Promise<void> {
  if (!state.revisits_due.length) return;
  const sb = getSupabase();
  const ids = state.revisits_due.map((r) => r.id);
  await sb
    .from('decisions')
    .update({ re_surface_at: null, updated_at: new Date().toISOString() })
    .in('id', ids);
}

export async function renderSection8(briefDate: Date): Promise<string> {
  if (briefDate.getDay() !== 1) return '';

  const sb = getSupabase();
  const sevenDaysAgo = new Date(briefDate.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const now = briefDate.toISOString();

  const [activityRes, acceptRejectRes, gapRes, deferredRes, patternsRes, reviewsDueRes, allAiRes] =
    await Promise.all([
      sb.from('decisions').select('id, source, status').gte('created_at', sevenDaysAgo).lte('created_at', now),
      sb
        .from('decisions')
        .select('id, status, reason_category, module')
        .eq('source', 'ai-recommendation')
        .in('status', ['accepted', 'rejected'])
        .gte('updated_at', sevenDaysAgo),
      sb
        .from('decisions')
        .select('reason_category, module')
        .eq('source', 'ai-recommendation')
        .eq('status', 'rejected')
        .in('reason_category', ['redundant', 'wrong-context'])
        .gte('updated_at', sevenDaysAgo),
      sb
        .from('decisions')
        .select('id, short_id, question, re_surface_at')
        .eq('source', 'ai-recommendation')
        .eq('status', 'rejected')
        .eq('reason_category', 'later')
        .not('re_surface_at', 'is', null),
      sb
        .from('decision_patterns')
        .select('pattern_name, total_decisions, success_rate')
        .order('total_decisions', { ascending: false })
        .limit(5),
      sb
        .from('decisions')
        .select('id, question, outcome_assessed_at')
        .lte(
          'outcome_assessed_at',
          new Date(briefDate.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString()
        )
        .is('actual_outcome', null)
        .in('status', ['logged', 'accepted']),
      sb
        .from('decisions')
        .select('id, status, reason_category')
        .eq('source', 'ai-recommendation')
        .in('status', ['accepted', 'rejected']),
    ]);

  const activity = (activityRes.data as any[]) ?? [];
  const aiRecs = (acceptRejectRes.data as any[]) ?? [];
  const gaps = (gapRes.data as any[]) ?? [];
  const deferred = (deferredRes.data as any[]) ?? [];
  const reviewsDue = (reviewsDueRes.data as any[]) ?? [];
  const allAi = (allAiRes.data as any[]) ?? [];

  const totalLogged = activity.filter((r) => r.status === 'logged').length;
  const totalAiEmitted = activity.filter((r) => r.source === 'ai-recommendation').length;
  const accepted = aiRecs.filter((r) => r.status === 'accepted').length;
  const disagrees = aiRecs.filter(
    (r) => r.status === 'rejected' && r.reason_category === 'disagree'
  ).length;
  const graded = accepted + disagrees;
  const trueAcceptRate = graded > 0 ? Math.round((accepted / graded) * 100) : null;

  const redundantCount = gaps.filter((r) => r.reason_category === 'redundant').length;
  const wrongContextCount = gaps.filter((r) => r.reason_category === 'wrong-context').length;

  const totalAccepted = allAi.filter((r) => r.status === 'accepted').length;
  const totalDisagrees = allAi.filter(
    (r) => r.status === 'rejected' && r.reason_category === 'disagree'
  ).length;
  const totalGraded = totalAccepted + totalDisagrees;
  const overallRate = totalGraded > 0 ? Math.round((totalAccepted / totalGraded) * 100) : null;

  let autonomyStatus = 'Phase 1: Inform';
  if (overallRate !== null && totalGraded >= 50) {
    if (overallRate >= 90 && totalGraded >= 100) autonomyStatus = 'Phase 4: Autonomous';
    else if (overallRate >= 80) autonomyStatus = 'Phase 2: Recommend (eligible for Phase 3)';
    else autonomyStatus = 'Phase 2: Recommend';
  }

  const lines = [
    '',
    '## 8. Weekly Decision Summary',
    '',
    `**Activity (last 7 days):** ${totalLogged} decisions logged | ${totalAiEmitted} AI recs emitted`,
    '',
    `**True acceptance rate:** ${
      trueAcceptRate !== null
        ? `${trueAcceptRate}% (${accepted} accepted / ${disagrees} disagreed, n=${graded})`
        : 'Not enough graded data yet'
    }`,
    '',
    `**Context gaps (redundant rejections):** ${redundantCount} — ${redundantCount > 2 ? 'Consider updating context files' : 'Low'}`,
    `**Data gaps (wrong-context rejections):** ${wrongContextCount} — ${wrongContextCount > 2 ? 'Consider adding data sources' : 'Low'}`,
    '',
    `**Deferred queue:** ${deferred.length} recs pending resurface`,
    ...(deferred.length > 0
      ? deferred.slice(0, 3).map((r: any) => `  - \`${r.short_id}\` due ${r.re_surface_at?.slice(0, 10)}`)
      : []),
    '',
    `**Autonomy Ladder:** ${autonomyStatus} (overall ${overallRate !== null ? `${overallRate}%` : 'n/a'} on ${totalGraded} graded recs)`,
    '',
    `**30-day reviews due this week:** ${reviewsDue.length}`,
    ...(reviewsDue.length > 0
      ? reviewsDue
          .slice(0, 3)
          .map((r: any) => `  - ${r.question.slice(0, 80)} (due ${r.outcome_assessed_at?.slice(0, 10)})`)
      : []),
  ];

  return lines.join('\n');
}

export async function buildEveningRecap(): Promise<string> {
  const sb = getSupabase();
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const { data, error } = await sb
    .from('decisions')
    .select('id, short_id, question, created_at')
    .eq('source', 'ai-recommendation')
    .eq('status', 'pending')
    .gte('created_at', todayStart.toISOString())
    .order('created_at', { ascending: true });

  if (error) throw new Error(`buildEveningRecap error: ${error.message}`);

  const pending = (data as any[]) ?? [];

  if (!pending.length) {
    return '## Evening Recap\n\nNo open recs from this morning. Clean slate.';
  }

  const lines = [
    '## Evening Recap',
    '',
    `${pending.length} rec${pending.length > 1 ? 's' : ''} from this morning still pending:`,
    '',
    ...pending.map((r: any) => `- \`${r.short_id}\` — **${r.question.slice(0, 80)}**`),
    '',
    'Respond with:',
    '- `/decide accept rec_xxxxxx` to accept',
    '- `/decide reject rec_xxxxxx <disagree|no-time|redundant|wrong-context|later>` to reject',
  ];

  return lines.join('\n');
}
