#!/bin/sh
# =====================================================================
#  Μεταφορά περιεχομένου από τον υπολογιστή ανάπτυξης στην παραγωγή
#  (κύμα 9.2), μία φορά πριν ανοίξει το site:
#    sh /scripts/import-content.sh <content.dump> [media.tar.gz]
#
#  Το content.dump είναι ΜΟΝΟ δεδομένα (pg_dump --data-only) από τη βάση
#  ανάπτυξης, χωρίς χρήστες, αιτήματα, επισκέψεις, σφάλματα και migrations.
#  Η βάση της παραγωγής έχει ήδη το σωστό σχήμα από τις migrations της, και
#  το περιεχόμενο απλώς μπαίνει στους πίνακές της. Έτσι η παραγωγή δεν
#  κληρονομεί τίποτα από το "dev mode" της ανάπτυξης.
#
#  ΣΒΗΝΕΙ το περιεχόμενο της παραγωγής (όχι τους χρήστες της). Αν υπάρχει
#  ήδη περιεχόμενο, σταματά, εκτός αν δοθεί FORCE=1. Τρέχει ΜΟΝΟ με
#  σταματημένη την εφαρμογή.
# =====================================================================
set -eu

MEDIA_DIR="${MEDIA_DIR:-/media}"
dump="${1:-}"
media="${2:-}"

if [ -z "$dump" ] || [ ! -f "$dump" ]; then
  echo "Χρήση: import-content.sh <content.dump> [media.tar.gz]" >&2
  exit 2
fi
pg_restore --list "$dump" > /dev/null
[ -z "$media" ] || gzip -t "$media"

existing=$(psql -tAc "SELECT (SELECT count(*) FROM services) + (SELECT count(*) FROM pages)")
if [ "$existing" -gt 0 ] && [ "${FORCE:-0}" != "1" ]; then
  echo "Η βάση έχει ήδη περιεχόμενο ($existing σελίδες και υπηρεσίες). Για να σβηστεί: FORCE=1" >&2
  exit 3
fi

echo "[import] Αδειάζει το περιεχόμενο (μένουν χρήστες και migrations)..."
psql -v ON_ERROR_STOP=1 -q <<'SQL'
-- Χωρίς τις εκατοντάδες ειδοποιήσεις "truncate cascades to ...".
SET client_min_messages TO WARNING;
DO $$
DECLARE t text;
BEGIN
  FOR t IN
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename NOT IN ('payload_migrations', 'users', 'users_sessions',
                            'payload_preferences', 'payload_preferences_rels')
  LOOP
    EXECUTE format('TRUNCATE TABLE public.%I CASCADE', t);
  END LOOP;
END $$;
SQL

echo "[import] Μπαίνει το περιεχόμενο από το $(basename "$dump")..."
# --disable-triggers: οι πίνακες γεμίζουν με οποιαδήποτε σειρά χωρίς να
# "παραπονιούνται" τα foreign keys. Όλα σε μία συναλλαγή: ή όλα ή τίποτα.
pg_restore --data-only --disable-triggers --no-owner --exit-on-error \
  --single-transaction --dbname="$PGDATABASE" "$dump"

if [ -n "$media" ]; then
  echo "[import] Οι φωτογραφίες γεμίζουν από το $(basename "$media")..."
  find "$MEDIA_DIR" -mindepth 1 -delete
  tar -xzf "$media" -C "$MEDIA_DIR"
  chown -R 1001:1001 "$MEDIA_DIR"
fi
echo "[import] OK. Ξεκινήστε την εφαρμογή: docker compose start app"
