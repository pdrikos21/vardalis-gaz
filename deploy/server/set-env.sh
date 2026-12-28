#!/usr/bin/env bash
# =====================================================================
#  Αλλάζει ΜΙΑ ρύθμιση στο deploy/.env του server (κύμα 9.4), χωρίς να
#  φαίνεται η τιμή στην οθόνη ή στο ιστορικό των εντολών:
#
#    bash set-env.sh WATCH_PING_URL
#    bash set-env.sh SMTP_PASS            (κύμα 9.5)
#
#  Η τιμή ζητείται κρυφά (όπως οι κωδικοί) και γράφεται μόνο στο .env.
#  Οι ρυθμίσεις της εφαρμογής (SMTP, R2) ισχύουν μετά από
#  "docker compose up -d --wait". Το WATCH_PING_URL ισχύει αμέσως.
# =====================================================================
set -euo pipefail

cd "$(dirname "$0")/.." || exit 1
key="${1:?Χρήση: set-env.sh ΟΝΟΜΑ_ΡΥΘΜΙΣΗΣ}"
[[ "$key" =~ ^[A-Z][A-Z0-9_]*$ ]] || { echo "Μη έγκυρο όνομα: $key" >&2; exit 2; }
[ -f .env ] || { echo "Λείπει το deploy/.env (το φτιάχνει η πρώτη ενημέρωση)." >&2; exit 1; }

read -rsp "Τιμή για $key (δεν φαίνεται όσο γράφετε): " value
echo
[ -n "$value" ] || { echo "Κενή τιμή: τίποτα δεν άλλαξε." >&2; exit 1; }

# Το docker compose "διαβάζει" μέσα στις τιμές του .env (π.χ. το $ ως
# μεταβλητή). Τιμές με ειδικούς χαρακτήρες μπαίνουν σε μονά εισαγωγικά,
# όπου κρατιούνται ακριβώς όπως είναι.
if [[ "$value" == *"'"* ]]; then
  echo "Η τιμή δεν μπορεί να έχει μονό εισαγωγικό ('). Τίποτα δεν άλλαξε." >&2
  exit 1
fi
if [[ ! "$value" =~ ^[A-Za-z0-9._~:/?\&=+@%,-]+$ ]]; then
  value="'$value'"
fi

umask 077
tmp=$(mktemp .env.XXXXXX)
# Η τιμή περνά από το περιβάλλον (ENVIRON) και όχι από το "-v": έτσι το awk
# δεν πειράζει τυχόν "\" μέσα της.
if grep -q "^$key=" .env; then
  VALUE="$value" awk -v key="$key" 'index($0, key "=") == 1 { print key "=" ENVIRON["VALUE"]; next } { print }' .env > "$tmp"
else
  cp .env "$tmp"
  printf '%s=%s\n' "$key" "$value" >> "$tmp"
fi
mv "$tmp" .env
chmod 600 .env
echo "[env] $key: αποθηκεύτηκε (η τιμή δεν τυπώνεται)."
