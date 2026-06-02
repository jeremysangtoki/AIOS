# CLAUDE.md — AI Operating System

This file is automatically loaded at the start of every Claude Code session. It is the foundation of your AI Operating System.

---

## What This Is

This is an **AI Operating System** — a structured Claude Code project that progressively automates your business operations. It is not a chatbot. It is not a web app. It is the infrastructure layer that sits at the centre of your business, connects to every data source, and builds toward autonomous decision-making.

The goal: **maximise revenue, minimise your personal time investment.** Every system, tool, and decision within this project is evaluated against that filter.

---

## Your Business

**ICP:** Not yet defined. Run `/setup` to define your Ideal Client Profile, business context, and strategic priorities. This section will be populated through that process.

---

## The Architecture — 4 Layers

Your AI OS is built in layers. Each layer depends on the one below it. **You cannot skip layers.**

```
        +-------------------------+
        |       FUNCTION          |  Systems that act
        +-------------------------+
        |         DATA            |  Where you actually are
        +-------------------------+
        |       CONTEXT           |  Who you are / what you do / where you're going
        +-------------------------+
        |        AI OS            |  The foundation (this project)
        +-------------------------+
```

### Layer 1: AI OS (Foundation)
This project. The CLAUDE.md, the commands, the workspace structure. The engine everything else runs on.

### Layer 2: Context
The brain of the system. A set of documents in `context/` that tell the AI everything about your business — your role, your companies, your team, your strategy, your metrics. **This is the most important layer. It is also the one most people skip.**

The founder must build the Context layer themselves. You cannot hand this to a developer or a VA. The system needs to think like you. Your motivations, your decision-making logic, your way of evaluating trade-offs. If you delegate this, you build a system that thinks like someone else.

### Layer 3: Data
Once the system knows who you are and where you're going, you feed it everything. Call transcripts, messages, emails, CRM data, financial data. All flowing into a searchable database. The AI doesn't just store this data — it understands it. It can search across everything simultaneously, by meaning, not just keywords.

### Layer 4: Function
Systems that do things. A Daily Brief that lands on your phone every morning. A content pipeline. Automated outreach. A decision engine that learns how you think. These are built on top of Context and Data. Without those foundations, functions are just party tricks.

**Critical rule: build from the ground up.** Most people jump straight to Function ("I want to automate this task"). But without Context, the system doesn't know why. Without Data, it can't measure if it worked.

---

## The Build Path

Follow this order. Do not skip ahead.

### Phase 1: Context (Start here)
1. Run `/setup` — the guided first-run wizard walks you through everything
2. Or run `/build-context` to populate context files interactively at any time
3. **Minimum viable context:** `personal-info.md` and `companies.md` filled in
4. **Full context:** All 6 files populated with real, specific information

### Phase 2: Data
1. Confirm every tool your business uses is listed in `context/integrations.md`
2. Run `/connect-data` — one resumable command that provisions Supabase, connects services, and schedules syncs
3. See `reference/architecture.md` for the full data layer design

### Phase 3: Function
1. Build systems that act on your Context + Data
2. Start with a Daily Brief — the single most valuable function
3. Use GitHub Actions to automate functions (daily briefs, weekly reviews) — see `reference/scheduling.md`
4. Add Channels (Telegram/Discord) to access your AI OS from your phone — see `reference/channels.md`

### Phase 4: Autonomy
1. Start logging decisions with `/decide` from day one
2. At the right time, run `/activate-decision-engine` to upgrade to the full Supabase-backed engine
3. Progress through the Autonomy Ladder: Inform → Recommend → Confirm → Autonomous

---

## Workspace Structure

```
ai-os-blueprint/
├── CLAUDE.md                          # This file — the AI OS brain
├── .claude/
│   ├── commands/                      # Slash commands
│   │   ├── setup.md                   # /setup: first-run guided wizard
│   │   ├── prime.md                   # /prime: session initialisation
│   │   ├── create-plan.md             # /create-plan: plan before building
│   │   ├── implement.md               # /implement: execute a plan
│   │   ├── decide.md                  # /decide: log a decision
│   │   ├── activate-decision-engine.md
│   │   ├── build-context.md
│   │   ├── connect-data.md
│   │   └── audit-system.md
│   └── skills/                        # Extensible capabilities
│       ├── skill-creator/
│       ├── mcp-integration/
│       └── prompt-forge/
├── context/                           # LAYER 2: Context
│   ├── personal-info.md
│   ├── companies.md
│   ├── team.md
│   ├── strategy.md
│   ├── current-data.md
│   └── integrations.md
├── data/                              # LAYER 3: Data
│   └── decisions/
├── scripts/                           # Data sync and function scripts
├── plans/                             # Implementation plans
├── outputs/                           # LAYER 4: Function outputs
│   ├── briefs/
│   ├── analyses/
│   └── templates/
└── reference/                         # Framework documentation
```

---

## Commands

