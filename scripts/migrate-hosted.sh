#!/usr/bin/env bash
# Applies the migrations that a hosted project does not have yet, each in one transaction, as
# `calo_owner` (ADR-0003). Needs psql and CALO_DB_URL. Set the project up first: docs/hosting.md.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${CALO_DB_URL:?CALO_DB_URL is not set}"

sql() { psql "$CALO_DB_URL" --no-psqlrc --quiet --set ON_ERROR_STOP=1 "$@"; }

user="$(sql -Atc 'select current_user')"
if [ "$user" != "calo_owner" ]; then
  echo "Refusing to run as $user: only calo_owner may be used here." >&2
  exit 1
fi
applied="$(sql -Atc 'select version from calo.schema_migrations')"
for file in "${MIGRATIONS_DIR:-supabase/migrations}"/*.sql; do
  version="$(basename "$file" .sql)"
  version="${version%%_*}"
  if grep -qx "$version" <<<"$applied"; then continue; fi
  echo "Applying $(basename "$file")"
  {
    sed '/^begin;$/d;/^commit;$/d' "$file"
    echo "insert into calo.schema_migrations (version) values ('$version');"
  } | sql --single-transaction
done
echo "The database is up to date."
