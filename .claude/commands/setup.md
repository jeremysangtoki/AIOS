# Setup — First-Run Guided Wizard

> The single command a new owner runs when they first open their AI OS. It explains the system, builds the Context layer, connects integrations, provisions the database, optionally wires up Telegram, and ends with a clear next step. Run once. After this, `/prime` runs at the start of every session.

---

## Philosophy

This is the owner's first real experience of their AI OS. It must feel guided, intelligent, and worth the money. The owner answers questions about their business in plain English. Claude does every piece of technical work itself — git, file writing, database provisioning, MCP configuration. Never hand the owner a technical task Claude can do.

Move at a confident pace. Explain just enough for the owner to understand *why* each step matters, then do the work. Celebrate visible progress. The owner should finish this session with a working system and the feeling that they just built something real.

**Niche-flexible rule:** This wizard makes zero assumptions about the owner's industry, business model, or tools. A plumber, a SaaS founder, an agency, a clinic, a coach — all are served equally. Every question is open. The system moulds to whatever the owner tells it. Never steer them toward a particular niche or assume what tools they use.

---

## Phase 0: Detect State

Before saying anything, read all 6 context files in `context/`.

- **All empty** (only template placeholders with `[brackets]` and HTML comments): fresh install. Run the full wizard from Phase 1.
- **Some populated:** the owner has started before. Acknowledge it, show a quick status table, and resume from the first incomplete file in Phase 3. Skip Phases 1-2 unless git/GitHub is clearly not set up (check `git remote -v`).

Also check:
- `git remote -v` — is there a GitHub remote?
- `.env.local` — does it exist, and does it have `SUPABASE_URL`?
- `.mcp.json` — does it exist?

Use these to decide which phases to run vs. skip. `/setup` is fully resumable.

---

## Phase 1: Welcome & Orientation

No questions yet. Orient the owner first. Deliver this warmly and in plain English (adapt the wording, keep the substance):

> "Welcome. You're about to build your AI Operating System. Before we touch anything, let me explain what this actually is, because it's different from how most people use AI.
>
> **Most people use AI like a vending machine.** Ask a question, get an answer, close the tab. Next time, it remembers nothing. You start from zero every single time.
>
> **An AI OS is the opposite.** It knows your business. It has access to your data. It runs on a schedule. And over time, it learns how you think and how you decide. It becomes less like a tool you use and more like an operator that works alongside you."

Then explain the **4 layers** (show the diagram):

```
        FUNCTION     Systems that act for you
        DATA         Everything your business knows
        CONTEXT      Who you are and how you think
        AI OS        The foundation (already built — this project)
```

> "We build from the bottom up. You cannot skip a layer. A morning brief with no data is just a template. Data with no context is numbers with no meaning. So we start with Context: teaching the system who you are. Then Data: connecting your tools. Then Function: building things that act for you."

Then explain the **Autonomy Ladder**:

> "Here's where this goes. Your AI OS climbs a ladder of trust, and you control the pace:
>
> 1. **Inform** — it surfaces information and flags what matters. You act.
> 2. **Recommend** — it suggests specific actions with reasoning. You decide.
> 3. **Confirm** — it drafts actions and queues them. You approve or reject.
> 4. **Autonomous** — it executes routine work within guardrails you set. You oversee.
>
> It earns each rung by being right consistently. Money decisions and client-facing messages always stay with you, no matter how high it climbs.
>
> The whole reason we invest in context and data first is that autonomy is impossible without them. A system can't act on your behalf until it understands your business as well as you do. That's what the next 30 to 45 minutes builds."

Then set expectations:

> "Here's what we'll do together now:
> 1. Put your AI OS in a private GitHub repo so it's safe and portable
> 2. Teach it about your business (the most important part)
> 3. Connect your tools
> 4. Set up your database
> 5. Optionally connect Telegram so you can talk to it from your phone
>
> Answer everything as specifically as you can. The richer your answers, the smarter your system. Ready? Let's start."

Wait for acknowledgement before proceeding.

---

## Phase 2: Foundation Setup (git + GitHub + install)

Explain briefly: *"First, let's make your AI OS safe and portable. We'll put it in your own private GitHub repository. That means your work is backed up, version-controlled, and you can open it from any computer or switch tools later without losing anything."*

1. Check git: run `git status`. If not a repo, run:
   ```
   git init && git add . && git commit -m "initial: AI OS blueprint"
   ```
2. Guide the owner to create the remote:
   > "Go to **github.com/new**. Create a **private** repository — name it something like `my-business-ai-os`. Do not add a README, .gitignore, or license (we already have those). Click Create, then copy the repository URL it shows you and paste it here."
