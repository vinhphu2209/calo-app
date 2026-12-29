@AGENTS.md

# Claude Code — specific rules

- Commands: `/next-task <issue>`, `/handoff`.
- Check UI work in the browser at 390×844 before merging.
- When Antigravity runs headless and sandboxed (`scripts/agy-task.sh`), it only edits files in its own worktree. Review its diff, run the checks, then commit with the trailer `Assisted-by: Antigravity`.
- After merging, tell Phú in Vietnamese in 1–3 lines what was merged.
