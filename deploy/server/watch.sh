#!/usr/bin/env bash
# =====================================================================
#  Ο φύλακας του server (κύμα 9.4). Τρέχει κάθε ώρα (systemd timer από το
#  setup.sh) και ελέγχει:
#
#   1. Docker και containers: όλα running, και healthy όσα έχουν έλεγχο.
#   2. Το site απ' έξω, όπως ένας επισκέπτης: HTTPS μέσω του caddy, με
#      έγκυρο πιστοποιητικό, και /api/health = 200.
#   3. Το πιστοποιητικό: λήγει σε λιγότερο από 14 ημέρες; (το caddy το
#      ανανεώνει 30 ημέρες πριν, άρα κάτι δεν πάει καλά με την ανανέωση).
#   4. Ο δίσκος: πάνω από 85% γεμάτος;
#   5. Το backup της νύχτας: το τελευταίο πετυχημένο είναι παλαιότερο από
#      26 ώρες;
#
#  Το αποτέλεσμα πάει στο Healthchecks.io (WATCH_PING_URL στο .env): "όλα
#  καλά" ή "πρόβλημα" με τη λίστα. Αν δεν έρθει τίποτα για πάνω από μία
#  ώρα (π.χ. ο server έπεσε), στέλνει email το ίδιο το Healthchecks.io.
#  Χωρίς WATCH_PING_URL οι έλεγχοι γίνονται και γράφονται μόνο στο log.
# =====================================================================
set -uo pipefail

cd "$(dirname "$0")/.." || exit 1
ENV_FILE="${ENV_FILE:-.env}"
DISK_MAX="${DISK_MAX:-85}"
BACKUP_MAX_HOURS="${BACKUP_MAX_HOURS:-26}"
CERT_MIN_DAYS="${CERT_MIN_DAYS:-14}"

# Μία τιμή από το .env (χωρίς να εκτελεστεί το αρχείο), χωρίς τα μονά
# εισαγωγικά που βάζει το set-env.sh σε τιμές με ειδικούς χαρακτήρες.
env_value() {
  local v
  v=$(grep -E "^$1=" "$ENV_FILE" 2> /dev/null | tail -n 1 | cut -d= -f2- | tr -d '\r')
  v="${v#\'}"
  echo "${v%\'}"
}
compose() { docker compose --env-file "$ENV_FILE" "$@"; }

problems=()
report=()
ok() { report+=("OK   $1"); }
bad() {
  report+=("ΠΡΟΒΛΗΜΑ $1")
  problems+=("$1")
}

# --- 1. Docker και containers ----------------------------------------
if ! docker info > /dev/null 2>&1; then
  bad "Το Docker δεν απαντά"
else
  for service in postgres app caddy backup; do
    line=$(compose ps --all --format '{{.Service}}|{{.State}}|{{.Health}}' 2> /dev/null |
      grep "^$service|" | head -n 1)
    state=$(cut -d'|' -f2 <<< "$line")
    health=$(cut -d'|' -f3 <<< "$line")
    if [ "$state" != "running" ]; then
      bad "Container $service: ${state:-δεν υπάρχει}"
    elif [ -n "$health" ] && [ "$health" != "healthy" ]; then
      bad "Container $service: $health"
    else
      ok "Container $service: running${health:+, $health}"
    fi
  done
fi

# --- 2. Το site μέσω HTTPS --------------------------------------------
site=$(env_value SITE_ADDRESS)
port=$(env_value HTTPS_PORT)
port="${port:-443}"
# Ρωτάμε τον ΔΙΚΟ μας caddy (127.0.0.1), με το κανονικό όνομα του site, ώστε
# να ελεγχθεί και το πιστοποιητικό του. WATCH_INSECURE=1 μόνο στην πρόβα
# (τοπικό πιστοποιητικό του caddy).
curl_tls=()
[ "${WATCH_INSECURE:-0}" = "1" ] && curl_tls=(-k)
if [ -z "$site" ]; then
  bad "Δεν βρέθηκε SITE_ADDRESS στο $ENV_FILE"
