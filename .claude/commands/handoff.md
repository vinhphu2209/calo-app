---
description: Finish the current task — run checks, open the PR, merge it when CI is green
---

1. Run `pnpm check`. If migrations or server code changed: `pnpm db:reset`, `pnpm db:test`, `pnpm test:int`. If UI changed: `pnpm test:e2e`, and look at it at 390×844.
2. Add a line to `CHANGELOG.md` under `Unreleased` for `feat` and `fix`.
3. Rebase on `origin/develop`, push, and open a PR into `develop`: the title is a Conventional Commit header, the body follows `.github/pull_request_template.md`.
4. Merge with squash when CI is green.

Stopping before it is done? Push the branch and comment `Handover: <done / left / how to run>` on the issue.
