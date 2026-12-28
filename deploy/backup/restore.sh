#!/bin/sh
# =====================================================================
#  Επαναφορά από backup (κύμα 9.2):
#    sh /scripts/restore.sh <db_....dump> [media_....tar.gz]
#
#  ΣΒΗΝΕΙ ό,τι υπάρχει στη βάση και βάζει στη θέση του το backup. Τρέχει
#  ΜΟΝΟ με σταματημένη την εφαρμογή (docker compose stop app). Οι οδηγίες
#  είναι στο docs/ARCHITECTURE.md, ενότητα 30.
# =====================================================================
set -eu

MEDIA_DIR="${MEDIA_DIR:-/media}"
db="${1:-}"
media="${2:-}"

if [ -z "$db" ] || [ ! -f "$db" ]; then
  echo "Χρήση: restore.sh <backup βάσης .dump> [backup φωτογραφιών .tar.gz]" >&2
  exit 2
fi
if [ -n "$media" ] && [ ! -f "$media" ]; then
  echo "Δεν βρέθηκε το $media" >&2
  exit 2
fi

# Πρώτα έλεγχος ότι τα αρχεία διαβάζονται, ΠΡΙΝ σβηστεί οτιδήποτε.
pg_restore --list "$db" > /dev/null
[ -z "$media" ] || gzip -t "$media"

echo "[restore] Η βάση αδειάζει και γεμίζει από το $(basename "$db")..."
psql -v ON_ERROR_STOP=1 -q -o /dev/null <<'SQL'
-- Χωρίς τις εκατοντάδες ειδοποιήσεις "truncate cascades to ...".
SET client_min_messages TO WARNING;
-- Κλείνουν όσες συνδέσεις έμειναν (η εφαρμογή πρέπει ήδη να έχει σταματήσει).
SELECT pg_terminate_backend(pid) FROM pg_stat_activity
WHERE datname = current_database() AND pid <> pg_backend_pid();
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
SQL
pg_restore --no-owner --exit-on-error --single-transaction --dbname="$PGDATABASE" "$db"

if [ -n "$media" ]; then
  echo "[restore] Οι φωτογραφίες γεμίζουν από το $(basename "$media")..."
  find "$MEDIA_DIR" -mindepth 1 -delete
  tar -xzf "$media" -C "$MEDIA_DIR"
  # Ο χρήστης της εφαρμογής (nextjs, 1001) πρέπει να μπορεί να γράφει.
  chown -R 1001:1001 "$MEDIA_DIR"
fi
echo "[restore] OK. Ξεκινήστε την εφαρμογή: docker compose start app"
