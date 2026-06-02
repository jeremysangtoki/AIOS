---
name: prompt-forge
description: Generate a production-quality, ready-to-paste Claude Code prompt from a 2-3 sentence task description. Use when the user invokes /prompt-forge, says "forge me a prompt", "write me a prompt for", "turn this into a prompt", "create a prompt that", "make me a prompt to", or describes a task they want to execute in a new session. The skill reads all project context and system components, then outputs a single self-contained prompt that a cold Claude Code session (after /prime) can execute immediately and accurately without asking clarifying questions.
---

# Prompt Forge

Transforms a 2-3 sentence task description into a production-grade Claude Code prompt. The output is self-contained, references exact files and system components, bakes in all relevant standing constraints, and is written so Claude executes immediately without asking clarifying questions.

---

## Workflow

### Step 1: Load the reference files

Always read all three before generating any prompt:

1. `references/system-map.md` — the complete map of every script, workflow, table, integration, and output location in this AI OS
2. `references/constraints.md` — all standing rules that must bake into generated prompts where relevant
3. `references/prompt-template.md` — the exact structure, format, and task-type mapping table

### Step 2: Parse the request

From the user's 2-3 sentence description, extract:

- **Task type** — what kind of work? (build, fix, analyse, content, outreach, data query, automation, decision)
- **Layer** — which AI OS layer? (AI OS foundation, Context, Data, Function)
- **Inputs** — what data or files does the task need?
- **Outputs** — what does done look like? (file, Supabase row, Telegram message, deployed workflow)
- **Integrations** — which services? (whatever the owner has connected — see `references/system-map.md`)
- **Time-sensitivity** — anything situational right now that a cold session must know?

### Step 3: Map to system components

Using `references/system-map.md`, identify the exact components this task touches:

- Which scripts? (full paths)
- Which GitHub Actions workflows?
- Which Supabase tables?
- Which MCP tools should the executing Claude use?
- Which context files must be read?

Use the Task Type to Component Mapping table in `references/prompt-template.md` for quick lookup.

### Step 4: Select constraints

From `references/constraints.md`, pull only the constraints that apply to this specific task. Do not include all constraints — only the relevant ones. Common picks:

- Content tasks: the owner's writing-style rules
- Automation tasks: the owner's scheduling preference (GitHub Actions vs Routines), Telegram bot deployment notes
- Infrastructure tasks: tooling preferences, any tools that are paused or cancelled
- Decision tasks: logDecision() is the canonical path
- Git tasks: no commit unless asked, no force-push

### Step 5: Generate the prompt

Follow the structure in `references/prompt-template.md` exactly:

1. **Context: Read These First** — specific file paths only, not generic "read context/"
2. **Task** — one imperative sentence, no ambiguity
3. **Background** — 2-4 sentences of time-specific situational context only
4. **Relevant System Components** — exact script paths, table names, MCP tools
5. **Constraints** — only the applicable ones from constraints.md
6. **Execution Steps** — numbered, sequential, specific enough to execute without asking
7. **Success Criteria** — what to verify when done

Wrap the entire prompt in a triple-backtick code block so it can be copied cleanly.

Output: one line describing what the prompt does, then the code block. Nothing else.

---

## Mapping Guide — Task Type to Approach

This table maps common task types to the context files worth including and the kinds of components to look up. The specific scripts, tables, and integrations differ per business — always confirm the exact ones in `references/system-map.md`, which the owner keeps current as they build.

| Task Type | Context Files to Include | Where to Find the Components |
|-----------|--------------------------|------------------------------|
| **Build / implement** | integrations.md + relevant context | system-map.md → relevant scripts, .github/workflows/ if scheduled, supabase/migrations/ if DB change |
| **Data query / analysis** | current-data.md, integrations.md | system-map.md → relevant Supabase tables, mcp__supabase__execute_sql |
| **Content (social, blog, copy)** | strategy.md, current-data.md, personal-info.md (writing style) | system-map.md → relevant content scripts and tables |
| **Outreach (cold email, DMs)** | strategy.md, current-data.md, integrations.md | system-map.md → outreach scripts and lead tables |
| **CRM** | integrations.md | system-map.md → CRM live scripts and MCP tools |
| **Decision logging** | data/decisions/ (2-3 most recent) | scripts/decisions/, decisions table |
| **Telegram bot** | integrations.md | scripts/telegram/server.ts + chat-handler.ts |
| **Email** | integrations.md | system-map.md → email scripts/tables, mcp Gmail tools |
| **GitHub Actions workflow** | integrations.md | .github/workflows/ (create or edit relevant yml) |
| **Supabase migration** | integrations.md | supabase/migrations/, mcp__supabase__apply_migration |
| **Client onboarding / delivery** | companies.md, integrations.md | system-map.md → onboarding scripts and client tables |
| **Brief / report** | current-data.md | system-map.md → brief scripts, relevant tables, outputs/briefs/ |

---

## Output Rules

- The prompt must be self-contained. A cold session after /prime can paste it and execute without asking anything.
- Execution Steps are numbered and sequential. Every step is a concrete action: read a file, run a query, write a file, call an MCP tool, send a message. Never write "handle X" or "deal with Y".
- Background adds only time-specific or situational context. It does not re-explain the AI OS or the ICP — /prime already loaded those.
- Constraints section includes only rules that apply to this task. Irrelevant constraints add noise.
- Relevant System Components uses exact file paths — not directory names or vague references.
- Success Criteria is verifiable. "Supabase row inserted" is verifiable. "Task done correctly" is not.

---

## Hard Rules

- Always load all three reference files before generating any output.
- Always include the Context block — never generate a prompt without specific file paths to read.
- Never leave an Execution Step ambiguous.
- Never include constraints that do not apply to this task.
- No preamble or commentary around the code block. One description line, one code block. Done.

---

## Reference Files

- `references/system-map.md` — load first, every time. Complete map of scripts, workflows, tables, integrations, outputs.
- `references/constraints.md` — load second, every time. All standing rules with rationale and applicability.
- `references/prompt-template.md` — load third. Exact output format + task-type mapping table.
