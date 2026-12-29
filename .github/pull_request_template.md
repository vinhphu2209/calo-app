<!-- Title = Conventional Commit header; it becomes the squash commit. -->

## Summary

## Linked issue

Closes #

## How to verify

1. `pnpm check`

## Checks

- [ ] Tests cover the change; nutrition arithmetic is only in `src/lib/domain/`
- [ ] RLS on every new table; `pnpm db:types` committed (or no database change)
- [ ] UI checked at 390×844 (or no UI change)
- [ ] No secrets or personal data in code, tests or screenshots
- [ ] `CHANGELOG.md` updated for `feat` and `fix`