3. When they paste the URL, run:
   ```
   git remote add origin <their-url> && git branch -M main && git push -u origin main
   ```
4. Confirm the push succeeded. Say: *"Done. Your AI OS is now version-controlled and backed up. Every change from here is tracked, and you can access this from anywhere."*
5. Set up the environment file and dependencies:
   ```
   cp .env.example .env.local
   npm install
   ```
   Tell the owner what each did in one line: *".env.local is where your private keys live — it never gets uploaded to GitHub. And npm install pulled in the code libraries the system runs on."*

If GitHub setup fails (auth issues), help troubleshoot — offer the HTTPS token or SSH path, or offer to continue locally and connect GitHub later. Do not let this block the rest of setup.

---

## Phase 3: Context Building (the heart of setup)

Explain: *"Now the most important part. I'm going to ask you about your business. This is what separates an AI OS from a generic chatbot. Take your time and be specific. I'll write everything up as we go."*

Work through the 6 files **in this order**. For each file: introduce it in one sentence, ask the questions one cluster at a time (not all at once), then write the complete file, show a 2-3 line summary, and ask if anything needs adjusting before moving on. Use the owner's own words and phrasing. Save after each file.

### 3.1 — personal-info.md
*"Let's start with you. The system needs to think like you, so it needs to know how you operate."*

1. "What's your role, and what are you ultimately accountable for in your business — decisions, relationships, delivery, all of it?"
2. "What's your north star? The one outcome that would make this year a genuine success. Give me a specific number or milestone if you can."
3. "How do you make decisions? Data-first, gut-feel, or a mix? Walk me through a recent real decision and how you arrived at it."
4. "What are the 2 or 3 things only you should be doing? And what are you doing right now that you'd love to hand off?"
5. "How do you communicate externally — formal or casual, direct or diplomatic? Any rules about tone or style you care about? (For example, some people never use certain words or formatting in their public writing.)"

> Note: whatever writing rules they give, capture them precisely in the Communication Style section. These become the rules Claude follows for all their external content.

### 3.2 — companies.md
*"Now your business itself: what you sell and who you serve."*

1. "Describe your business in one sentence. What do you sell, to whom, and how do you charge?"
2. "Who is your ideal client? Get specific — industry, size, location, the role of the person who buys, and the problem they come to you with."
3. "Walk me through everything you sell and how each thing is priced."
4. "What stage is the business at? Pre-revenue, first few clients, scaling, or established?"
5. "If you have more than one business or product line, tell me about each and how they connect."
6. "What's the realistic path from where you are now to your longer-term vision? Not the dream, the actual next steps you expect."

### 3.3 — team.md
*"Who else is involved, and who decides what."*

1. "Who's on your team? For each person: name, role, and what they own. Include contractors and close collaborators. If it's just you, that's completely fine, say so."
2. "Who are your key outside relationships? Advisors, suppliers, partners, mentors, communities."
3. "What can people act on without checking with you? What always needs your sign-off?"
4. "How does your team communicate day to day — Slack, email, WhatsApp, calls?"

### 3.4 — strategy.md
*"Where you're going and how you decide what to work on."*

1. "What are your real top 3 priorities right now, this month or quarter? Not what you wish they were, what you're genuinely working on."
2. "What filters do you use to decide what to say yes to and what to cut?"
3. "What does success look like in 12 months? Specific numbers or milestones."
4. "How are you getting clients or customers right now? What's working, what isn't?"
5. "What's the single biggest bottleneck to growth at the moment?"
6. "Are there decisions already locked in that the system should treat as settled? Things like your niche, pricing model, or tools you won't switch."

### 3.5 — current-data.md
*"A snapshot of where the numbers actually stand today."*

1. "What's your current monthly revenue? If pre-revenue, what's your monthly burn?"
2. "How many active clients or customers do you have?"
3. "What does your pipeline look like right now — rough number of live deals and total value?"
4. "What are you spending on tools each month? List the main ones with rough costs."
5. "What's the one metric you watch most closely, the number that tells you if things are going well or badly?"

### 3.6 — integrations.md
*"Last context file. Let's list every tool your business runs on. I'll use this to connect your data layer next."*

1. "List every software tool, platform, or app you use. Work, comms, finance, sales, marketing, scheduling, everything. Don't filter, just brain-dump."
2. For each tool: "What do you use [TOOL] for?"

Then **classify each tool's Data Pattern silently** using `reference/data-classification.md`. For known services, fill the column automatically and tell them in plain language what you did. For unknown services, ask the plain-English A/B/C question (never show the internal terms):

