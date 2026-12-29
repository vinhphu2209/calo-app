# Security Policy

## Reporting a vulnerability

Please **do not open a public issue**. Use GitHub's private vulnerability reporting: *Security* tab → *Report a vulnerability*.

## How this project protects data

| Area | Measure |
| --- | --- |
| Data isolation | Row Level Security on every table (`user_id = auth.uid()`) |
| Shared database | Own schema and own migration role, separate from expense-app ([ADR-0003](docs/adr/0003-schema-calo-in-shared-supabase-projects.md)) |
| Secrets | Only in `.env.local` (ignored by git), Vercel and GitHub Environment secrets |
| Personal data | Never in the repository: imported in the app from a file in `.private/` |
| CI | No secrets in logs; no `pull_request_target`; fork PRs run without secrets |
