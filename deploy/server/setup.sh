#!/usr/bin/env bash
# =====================================================================
#  Πρώτο στήσιμο του server (κύμα 9.3). Μία φορά, ως root, σε καινούργιο
#  Ubuntu 24.04 που έχει ήδη το δημόσιο κλειδί SSH σας στον root:
#
#    bash setup.sh
#
#  Τι κάνει (και τι μπορεί να ξανατρέξει χωρίς πρόβλημα):
#   1. Ενημερώσεις και τα απαραίτητα πακέτα.
#   2. Χρήστης "deploy" με το ΙΔΙΟ κλειδί SSH, sudo με δικό του κωδικό
#      (τον πληκτρολογείτε εσείς στον server, ΠΟΤΕ σε chat).
#   3. SSH: μόνο με κλειδί, όχι root, όχι κωδικοί, μόνο ο "deploy".
#   4. Firewall: ανοιχτές ΜΟΝΟ οι 22 (SSH), 80 και 443 (site).
#   5. fail2ban: όποιος αποτυγχάνει ξανά και ξανά στο SSH κλειδώνεται.
#   6. Αυτόματες ενημερώσεις ασφαλείας (και επανεκκίνηση 04:30 UTC όταν
#      χρειάζεται: τα containers ξαναξεκινούν μόνα τους).
#   7. Docker και swap 2 GB (ασφάλεια για τους 4 GB μνήμης).
#   8. Ο φάκελος /opt/vardalis-gaz για το site.
#   9. Ο φύλακας (κύμα 9.4): κάθε ώρα το server/watch.sh.
#
#  ΣΗΜΑΝΤΙΚΟ: μην κλείσετε τη σύνδεση root πριν δοκιμάσετε, σε ΔΕΥΤΕΡΟ
#  παράθυρο, ότι μπαίνετε ως deploy (ssh deploy@<server>). Αν κάτι πάει
#  στραβά, η πρώτη σύνδεση είναι ο δρόμος επιστροφής.
# =====================================================================
set -euo pipefail

DEPLOY_USER="${DEPLOY_USER:-deploy}"
APP_DIR="/opt/vardalis-gaz"

say() { printf '\n\033[1;36m>>> %s\033[0m\n' "$1"; }

[ "$(id -u)" -eq 0 ] || { echo "Τρέξτε το ως root." >&2; exit 1; }
# shellcheck source=/dev/null
. /etc/os-release
[ "${ID:-}" = "ubuntu" ] || { echo "Φτιαγμένο για Ubuntu (βρέθηκε: ${ID:-?})." >&2; exit 1; }

# Το image χτίζεται για x86_64 (publish.ps1): ο server πρέπει να είναι ίδιος.
[ "$(uname -m)" = "x86_64" ] || { echo "Ο server πρέπει να είναι x86_64 (όχι ARM)." >&2; exit 1; }

# Χωρίς κλειδί δεν προχωράμε: αλλιώς, με κλειστούς τους κωδικούς, κανείς δεν
# θα μπορούσε να ξαναμπεί.
if ! grep -qE '^(ssh-(ed25519|rsa)|ecdsa-sha2-)' /root/.ssh/authorized_keys 2>/dev/null; then
  echo "Δεν βρέθηκε κλειδί SSH στο /root/.ssh/authorized_keys. Προσθέστε το στον πάροχο και ξαναδοκιμάστε." >&2
  exit 1
fi

# ---------------------------------------------------------------------
say "1. Ενημερώσεις και πακέτα"
# ---------------------------------------------------------------------
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get -q -y upgrade
apt-get -q -y install ca-certificates curl gnupg ufw fail2ban python3-systemd \
  unattended-upgrades

# ---------------------------------------------------------------------
say "2. Ο χρήστης $DEPLOY_USER"
# ---------------------------------------------------------------------
if ! id "$DEPLOY_USER" > /dev/null 2>&1; then
  adduser --disabled-password --gecos "" "$DEPLOY_USER"
fi
usermod -aG sudo "$DEPLOY_USER"
install -d -m 700 -o "$DEPLOY_USER" -g "$DEPLOY_USER" "/home/$DEPLOY_USER/.ssh"
install -m 600 -o "$DEPLOY_USER" -g "$DEPLOY_USER" /root/.ssh/authorized_keys \
  "/home/$DEPLOY_USER/.ssh/authorized_keys"
# Κωδικός ΜΟΝΟ για το sudo (στο SSH δεν δουλεύουν κωδικοί). Ζητείται μία
# φορά, εδώ, και τον πληκτρολογείτε εσείς.
if grep -qE ' (L|NP) ' <<< "$(passwd -S "$DEPLOY_USER")"; then
  echo "Διαλέξτε κωδικό για το sudo του $DEPLOY_USER (δεν φαίνεται όσο γράφετε):"
  passwd "$DEPLOY_USER"
