# ADR-0003: Own schema in the Supabase projects of expense-app

- **Status:** Accepted
- **Date:** 2026-12-29
- **Deciders:** Phú

## Context

The Supabase free plan allows two active projects, and expense-app uses both (UAT and production).

## Options

| Option | For | Against |
| --- | --- | --- |
| **Same projects, schema `calo` (chosen)** | Free, one sign-in | Shares a database with financial data |
| New project | Full isolation | Paid, or UAT of expense-app has to be paused |
| Storage on the phone only | No server | Data is lost with the phone |

## Decision

Every object lives in the schema `calo`; nothing is created in `public`. Hosted migrations run with a database role that owns only `calo`, so a mistake here cannot touch the financial data. They are recorded in `calo.schema_migrations`, not in the Supabase history table, which belongs to expense-app.

Development and CI use a local Supabase stack of their own, on ports 553xx.

Tested on 2026-12-29: Supabase lets nobody grant rights on `auth.users`, so a restricted role cannot create the first tables. `scripts/hosted-setup.sh` therefore prints one SQL file that Phú runs once as `postgres`; it creates the tables and hands them over to `calo_owner`. From then on `scripts/migrate-hosted.sh` uses only that role.

## Consequences

- A later table cannot have a foreign key to `auth.users`. Its rows are still protected by RLS.

- `calo` has to be added to the exposed schemas of each hosted project once.
- `supabase db push` must never be used against a hosted project from this repository.
