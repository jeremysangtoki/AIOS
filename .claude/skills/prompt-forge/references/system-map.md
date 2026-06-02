# System Map — Your AI OS

This file maps every active component in your AI OS. It is used by `/prompt-forge` to generate accurate, ready-to-run prompts. Keep it current: whenever you add a script, workflow, table, or integration, add it here in plain business language.

The richer this map, the sharper your generated prompts. Early on it is mostly the shipped components below. As you build with `/connect-data` and `/create-plan`, fill in the rest.

---

## Scripts

**scripts/utils/** (shipped)
- `client.ts` — Supabase client + loads `.env.local`; exports `supabase` and `getEnv()`
- `embeddings.ts` — Generate Voyage AI embeddings for semantic search
- `anthropic.ts` — Anthropic SDK wrapper (`complete()`)
- `providers.ts` — Dependency-injection layer the decision engine uses
- `telegram.ts` — Send alerts and files to your phone (`sendToPhone`, `telegramAlert`)

**scripts/telegram/** (shipped)
- `server.ts` — Telegram bot HTTP server (deploys to Render)
- `chat-handler.ts` — Plain-English agent with read-only data tools

**scripts/decisions/** (shipped — the Decision Engine)
- `log-decision.ts` — Log a decision to Supabase
- `record-response.ts` — Accept/reject an AI recommendation
- `find-similar.ts` — Semantic similarity search over past decisions
- `index.ts` — Barrel export for all decision-engine functions

[Add your own scripts here as you build them — e.g. sync scripts, brief generators, outreach tools]

---

## GitHub Actions Workflows

- `.github/workflows/keep-alive.yml` — Pings the Render Telegram bot every 10 min to prevent cold starts

[Add your scheduled workflows here as you create them — e.g. nightly data syncs, the daily brief]

---

## Supabase Tables

- `decisions` — Decision journal with vector embeddings. Query with `semantic_search()` for similarity, or direct SQL.

[Add your service-specific tables here after `/connect-data` builds them — e.g. CRM records, transactions, messages]

---

## Integrations (MCP and APIs)

- `supabase` (MCP) — execute SQL, apply migrations, read logs

[Add your connected services here after `/setup` and `/connect-data` — e.g. Gmail, calendar, CRM, payments]

---

## Output Locations

- `outputs/briefs/` — Daily and weekly briefs
- `outputs/analyses/` — Strategic analyses
- `outputs/templates/` — Reusable content templates
- `data/decisions/` — Decision journal markdown backups (canonical store is Supabase)
- `plans/` — Implementation plans