else
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "${curl_tls[@]}" \
    --resolve "$site:$port:127.0.0.1" "https://$site:$port/api/health")
  if [ "$code" = "200" ]; then
    ok "Site https://$site/api/health: 200"
  else
    bad "Site https://$site/api/health: ${code:-χωρίς απάντηση}"
  fi

  # --- 3. Το πιστοποιητικό --------------------------------------------
  if [ "${WATCH_INSECURE:-0}" != "1" ]; then
    pem=$(openssl s_client -connect "127.0.0.1:$port" -servername "$site" < /dev/null 2> /dev/null |
      openssl x509 2> /dev/null)
    cert=$(openssl x509 -noout -enddate <<< "$pem" 2> /dev/null)
    if [ -z "$cert" ]; then
      bad "Πιστοποιητικό: δεν διαβάστηκε"
    elif openssl x509 -noout -checkend $((CERT_MIN_DAYS * 86400)) <<< "$pem" > /dev/null 2>&1; then
      ok "Πιστοποιητικό: ${cert#notAfter=}"
    else
      bad "Πιστοποιητικό: λήγει σε λιγότερο από $CERT_MIN_DAYS ημέρες (${cert#notAfter=})"
    fi
  fi
fi

# --- 4. Ο δίσκος ------------------------------------------------------
# Η στήλη "Capacity" είναι η προτελευταία: το όνομα του δίσκου μπορεί να έχει
# κενά (π.χ. "C:/Program Files/Git" στο Git Bash της πρόβας) και να μετακινεί
# τις υπόλοιπες, το "/" στο τέλος όχι.
used=$(df -P / | awk 'NR == 2 { v = $(NF - 1); gsub("%", "", v); print v }')
if ! [[ "$used" =~ ^[0-9]+$ ]]; then
  bad "Δίσκος: δεν διαβάστηκε"
elif [ "$used" -gt "$DISK_MAX" ]; then
  bad "Δίσκος: $used% γεμάτος (όριο $DISK_MAX%)"
else
  ok "Δίσκος: $used% γεμάτος"
fi

# --- 5. Το backup της νύχτας ------------------------------------------
last=$(compose exec -T backup cat /backups/last-success 2> /dev/null | tr -d '\r\n')
if [ -z "$last" ]; then
  bad "Backup: δεν υπάρχει πετυχημένο backup"
else
  last_s=$(date -u -d "$last" +%s 2> /dev/null || echo 0)
  age_h=$((($(date -u +%s) - last_s) / 3600))
  if [ "$age_h" -ge "$BACKUP_MAX_HOURS" ]; then
    bad "Backup: το τελευταίο πετυχημένο πριν από $age_h ώρες ($last)"
  else
    ok "Backup: πριν από $age_h ώρες ($last)"
  fi
fi

# --- Αποτέλεσμα ---------------------------------------------------------
summary=$(printf '%s\n' "${report[@]}")
echo "[watch] $(date -u +%Y-%m-%dT%H:%M:%SZ)"
echo "$summary"

ping_url="${WATCH_PING_URL:-$(env_value WATCH_PING_URL)}"
if [ -n "$ping_url" ]; then
  # Healthchecks.io: ".../fail" σημαίνει πρόβλημα. Το κείμενο φαίνεται στο
  # email και στον πίνακα της υπηρεσίας.
  target="$ping_url"
  [ "${#problems[@]}" -gt 0 ] && target="$ping_url/fail"
  if ! curl -fsS --max-time 15 --retry 3 --data-binary "$summary" "$target" > /dev/null; then
    echo "[watch] Δεν στάλθηκε το σήμα στο WATCH_PING_URL" >&2
  fi
else
  echo "[watch] Χωρίς WATCH_PING_URL: τα αποτελέσματα μένουν μόνο εδώ."
fi

[ "${#problems[@]}" -eq 0 ]
