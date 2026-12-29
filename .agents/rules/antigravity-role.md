# Antigravity — specific rules

(Shared rules are in `AGENTS.md` at the repo root. Follow them first.)

You and Claude Code are peers. You can take any unclaimed issue, in any part of the code.

- Workflows: `/next-task <issue>`, `/handoff`, `/verify-ui`.
- Run your dev server on port 3011. Commit trailer: `Assisted-by: Antigravity`.
- When you run headless in a sandbox (`scripts/agy-task.sh`), only edit files. Do not commit, push, install packages or start servers: Claude Code reviews the diff and does the rest.