fi

# ---------------------------------------------------------------------
say "3. SSH: μόνο κλειδί, όχι root"
# ---------------------------------------------------------------------
# "00-": το sshd κρατά την ΠΡΩΤΗ τιμή που βρίσκει, και τα αρχεία διαβάζονται
# αλφαβητικά. Έτσι κερδίζει το 50-cloud-init.conf του παρόχου.
cat > /etc/ssh/sshd_config.d/00-vardalis-hardening.conf << CONF
# Κύμα 9.3: σύνδεση ΜΟΝΟ με κλειδί, ΜΟΝΟ ως $DEPLOY_USER.
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
MaxAuthTries 3
LoginGraceTime 30
X11Forwarding no
AllowUsers $DEPLOY_USER
CONF
# Έλεγχος πριν την εφαρμογή: με λάθος ρύθμιση το SSH δεν θα ξεκινούσε.
sshd -t
systemctl restart ssh

# ---------------------------------------------------------------------
say "4. Firewall"
# ---------------------------------------------------------------------
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw --force enable
# Σημείωση: οι θύρες που ανοίγει το Docker (μόνο 80/443 του caddy) δεν
# περνούν από το ufw. Γι' αυτό η βάση και η εφαρμογή δεν ανοίγουν ΚΑΜΙΑ.

# ---------------------------------------------------------------------
say "5. fail2ban"
# ---------------------------------------------------------------------
# Στο Ubuntu 24.04 το SSH γράφει στο journal (όχι στο auth.log).
cat > /etc/fail2ban/jail.d/sshd.local << 'CONF'
[sshd]
enabled = true
backend = systemd
maxretry = 5
findtime = 10m
bantime = 1h
CONF
systemctl enable --now fail2ban
systemctl restart fail2ban

# ---------------------------------------------------------------------
say "6. Αυτόματες ενημερώσεις ασφαλείας"
# ---------------------------------------------------------------------
cat > /etc/apt/apt.conf.d/20auto-upgrades << 'CONF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
APT::Periodic::AutocleanInterval "7";
CONF
cat > /etc/apt/apt.conf.d/52vardalis-reboot << 'CONF'
// Επανεκκίνηση μόνο όταν τη χρειάζεται μια ενημέρωση (π.χ. kernel), νωρίς
// το πρωί και μετά το backup της νύχτας.
Unattended-Upgrade::Automatic-Reboot "true";
Unattended-Upgrade::Automatic-Reboot-Time "04:30";
CONF
systemctl enable --now unattended-upgrades

# ---------------------------------------------------------------------
say "7. Docker και swap"
# ---------------------------------------------------------------------
if ! command -v docker > /dev/null; then
  # Το επίσημο αποθετήριο του Docker, με το κλειδί του.
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${VERSION_CODENAME} stable" \
    > /etc/apt/sources.list.d/docker.list
  apt-get update -q
  apt-get -q -y install docker-ce docker-ce-cli containerd.io docker-compose-plugin
fi
systemctl enable --now docker
# Ο deploy διαχειρίζεται τα containers χωρίς sudo.
usermod -aG docker "$DEPLOY_USER"

if [ -z "$(swapon --show)" ]; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

# ---------------------------------------------------------------------
say "8. Ο φάκελος του site"
# ---------------------------------------------------------------------
install -d -m 750 -o "$DEPLOY_USER" -g "$DEPLOY_USER" "$APP_DIR" "$APP_DIR/deploy"

# ---------------------------------------------------------------------
say "9. Ο φύλακας: έλεγχος κάθε ώρα"
# ---------------------------------------------------------------------
# Τρέχει ως $DEPLOY_USER (μέλος του docker), όχι ως root. Μέχρι την πρώτη
# ενημέρωση του site (που φτιάχνει το .env) απλώς παραλείπεται.
cat > /etc/systemd/system/vardalis-watch.service << UNIT
[Unit]
Description=Vardalis Gaz: έλεγχος υγείας (κύμα 9.4)
After=docker.service
ConditionPathExists=$APP_DIR/deploy/.env

[Service]
Type=oneshot
User=$DEPLOY_USER
ExecStart=/bin/bash $APP_DIR/deploy/server/watch.sh
UNIT
cat > /etc/systemd/system/vardalis-watch.timer << 'UNIT'
[Unit]
Description=Vardalis Gaz: έλεγχος υγείας κάθε ώρα

[Timer]
OnCalendar=hourly
RandomizedDelaySec=300
Persistent=true

[Install]
WantedBy=timers.target
UNIT
systemctl daemon-reload
systemctl enable --now vardalis-watch.timer

say "Έτοιμο. ΠΡΙΝ κλείσετε αυτό το παράθυρο: σε δεύτερο παράθυρο, ssh $DEPLOY_USER@<server>"
