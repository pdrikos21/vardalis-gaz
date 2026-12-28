# syntax=docker/dockerfile:1
# =====================================================================
#  Production image του Vardalis Gaz (Next.js + Payload, standalone).
#
#  Multi-stage build: κάθε στάδιο κάνει ένα πράγμα και στο τελικό image
#  μένει ΜΟΝΟ ό,τι χρειάζεται για να τρέξει (χωρίς dev εργαλεία και
#  πηγαίο κώδικα), άρα μικρότερο και ασφαλέστερο.
#
#  Τοπική δοκιμή:  docker compose --profile prod up -d --build app
#  και άνοιγμα του http://localhost:3001
# =====================================================================

# Ίδια έκδοση Node με το .node-version (24 LTS), σε Alpine Linux.
ARG NODE_IMAGE=node:24-alpine

# ---------------------------------------------------------------------
# base: κοινή βάση για τα στάδια που χτίζουν
# ---------------------------------------------------------------------
FROM ${NODE_IMAGE} AS base
# libc6-compat: συμβατότητα για native πακέτα που περιμένουν glibc.
RUN apk add --no-cache libc6-compat
# Ακριβώς η έκδοση pnpm του package.json (packageManager).
RUN npm install -g pnpm@11.29.1
WORKDIR /app

# ---------------------------------------------------------------------
# deps: εγκατάσταση πακέτων
# Αντιγράφουμε ΠΡΩΤΑ μόνο τα αρχεία των πακέτων: αν δεν αλλάξουν, το
# Docker ξαναχρησιμοποιεί αυτό το στάδιο από την cache (γρήγορα rebuilds).
# ---------------------------------------------------------------------
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
# --frozen-lockfile: αποτυγχάνει αν το lockfile δεν ταιριάζει, ώστε να
# εγκαθίστανται ΑΚΡΙΒΩΣ οι εκδόσεις που ελέγξαμε.
RUN pnpm install --frozen-lockfile

# ---------------------------------------------------------------------
# builder: production build του Next.js
# ---------------------------------------------------------------------
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Ο φάκελος public/ είναι άδειος (favicon, robots.txt και sitemap τα φτιάχνει το
# Next.js από το src/app), και το git δεν κρατά άδειους φακέλους. Τον
# δημιουργούμε, ώστε το COPY του runner να μην αποτυγχάνει σε καθαρό checkout (CI).
RUN mkdir -p public
ENV NEXT_TELEMETRY_DISABLED=1
# Το build φορτώνει το Payload config, που επικυρώνει τις μεταβλητές
# περιβάλλοντος. Δίνουμε ΨΕΥΤΙΚΕΣ τιμές μόνο για το build: η βάση δεν
# χρησιμοποιείται εδώ και οι τιμές δεν περνούν στο τελικό image.
# Οι πραγματικές τιμές δίνονται όταν τρέχει το container.
ENV DATABASE_URL=postgres://build:build@127.0.0.1:5432/build \
    PAYLOAD_SECRET=build-time-placeholder-secret-not-used-at-runtime
RUN pnpm build

# ---------------------------------------------------------------------
# runner: το τελικό, μικρό image που τρέχει στην παραγωγή
# ---------------------------------------------------------------------
FROM ${NODE_IMAGE} AS runner
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# Χρήστης χωρίς δικαιώματα root: αν παραβιαστεί η εφαρμογή, ο εισβολέας
# δεν έχει πλήρη έλεγχο του container.
RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 nextjs

# Στατικά αρχεία (favicon, robots.txt κ.λπ.).
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
# Ο αυτόνομος server και ΜΟΝΟ τα πακέτα που χρειάζεται.
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
# Τα στατικά αρχεία του build (JS, CSS), που το standalone δεν περιέχει.
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
# Φάκελος για τις εικόνες, όταν ΔΕΝ χρησιμοποιείται το Cloudflare R2. Ανήκει
# στον χρήστη nextjs, αλλιώς ο server (χωρίς root) δεν θα μπορούσε να γράψει.
RUN mkdir -p /app/media && chown nextjs:nodejs /app/media

USER nextjs
EXPOSE 3000

# Έλεγχος υγείας: το Docker ρωτά το /api/health κάθε 30 δευτερόλεπτα (ζει ο
# server ΚΑΙ απαντά η βάση; κύμα 9.1). Αν όχι, το container σημειώνεται
# "unhealthy". Φτηνότερο από την αρχική σελίδα και δεν μετρά ως επίσκεψη.
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/health > /dev/null || exit 1

CMD ["node", "server.js"]
