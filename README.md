# Calo App

A personal calorie and nutrition tracking **PWA for iPhone** that replaces a Google Sheet: log a day of food in seconds, see calories, macros, minerals and amino acids against your targets, and keep the history.

Built by Phú with two AI coding agents (Claude Code and Antigravity), on the foundation of [expense-app](https://github.com/vinhphu2209/expense-app).

## Tech stack

Next.js (App Router) · TypeScript strict · Tailwind + shadcn/ui · Supabase (Postgres, RLS, Auth) · Zod · Vitest · Playwright (WebKit iPhone) · pnpm · GitHub Actions

## Getting started

```bash
pnpm install
pnpm db:start            # local Supabase, needs Docker
cp .env.example .env.local   # paste PUBLISHABLE_KEY from `pnpm db:status`
pnpm db:reset
pnpm dev -p 3010
```

Local sign-in: `test@example.test` / `local-test-password`.

## Documentation

- [Product plan](docs/plan.md)
- [Put it on the internet and on the iPhone](docs/hosting.md)
- [Conventions](docs/conventions.md)
- [Decisions](docs/adr/)
- [Rules for AI agents](AGENTS.md)

## License

Copyright © 2026 Le Viet Vinh Phu. **All rights reserved.** The source is public for portfolio and reference only. See [LICENSE](LICENSE).
