#!/usr/bin/env bash
# =====================================================================
#  Ενημέρωση του site στον server (κύμα 9.3). Το καλεί το publish.ps1 από
#  τον υπολογιστή σας, αφού ανεβάσει το νέο image:
#
#    bash update.sh <image.tar> <έκδοση>
#
#   0. Την πρώτη φορά φτιάχνει το .env (server/init-env.sh).
#   1. Φορτώνει το νέο image.
#   2. Backup ΠΡΙΝ από την αλλαγή (οι migrations της νέας έκδοσης αλλάζουν
#      τη βάση: αν κάτι πάει στραβά, υπάρχει σημείο επιστροφής).
#   3. Η τωρινή έκδοση κρατιέται ως "previous" και η νέα γίνεται "latest".
#   4. Ξεκινά η νέα και περιμένει να γίνει healthy (έλεγχος /api/health).
#   5. Αν ΔΕΝ γίνει healthy: επιστροφή στην προηγούμενη έκδοση.
# =====================================================================
set -euo pipefail

cd "$(dirname "$0")/.."
tar_file="${1:?Χρήση: update.sh <image.tar> <έκδοση>}"
version="${2:?Χρήση: update.sh <image.tar> <έκδοση>}"
IMAGE="vardalis-gaz"
WAIT=240

say() { printf '\n\033[1;36m>>> %s\033[0m\n' "$1"; }
compose() { docker compose "$@"; }

# Πρώτη φορά: το .env φτιάχνεται εδώ, με τυχαίους κωδικούς και δοκιμαστική
# διεύθυνση <ip>.sslip.io (το κανονικό domain μπαίνει στο κύμα 9.6).
[ -f .env ] || bash server/init-env.sh

say "1. Φόρτωση της έκδοσης $version"
docker load -i "$tar_file"
rm -f "$tar_file"
docker image inspect "$IMAGE:$version" > /dev/null

first_time=true
if docker image inspect "$IMAGE:latest" > /dev/null 2>&1; then
  first_time=false
fi

if [ "$first_time" = false ] && [ -n "$(compose ps -q backup 2> /dev/null)" ]; then
  say "2. Backup πριν από την αλλαγή"
  compose exec -T backup sh /scripts/backup.sh
fi

say "3. Η νέα έκδοση γίνεται latest"
if [ "$first_time" = false ]; then
  docker tag "$IMAGE:latest" "$IMAGE:previous"
fi
docker tag "$IMAGE:$version" "$IMAGE:latest"

say "4. Εκκίνηση (αναμονή έως $WAIT δευτερόλεπτα για healthy)"
if compose up -d --wait --wait-timeout "$WAIT"; then
  echo "$version $(date -u +%Y-%m-%dT%H:%M:%SZ)" >> deployed-versions.log
  # Μένουν μόνο latest, previous και η τρέχουσα έκδοση: τα υπόλοιπα σβήνονται.
  for old in $(docker image ls "$IMAGE" --format '{{.Tag}}'); do
    case "$old" in
      latest | previous | "$version") ;;
      *) docker image rm "$IMAGE:$old" > /dev/null || true ;;
    esac
  done
  docker image prune -f > /dev/null
  # Πρώτη εγκατάσταση: ένα backup αμέσως, ώστε ο φύλακας (watch.sh) να
  # βρίσκει πετυχημένο backup από την πρώτη ώρα.
  if [ "$first_time" = true ]; then
    compose exec -T backup sh /scripts/backup.sh || true
  fi
  say "OK: τρέχει η έκδοση $version"
  exit 0
fi

echo "Η έκδοση $version ΔΕΝ έγινε healthy. Τα τελευταία logs:" >&2
compose logs --tail 40 app >&2 || true
if [ "$first_time" = true ]; then
  echo "Πρώτη εγκατάσταση: δεν υπάρχει προηγούμενη έκδοση για επιστροφή." >&2
  exit 1
fi

say "5. Επιστροφή στην προηγούμενη έκδοση"
docker tag "$IMAGE:previous" "$IMAGE:latest"
compose up -d --wait --wait-timeout "$WAIT"
echo "Τρέχει ξανά η προηγούμενη έκδοση. Αν η νέα πρόλαβε να αλλάξει τη βάση" >&2
echo "(migrations), επαναφορά από το backup του βήματος 2 (docs/ARCHITECTURE.md, ενότητα 30)." >&2
exit 1