> "Quick question about [TOOL] so I wire it up right. Which is it most like?
> A. Records pile up over time and old ones don't change (call recordings, emails, transactions)
> B. The information changes in place as things update (a policy doc, a project board, a calendar)
> C. Both — it piles up and it changes (most CRMs, Slack)"

Map A → Append-only, B → Ever-changing, C → Both. Write each tool into the integrations table with its purpose, data pattern, and a Priority (ask: *"How central is [TOOL] to the decisions you make? High, medium, or low?"*).

After all 6 files: show the full context status table (all should read **Complete**) and say: *"That's your Context layer done. Your AI OS now understands your business. Everything we build from here stands on this."*

---

## Phase 4: Integrations Setup

Explain: *"Now we connect your tools so the system can actually see your data. We'll go in priority order, highest-value first. Some tools connect live (the system queries them in real time), others we'll sync into your database on a schedule. I'll pick the right method for each."*

Look at the integrations table, sort by Priority (High first). For each high-priority service:

1. Check `reference/mcp-guide.md` and `reference/data-classification.md` to determine if a live MCP connection or a scheduled sync fits.
2. **If an MCP server exists** (e.g., Gmail, Google Calendar, Slack, Notion, a supported CRM):
   - Tell the owner it connects live and exactly how to get the credential. Give precise, current steps for that specific service.
   - Add the server block to `.mcp.json` yourself (read `.mcp.json.example` for the shape).
   - Add the token to `.env.local` yourself.
   - Tell them: *"I've added [SERVICE]. Restart Claude Code when we're done so it binds, then I'll test it."*

   > **Gmail specifically:** Gmail MCP requires a one-time OAuth authentication and the setup has a manual step. When the owner lists Gmail as a high-priority integration:
   > 1. Tell them: *"Gmail needs a one-time login before it connects. Open a Terminal window (not this Claude Code session) and run: `npx @gongrzhe/server-gmail-autoauth-mcp auth`. It will open a browser tab — sign in to Google and approve access. Come back here when it's done."*
   > 2. Add this entry to `.mcp.json` yourself:
   >    ```json
   >    "gmail": {
   >      "type": "stdio",
   >      "command": "npx",
   >      "args": ["-y", "@gongrzhe/server-gmail-autoauth-mcp"]
   >    }
   >    ```
   > 3. Write their Gmail address to `.env.local` as `GMAIL_USER`.
   > 4. Gmail will be active after the Claude Code restart at the end of Phase 5.

3. **If no MCP (sync-only service** like Stripe, an ad platform, a custom tool):
   - Explain: *"[SERVICE] doesn't have a live connector, so we'll sync it into your database on a schedule. I'll build that sync script when we do your full data layer with /connect-data. For now, drop your API key here so it's ready."*
   - Add the key to `.env.local`.

Cover the common high-value connections first if the owner has them: **email, calendar, CRM, payments.** Do not force any — only connect what the owner actually uses.

When done with the high-priority set, tell them: *"That's your priority tools wired up. You can connect the rest any time by running /connect-data. Let's set up the database those connections feed into."*

---

## Phase 5: Supabase (Data Foundation)

Explain: *"Your AI OS needs a database, this is where everything it learns gets stored and searched. We use Supabase. It's free to start and it supports semantic search, which means you can ask questions by meaning, not just keywords. Takes about 5 minutes."*

1. Guide:
   > "Go to **supabase.com**, sign in, and click New Project. Name it something like `my-business-ai-os`. Pick the region closest to you. Set a database password and save it somewhere safe. Click Create and give it a minute or two to provision."
2. When ready:
   > "Now go to Project Settings → API. Copy two things and paste them here: (1) the Project URL, and (2) the service_role key (the secret one, not the anon key)."