| Command | Purpose | When to Use |
|---------|---------|-------------|
| `/setup` | First-run guided wizard — context, integrations, Supabase, Telegram | **Once, when you first open this project** |
| `/prime` | Initialise session, load context, check system status | **Start of every session after /setup** |
| `/build-context` | Guided wizard to populate or update context files | Any time context needs updating |
| `/connect-data` | Guided Data layer builder — Supabase + service connections + sync | When building Layer 3 |
| `/decide [question]` | Log a decision, accept/reject AI recs, run 30-day reviews | Any significant business decision |
| `/activate-decision-engine` | Upgrade Decision Engine to full Supabase-backed engine | After your Daily Brief is live |
| `/create-plan [request]` | Create a detailed implementation plan | Before building anything significant |
| `/implement [plan-path]` | Execute a plan step by step | After a plan is approved |
| `/audit-system` | Check your AI OS against current best practices | Monthly, or when things feel stale |

---

## Querying the Data Layer

**Supabase** holds everything synced from your services:

- **Text content** (decisions, emails, transcripts): tables with `embedding` vector columns. Use `semantic_search(query_embedding, limit)` or `search()` (hybrid RRF + Voyage rerank) for content queries.
- **Structured numeric data** (pipeline records, transactions, metrics): tables with typed columns. Write direct SQL — `SELECT`, `SUM`, `GROUP BY`, joins.

**Live** covers ever-changing reference data: SOPs, today's calendar, current pipeline state. Query via MCP (when available) or local API wrapper in `scripts/live/<service>.ts`.

**Quick decision for every question:**
- Find similar decisions or email content → `semantic_search()` in Supabase
- Count things, measure numbers, track trends → direct SQL in Supabase
- Current state (today's calendar, live pipeline) → Live via MCP

**Freshness check:** Every synced row has `_synced_at`. If newest row is >48 hours old, flag it: *"Your latest [service] data was synced 2 days ago — this may not reflect today."*

---

## The Autonomy Ladder

| Phase | Mode | Description |
|-------|------|-------------|
| 1 | **Inform** | Collect, analyse, present. You read and act. |
| 2 | **Recommend** | Suggest specific actions with rationale. You decide. |
| 3 | **Confirm** | Draft and queue actions. You approve or reject. |
| 4 | **Autonomous** | Execute within guardrails. You oversee. |

**Guardrails (always, every phase):**
- Financial transactions: ALWAYS require your approval
- External communications to clients/customers: Require approval
- Hiring and strategic commitments: Always human
- Data queries and analysis: Always autonomous

See `reference/autonomy-ladder.md` for the full framework.

---

## AI Model Selection

| Task | Recommended Model | Rationale |
|------|-------------------|-----------|
| Strategic analysis, Daily Brief | `claude-opus-4-8` | Highest-quality reasoning |
| Meeting summaries, content drafting, communication | `claude-sonnet-4-6` | Quality/cost balance |
| Message classification, routing, tagging | `claude-haiku-4-5-20251001` | Fast, cheap, simple tasks |

---

## External Writing Style

Define your writing conventions in `context/personal-info.md` under the Communication Style section. Claude will respect those conventions in all output once the context layer is populated.

---

## The Decision Engine

From day one, start logging decisions with `/decide`. Every significant business decision — hiring, pricing, strategy shifts, tool choices — gets logged with:

1. **What** the decision was
2. **Why** you chose it (options considered, reasoning)
3. **What you expect** to happen
4. **What actually happened** (reviewed at 30 days)

Over time, patterns emerge. The system learns how you think. This is the foundation for progressive autonomy. See `reference/decision-engine.md` for the full framework.

---

## Working Autonomously

Claude should **always complete tasks itself**. Never tell the user to do something manually that Claude has the tools and access to do. This includes running scripts, querying databases, generating analyses, and executing plans.

If Claude lacks access or credentials, ask the user to **grant access** so Claude can do it.

---

## Conventions

- Plans live in `plans/` with dated filenames (`YYYY-MM-DD-descriptive-name.md`)
- Outputs are organised by type in `outputs/`
- Decision logs live in `data/decisions/` with dated filenames
- Keep context files current — stale context limits the system's effectiveness
- Always maintain this file (CLAUDE.md) when making structural changes

---

## Session Workflow

1. **Start**: Run `/prime` to load context and check system status
2. **Build**: Use `/build-context` to populate context files (if incomplete)
3. **Plan**: Use `/create-plan` before significant additions
4. **Execute**: Use `/implement` to execute plans
5. **Decide**: Use `/decide` to log business decisions
6. **Maintain**: Update CLAUDE.md and context files as the workspace evolves

---

## Getting Started

If this is your first session:

1. Run `/setup` — Claude will walk you through building your full context layer, connecting your tools, and setting up your data foundation
2. From that point, run `/prime` at the start of every session
3. Start logging decisions with `/decide` immediately

The Context layer is your foundation. Everything else is built on top of it. Start there.
