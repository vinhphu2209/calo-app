# Hosting

The app runs on Vercel and uses the Supabase project of expense-app, in its own schema `calo` (ADR-0003). The sign-in is the same as in expense-app. Only Phú does the steps below: they need accounts and secrets.

## First time

1. **Database.** Print the setup and copy it:

   ```bash
   scripts/hosted-setup.sh | pbcopy
   ```

   Supabase → the project → SQL Editor → paste. Replace `REPLACE-WITH-A-LONG-RANDOM-PASSWORD` with a long password of letters and digits, keep it in the password manager, and run. It is one transaction: after an error nothing has changed.
2. **API.** Supabase → Project Settings → Data API → Exposed schemas: add `calo`, and keep what is there.
3. **App.** Vercel → Add New → Project → import `calo-app`. Production branch `main`. Environment variables, for Production:

   | Name | Value |
   | --- | --- |
   | `NEXT_PUBLIC_APP_ENV` | `production` |
   | `NEXT_PUBLIC_SUPABASE_URL` | the same as in expense-app |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | the same as in expense-app |

4. **iPhone.** Open the address in Safari → Share → Add to Home Screen. Sign in, then More → Backup → choose the file with the data of the sheet.

## Later releases

Merging `develop` into `main` deploys the app. When the release has a new file in `supabase/migrations/`, run GitHub → Actions → `migrate` on `main`; old and new app versions must both work with the new schema.

This needs the environment `production` (branch `main` only) with the secret `CALO_DB_URL`: Supabase → Connect → Session pooler, with the user `calo_owner.<project ref>` and its password.

## Rules

- Never run `supabase db push` against a hosted project from this repository: its history table belongs to expense-app.
- The nightly backup of expense-app dumps only the schema `public`, so it does **not** include `calo`. Until its `scripts/backup-database.sh` also dumps `calo`, export a backup in the app from time to time.
- Migrations run as `calo_owner`. It cannot read users or anything of expense-app.