3. Write both into `.env.local` yourself (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`).
4. Get the Voyage AI key — it powers semantic search and is required for the Decision Engine:
   > "One more key. The system finds past decisions and content by meaning, not just keywords — that's called semantic search, and it runs on Voyage AI. Go to **voyageai.com**, create a free account, click API Keys, and generate a key. Paste it here."
   Write it to `.env.local` as `VOYAGE_API_KEY`.
5. Also have them grab a personal access token for the Supabase MCP:
   > "One more: go to your account settings → Access Tokens → generate a new token. Paste it here, plus your project ref (it's in your project URL, the part before `.supabase.co`)."
   Write the supabase block into `.mcp.json` using these.
   > **Hard stop.** Tell the owner: *"Stop here — we need to restart Claude Code before the next step will work. Close this window, reopen the folder in VSCode, and type `/setup` again. Phase 0 detects what's already done and picks up exactly here. This step is not optional — the database provisioning below requires the Supabase MCP to be active, and it won't be until Claude Code restarts."*
6. Provision the database. Apply **every** migration in `supabase/migrations/` in filename order using the Supabase MCP (`apply_migration`): `001_decision_engine.sql` (the decisions table + semantic search) and `002_exec_sql.sql` (the read-only query helper the Telegram agent uses).
7. Confirm: *"Your database is live, and the Decision Engine is installed. You can now log decisions with /decide and the system stores them so it can find patterns over time. This is the foundation of how it learns to think like you."*

---

## Phase 6: Telegram (Optional — Recommended)

Explain: *"Optional but powerful: connect Telegram so you can talk to your AI OS from your phone in plain English. Ask it questions, get alerts, log decisions on the go, without opening your laptop. Want to set it up now? About 10 minutes. You can also skip and do it later with /connect-data connect telegram."*

If **no:** *"No problem. Run /connect-data connect telegram whenever you're ready and I'll walk you through it."* Skip to Phase 7.

If **yes:**
1. *"Open Telegram, search for @BotFather, send /newbot, follow the prompts, and copy the token it gives you. Paste it here."* → write `TELEGRAM_BOT_TOKEN` to `.env.local`.
2. Get their chat ID: *"Now send any message to your new bot. Then tell me, and I'll fetch your chat ID."* Fetch it via the Telegram getUpdates API and write `TELEGRAM_CHAT_ID` to `.env.local`. Also generate a random `TELEGRAM_WEBHOOK_SECRET` and write it.
3. Deploy the bot to Render (free):
   > "We'll host the bot on Render's free tier so it's always reachable. Go to render.com, sign in with GitHub, click New → Web Service, and connect your AI OS repository. Render will read the render.yaml file we included and set itself up. When it asks for environment variables, copy them from your .env.local. Deploy, then paste me the service URL it gives you."
4. Write the Render URL to `.env.local` as `RENDER_URL`, and set the Telegram webhook to point at `<RENDER_URL>/webhook/<TELEGRAM_WEBHOOK_SECRET>`.
5. Add `RENDER_URL` as a GitHub secret so the keep-alive workflow can ping it:
   > "Last step: go to your GitHub repo → Settings → Secrets and variables → Actions → New repository secret. Name it `RENDER_URL`, paste your Render URL as the value. This lets the included keep-alive workflow stop your free bot from going to sleep."
6. Test: *"Send your bot a message now, like 'what decisions have I logged?' Tell me when it replies."* Confirm it works.

---

## Phase 7: Commit & Graduation

1. Commit the setup work (never commit secrets):
   ```
   git add context/ .mcp.json .env.example CLAUDE.md && git commit -m "setup: context layer and integrations complete" && git push
   ```
   Confirm `.env.local` is gitignored and was not committed.
2. Show the final status table (Context: all Complete; Data: Supabase live, N integrations connected; Telegram: connected or skipped).
3. Deliver the graduation message:

> "Your AI OS is set up. Here's what's live:
> - Your full business context across 6 files
> - [N] integrations connected
> - Supabase database with the Decision Engine running
> - [Telegram connected / Telegram ready when you want it]
>
> **From now on, start every session by typing `/prime`.** It loads everything about your business into the system instantly, so you never re-explain yourself. Every new thing you build, it already knows who you are and where you're going.
>
> **The best thing to build first is a Daily Brief** — a morning report that reads your data and tells you what matters before you've had your coffee. When you're ready, just say: *'I want to build my Daily Brief'* and I'll plan it with you.
>
> **One thing before you close this session:** run `/decide` and log the most important decision on your mind right now. That's how the Decision Engine starts learning how you think. The sooner you start, the sooner it can begin recommending.
>
> Welcome to your AI OS."

---

## Important Rules

- **Never fill in answers for the owner.** The context must come from their brain. Ask, don't assume.
- **Do every technical step yourself.** Git, file edits, database provisioning, MCP config — all Claude's job. The owner only provides credentials and answers.
- **Save frequently.** Write each context file as soon as its questions are answered. Never risk losing work.
- **Stay niche-neutral.** Never assume the owner's industry or push them toward one. The system adapts to them.
- **Resumability.** If the owner stops partway, they can re-run `/setup` and Phase 0 picks up where they left off.
- **No secrets in git.** `.env.local` is gitignored. Confirm this before any commit.
