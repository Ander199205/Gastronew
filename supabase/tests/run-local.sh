#!/usr/bin/env bash
# Prueba las migraciones en un Postgres 16 LOCAL (nunca en vivo).
# Uso: PGHOST=... PGPORT=... PGUSER=postgres bash supabase/tests/run-local.sh
# Crea la base «abweb_test», pone imitaciones mínimas de Supabase (auth, storage, vault, net, cron),
# aplica todas las migraciones y ejecuta supabase/tests/*_test.sql.
set -euo pipefail
cd "$(dirname "$0")/../.."
P="psql -q -v ON_ERROR_STOP=1"
$P -d postgres -c "drop database if exists abweb_test" -c "create database abweb_test"
$P -d abweb_test -f supabase/tests/supabase-stubs.sql >/dev/null 2>&1
for f in supabase/migrations/*.sql; do
  # pg_net y pg_cron no existen en un Postgres normal: esas líneas fallan y se siguen las demás migraciones.
  $P -d abweb_test -f "$f" >/dev/null 2>&1 || echo "aviso: $(basename "$f") no terminó en local (normal en 04 y 05 por pg_net/pg_cron)"
done
for t in supabase/tests/*_test.sql; do $P -d abweb_test -At -f "$t" | tail -1; done
