# AGENTS.md — Shared rules for all AI agents (Claude Code, Antigravity)

Calorie and nutrition tracking PWA for iPhone, replacing the "Calo" tab of a Google Sheet. **Public repository.** The agents are peers: either one takes any unclaimed issue.

Read before any task: the GitHub issue with its comments, the sections of [docs/plan.md](docs/plan.md) it references, and [docs/conventions.md](docs/conventions.md).

## Language

- App UI text: Vietnamese. Code, comments, commits, PRs, issues and docs: English. Chat replies to Phú: Vietnamese.

## Commands

- `pnpm dev -p 3010` (Claude Code), `pnpm dev -p 3011` (Antigravity). Ports 3000 and 3001 belong to expense-app.
- `pnpm check` = typecheck + lint + format + markdownlint + unit tests. Must pass before a PR.
- `pnpm db:start`, `pnpm db:reset`, `pnpm db:test`, `pnpm db:types` = local Supabase on ports 553xx
- `pnpm test:int` = server actions against the local Supabase
- `pnpm test:e2e` = Playwright on the local Supabase

## Non-negotiable rules

- An unknown nutrient value is `null`, never 0. Totals report which foods lack data.
- All nutrition arithmetic is in `src/lib/domain/`. The UI never recomputes it.
- Days are in `Asia/Ho_Chi_Minh`.
- RLS on every table; everything in schema `calo`, nothing in `public`.
- No personal data, secrets or real numbers in the repository. `.private/` is never committed or copied into code.

## Process

- Claim an issue with a comment `Claimed by: <agent>` and post a short `## Plan` comment, then start. No approval is needed.
- Stopping midway: push the branch and comment `Handover: <done / left / how to run>`.
- The author merges its own PR into `develop` when CI is green.
- Prefer building an open behaviour question as an option in the app. Ask Phú only for business rules that cannot be an option, accounts and secrets, acceptance on his iPhone, and the go-ahead for a production release.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
