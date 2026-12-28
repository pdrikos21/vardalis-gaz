#!/bin/sh
# =====================================================================
#  Ένα backup (κύμα 9.2): η βάση και οι φωτογραφίες, στον φάκελο backups.
#
#    daily/db_<ώρα>.dump        ολόκληρη η βάση (pg_dump, μορφή custom)
#    daily/media_<ώρα>.tar.gz   οι φωτογραφίες (όταν δεν είναι στο R2)
#    weekly/...                 αντίγραφο κάθε Κυριακής
#    last-success               πότε πέτυχε τελευταία φορά (για το 9.4)
#
#  Κρατά τα KEEP_DAILY νεότερα ημερήσια και τα KEEP_WEEKLY νεότερα
#  εβδομαδιαία, και σβήνει τα παλαιότερα. Τα αρχεία γράφονται πρώτα ως
#  ".tmp" και μετονομάζονται μόνο όταν είναι πλήρη και ελεγμένα: ένα
#  backup που κόπηκε στη μέση δεν μοιάζει ποτέ με κανονικό.
#
#  Η σύνδεση στη βάση έρχεται από τα PGHOST, PGUSER, PGPASSWORD, PGDATABASE.
# =====================================================================
set -eu

BACKUP_DIR="${BACKUP_DIR:-/backups}"
MEDIA_DIR="${MEDIA_DIR:-/media}"
KEEP_DAILY="${KEEP_DAILY:-14}"
KEEP_WEEKLY="${KEEP_WEEKLY:-8}"

# Τα backups έχουν προσωπικά δεδομένα (αιτήματα πελατών): μόνο ο ιδιοκτήτης
# τα διαβάζει.
umask 077
mkdir -p "$BACKUP_DIR/daily" "$BACKUP_DIR/weekly"

# Χωρίς ":" στο όνομα, ώστε τα αρχεία να ανοίγουν και στα Windows.
stamp=$(date -u +%Y-%m-%dT%H%MZ)
db="$BACKUP_DIR/daily/db_$stamp.dump"
media="$BACKUP_DIR/daily/media_$stamp.tar.gz"

# 1. Η βάση. --no-owner: επαναφέρεται και σε βάση με άλλον ιδιοκτήτη.
pg_dump --format=custom --no-owner --file="$db.tmp"
# Έλεγχος ότι το αρχείο διαβάζεται ολόκληρο, πριν το κρατήσουμε.
pg_restore --list "$db.tmp" > /dev/null
mv "$db.tmp" "$db"

# 2. Οι φωτογραφίες, και έλεγχος ότι το αρχείο είναι ακέραιο.
tar -czf "$media.tmp" -C "$MEDIA_DIR" .
gzip -t "$media.tmp"
mv "$media.tmp" "$media"

# 3. Κάθε Κυριακή (ημέρα 7), ένα αντίγραφο στα εβδομαδιαία.
if [ "$(date -u +%u)" = "7" ]; then
  cp "$db" "$media" "$BACKUP_DIR/weekly/"
fi

# 4. Διαγραφή των παλιών: τα ονόματα έχουν την ημερομηνία, οπότε η λίστα του
#    glob είναι ήδη από το παλαιότερο στο νεότερο. Σβήνουμε τα πρώτα, ώστε
#    να μείνουν τα N νεότερα.
prune() {
  dir="$1"
  keep="$2"
  # Ό,τι έμεινε μισό από backup που κόπηκε (π.χ. γέμισε ο δίσκος).
  rm -f "$dir"/*.tmp
  for prefix in db_ media_; do
    set -- "$dir/$prefix"*
    [ -e "$1" ] || continue
    extra=$(($# - keep))
    while [ "$extra" -gt 0 ]; do
      rm -f "$1"
      echo "[backup] Σβήστηκε το παλιό $(basename "$1")"
      shift
      extra=$((extra - 1))
    done
  done
}
prune "$BACKUP_DIR/daily" "$KEEP_DAILY"
prune "$BACKUP_DIR/weekly" "$KEEP_WEEKLY"

date -u +%Y-%m-%dT%H:%M:%SZ > "$BACKUP_DIR/last-success"
echo "[backup] OK $stamp: βάση $(du -h "$db" | cut -f1), φωτογραφίες $(du -h "$media" | cut -f1)"
