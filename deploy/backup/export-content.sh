#!/bin/sh
# =====================================================================
#  Εξαγωγή του περιεχομένου από τη βάση ανάπτυξης (κύμα 9.2), για να
#  μεταφερθεί στην παραγωγή με το import-content.sh. Γράφει:
#    /backups/transfer/content.dump    ΜΟΝΟ δεδομένα περιεχομένου
#    /backups/transfer/media.tar.gz    οι φωτογραφίες
#
#  ΔΕΝ παίρνει: χρήστες και κωδικούς τους, αιτήματα πελατών (προσωπικά
#  δεδομένα δοκιμών), επισκέψεις, σφάλματα, ρυθμίσεις του admin, κλειδώματα
#  και migrations. Η παραγωγή έχει δικούς της χρήστες και δικές της migrations.
#
#  Τρέχει σε container postgres:17-alpine δίπλα στη βάση ανάπτυξης (οι
#  οδηγίες είναι στο docs/ARCHITECTURE.md, ενότητα 30).
# =====================================================================
set -eu

OUT="${BACKUP_DIR:-/backups}/transfer"
MEDIA_DIR="${MEDIA_DIR:-/media}"
umask 077
mkdir -p "$OUT"

# Οι πίνακες που ΔΕΝ μεταφέρονται (μόνο τα δεδομένα τους: το σχήμα το έχει
# ήδη η παραγωγή από τις migrations).
skip=""
for t in payload_migrations users users_sessions payload_preferences \
  payload_preferences_rels payload_locked_documents payload_locked_documents_rels \
  payload_kv inquiries visits error_logs; do
  skip="$skip --exclude-table-data=$t"
done

# Η προειδοποίηση "circular foreign-key constraints" (service_categories)
# είναι αναμενόμενη: το import-content.sh γεμίζει με --disable-triggers.
# shellcheck disable=SC2086
pg_dump --format=custom --data-only --no-owner $skip --file="$OUT/content.dump.tmp"
pg_restore --list "$OUT/content.dump.tmp" > /dev/null
mv "$OUT/content.dump.tmp" "$OUT/content.dump"

tar -czf "$OUT/media.tar.gz.tmp" -C "$MEDIA_DIR" .
gzip -t "$OUT/media.tar.gz.tmp"
mv "$OUT/media.tar.gz.tmp" "$OUT/media.tar.gz"

echo "[export] OK: περιεχόμενο $(du -h "$OUT/content.dump" | cut -f1), φωτογραφίες $(du -h "$OUT/media.tar.gz" | cut -f1) ($(find "$MEDIA_DIR" -type f | wc -l) αρχεία)"
