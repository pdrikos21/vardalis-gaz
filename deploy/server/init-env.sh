#!/usr/bin/env bash
# =====================================================================
#  Φτιάχνει το deploy/.env του server (κύμα 9.3), ΜΙΑ φορά:
#
#    bash init-env.sh                 (δοκιμαστική διεύθυνση <ip>.sslip.io)
#    bash init-env.sh www.vardalisgaz.gr vardalisgaz.gr     (κύμα 9.6)
#
#  Οι κωδικοί (βάση, PAYLOAD_SECRET) βγαίνουν τυχαίοι ΠΑΝΩ στον server και
#  δεν φεύγουν ποτέ από εκεί. Αν το .env υπάρχει ήδη, αλλάζουν ΜΟΝΟ οι
#  διευθύνσεις του site (οι κωδικοί μένουν ίδιοι, αλλιώς θα χανόταν η βάση).
#
#  Το sslip.io: ένα δωρεάν όνομα που δείχνει σε όποια IP γράφει μέσα του
#  (π.χ. 49-12-34-56.sslip.io -> 49.12.34.56). Έτσι το site δοκιμάζεται
#  με κανονικό HTTPS πριν αλλάξει το DNS του vardalisgaz.gr.
# =====================================================================
set -euo pipefail

cd "$(dirname "$0")/.."
ENV_FILE=".env"
umask 077

if [ "$#" -ge 2 ]; then
  site="$1"
  redirect="$2"
else
  # Η πρώτη IPv4 του server, με παύλες: 49.12.34.56 -> 49-12-34-56.sslip.io
  ip=$(hostname -I | tr ' ' '\n' | grep -E '^[0-9]+(\.[0-9]+){3}$' | head -n 1)
  [ -n "$ip" ] || { echo "Δεν βρέθηκε IPv4. Δώστε τις διευθύνσεις ως ορίσματα." >&2; exit 1; }
  site="${ip//./-}.sslip.io"
  redirect="www.$site"
fi

if [ ! -f "$ENV_FILE" ]; then
  cp .env.example "$ENV_FILE"
  sed -i \
    -e "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(openssl rand -hex 32)|" \
    -e "s|^PAYLOAD_SECRET=.*|PAYLOAD_SECRET=$(openssl rand -hex 32)|" \
    "$ENV_FILE"
  echo "[env] Νέο .env με τυχαίους κωδικούς."
fi

sed -i \
  -e "s|^SITE_ADDRESS=.*|SITE_ADDRESS=$site|" \
  -e "s|^REDIRECT_ADDRESS=.*|REDIRECT_ADDRESS=$redirect|" \
  -e "s|^SITE_URL=.*|SITE_URL=https://$site|" \
  "$ENV_FILE"
chmod 600 "$ENV_FILE"

echo "[env] Το site: https://$site (και το $redirect μεταφέρεται εκεί)."
echo "[env] Κωδικοί: στο $(pwd)/$ENV_FILE, μόνο για τον $(id -un). Δεν τυπώνονται."
