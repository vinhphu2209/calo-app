#!/bin/sh
# Gives one issue to Antigravity, headless and sandboxed, in its own worktree.
# It only edits files; review the diff there, run the checks, then commit and open the PR.
#
# Usage: scripts/agy-task.sh <issue-number> <branch>
set -eu

issue="$1"
branch="$2"
repo="$(cd "$(dirname "$0")/.." && pwd)"
worktree="$repo-ag"
agy="${AGY:-$HOME/.gemini/bin/agy}"

git -C "$repo" fetch --quiet origin
if [ -d "$worktree" ]; then
  if [ -n "$(git -C "$worktree" status --porcelain)" ]; then
    echo "The worktree $worktree has uncommitted changes. Finish them first." >&2
    exit 1
  fi
  git -C "$worktree" switch --quiet "$branch" 2>/dev/null ||
    git -C "$worktree" switch --quiet -c "$branch" origin/develop
else
  git -C "$repo" worktree add --quiet -b "$branch" "$worktree" origin/develop
fi

task="$(gh issue view "$issue" --repo vinhphu2209/calo-app --json title,body --jq '.title + "\n\n" + .body')"
cd "$worktree"
exec "$agy" --mode accept-edits --sandbox --add-dir "$worktree" --print "Read AGENTS.md, .agents/rules/antigravity-role.md, docs/plan.md and docs/conventions.md first.
You run headless in a sandbox: only edit files in this folder. Do not commit, push, install packages or start servers.
You have no shell: a single command call ends the whole run with nothing done. List, search, read and write files with your file tools only. The reviewer runs the tests.

Do this issue completely, with unit tests:

$task

End with a short list of the files you changed and anything you are unsure about."
