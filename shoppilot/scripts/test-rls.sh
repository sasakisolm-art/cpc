#!/usr/bin/env bash
# Applique la migration sur un PostgreSQL local jetable puis exécute le scénario RLS.
# Prérequis : psql et un serveur PostgreSQL accessible (variable PGURL, par défaut postgres://postgres@localhost/postgres).
set -euo pipefail
PGURL="${PGURL:-postgres://postgres@localhost/postgres}"
DB="shoppilot_rls_test"
cd "$(dirname "$0")/.."
psql "$PGURL" -q -c "drop database if exists $DB" -c "create database $DB"
TARGET="${PGURL%/*}/$DB"
cat supabase/tests/supabase_stub.sql supabase/migrations/*.sql | psql "$TARGET" -q -v ON_ERROR_STOP=1
psql "$TARGET" -At -f supabase/tests/rls_check.sql
psql "$PGURL" -q -c "drop database $DB"
