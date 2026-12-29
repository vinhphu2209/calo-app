---
description: Take the next unclaimed issue (or a given issue number), post a plan and start implementing
argument-hint: [issue-number]
---

1. Use issue `$ARGUMENTS`, or the first open issue without a `Claimed by:` comment and without `blocked` or `needs-decision` (`gh issue list --state open`).
2. Read it with its comments and the `docs/plan.md` sections it references.
3. Comment `Claimed by: Claude Code` and a short `## Plan`: files, tests, risks.
4. Branch from `origin/develop` and start. No approval is needed.
