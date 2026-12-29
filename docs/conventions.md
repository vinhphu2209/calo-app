# Conventions

Short version of the conventions of expense-app. Read once; every rule applies to both agents.

## Git

- `main` = released, `develop` = next release. Work on `feature/|bugfix/|chore/|docs/<issue>-<slug>` from `develop`; never commit to `develop` or `main` directly.
- [Conventional Commits](https://www.conventionalcommits.org) with a scope from `commitlint.config.mjs`, imperative mood, header up to 72 characters. AI-authored commits end with a trailer: `Co-Authored-By: Claude …` or `Assisted-by: Antigravity`.
- One issue = one branch = one PR, squash-merged into `develop` when CI is green.
- Releases: `release/x.y.z` → PR into `main` → tag, only after Phú's go-ahead in chat.

## Code

- TypeScript strict. No `any`, no non-null `!` outside tests. Named exports, except where Next.js needs a default export.
- Files are kebab-case. UI and server import domain code from `@/lib/domain` only.
- `src/lib/domain/` is pure: no React, no Supabase, no `process.env`. All nutrition arithmetic lives there and is written test-first.
- Unknown nutrient values are `null`. Never replace them with 0.
- Server actions validate with Zod, check the session, return `ActionResult` and never throw for expected failures.
- Days are `DayKey` strings (`2026-12-29`) in `Asia/Ho_Chi_Minh`, made only by `src/lib/domain/time/`.
- UI text in Vietnamese. Numbers are shown with a decimal comma through `formatNumber()`.
- Design for 390×844 first. Touch targets are at least 44 px. Text inputs are at least 16 px, or iOS zooms in.

## Database

- Everything in schema `calo` ([ADR-0003](adr/0003-schema-calo-in-shared-supabase-projects.md)). Tables plural, snake_case.
- Every table has `user_id uuid not null default auth.uid()`, RLS enabled in the same migration, and own-row policies using `(select auth.uid())`.
- References between tables are composite `(user_id, <id>)`, so they cannot point to another user's row.
- Functions are `security invoker` with `set search_path = ''`.
- Never edit a migration that is merged into `develop`. After a migration run `pnpm db:types` and commit the result.
- pgTAP tests cover RLS and constraints.

## Tests

- Unit tests next to the file (`*.test.ts`), integration tests in `src/server/**/*.int.test.ts`, end-to-end tests in `tests/e2e/` (WebKit, iPhone profile).
- Do not change a test to make it pass unless the test is provably wrong; say so in the PR.

## Privacy

The repository is public. No real weight, menus, prices, secrets, or screenshots with real data. Personal files go in `.private/`, which is ignored by git.
