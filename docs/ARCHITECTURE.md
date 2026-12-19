# Αρχιτεκτονική - Vardalis Gaz

Τεχνικές αποφάσεις και δομή του project. Ενημερώνεται σε κάθε κύμα.

## 1. Συνολική εικόνα

Ένα ενιαίο application: Next.js 16 (App Router) με το Payload CMS 3
ενσωματωμένο μέσα του. Χωρίς microservices.

    Browser
      |
      v
    Next.js (Node 24)
      |-- (frontend)  δημόσιο website      ->  /
      |-- (payload)   admin panel + API    ->  /admin, /api/*
      |
      v
    Payload CMS (Local API, ίδια διεργασία)
      |
      v
    PostgreSQL 17

- Το δημόσιο website διαβάζει δεδομένα με το **Local API** του Payload,
  απευθείας στον server, χωρίς HTTP ανάμεσα.
- Το admin panel και το REST/GraphQL API τα παρέχει το ίδιο το Payload.
- Ξεχωριστό deployment και βάση ανά πελάτη. Multi-tenancy μόνο όταν
  υπάρξει πραγματική εμπορική ανάγκη (βλ. blueprint).

## 2. Δομή φακέλων

    src/
      app/
        (frontend)/      Δημόσιες σελίδες (layout, styles, routes)
        (payload)/       Admin και API του Payload (παράγεται, δεν αλλάζει)
      access/            Κανόνες πρόσβασης (ποιος βλέπει / αλλάζει τι)
      collections/       Συλλογές του CMS (Users, Media, ...)
      hooks/             Payload hooks (π.χ. προστασία ρόλων χρηστών)
      lib/
        env/             Επικύρωση μεταβλητών περιβάλλοντος με Zod
        roles.ts         Ρόλοι χρηστών (Διαχειριστής, Συντάκτης)
      payload.config.ts  Κεντρική ρύθμιση του Payload
      payload-types.ts   Τύποι TypeScript (παράγονται αυτόματα)
    tests/
      int/               Integration/unit tests (Vitest, βάση δοκιμών)
      e2e/               End-to-end tests (Playwright, desktop + κινητό)
      helpers/           Κοινές βοηθητικές συναρτήσεις των tests
    docker/
      postgres/init/     Scripts αρχικοποίησης της PostgreSQL
    scripts/             Εργαλεία γραμμής εντολών (π.χ. user:make-admin)
    docs/                Τεκμηρίωση

Φάκελοι που θα προστεθούν στα επόμενα κύματα:

| Φάκελος           | Κύμα | Περιεχόμενο                                            |
| ----------------- | ---- | ------------------------------------------------------ |
| `src/globals/`    | 2    | Ρυθμίσεις όλου του site (branding, επικοινωνία, μενού) |
| `src/components/` | 3    | UI components του design system                        |
| `src/blocks/`     | 4    | Blocks του Page Builder (Hero, Service Grid, ...)      |

## 3. Αποφάσεις

| Απόφαση                                         | Λόγος                                                          |
| ----------------------------------------------- | -------------------------------------------------------------- |
| Node 24 LTS μέσω fnm και `.node-version`        | Ίδια έκδοση τοπικά, στο CI και στο Docker                      |
| pnpm 11 κλειδωμένο στο `packageManager`         | Υποστηριζόμενη έκδοση από το Payload, αναπαραγώγιμα installs   |
| `allowBuilds` στο `pnpm-workspace.yaml`         | Μόνο εγκεκριμένα πακέτα τρέχουν install scripts (supply-chain) |
| Επικύρωση env με Zod                            | Fail fast: η εφαρμογή δεν ξεκινά με κενό ή αδύναμο secret      |
| Χωριστή βάση δοκιμών                            | Τα tests δεν αγγίζουν ποτέ τα δεδομένα ανάπτυξης               |
| E2E σε δικό τους build folder (`.next-e2e`)     | Τρέχουν παράλληλα με το `pnpm dev`                             |
| E2E και σε κινητό (Pixel 7)                     | Mobile-first: το κινητό ελέγχεται σε κάθε αλλαγή               |
| `output: 'standalone'` + multi-stage Dockerfile | Μικρό production image, χρήστης χωρίς root                     |
| Η βάση ακούει μόνο στο `127.0.0.1`              | Δεν φαίνεται στο τοπικό δίκτυο                                 |
| Access: κλειστό από προεπιλογή                  | Ό,τι δεν είναι ρητά δημόσιο, θέλει σύνδεση                     |

## 4. Ρόλοι και δικαιώματα

| Ρόλος        | Τι μπορεί                                                         |
| ------------ | ----------------------------------------------------------------- |
| Διαχειριστής | Τα πάντα: περιεχόμενο, χρήστες, ρόλοι, ρυθμίσεις του site         |
| Συντάκτης    | Περιεχόμενο και εικόνες. Από τους χρήστες μόνο το δικό του προφίλ |

- Ο πρώτος χρήστης ενός νέου site γίνεται πάντα Διαχειριστής.
- Κάθε νέος χρήστης είναι από προεπιλογή Συντάκτης.
- Μόνο ο Διαχειριστής αλλάζει ρόλους (έλεγχος σε επίπεδο πεδίου, ισχύει και στο API).
- Το site δεν μένει ποτέ χωρίς Διαχειριστή: ο τελευταίος δεν διαγράφεται και δεν υποβιβάζεται.
- Έκτακτη ανάγκη: `pnpm user:make-admin <email>` από τη γραμμή εντολών του server.

## 5. Περιβάλλοντα και βάσεις

| Περιβάλλον                 | Βάση                  | Σχήμα πινάκων              |
| -------------------------- | --------------------- | -------------------------- |
| Ανάπτυξη (`pnpm dev`)      | `vardalis_gaz`        | Αυτόματο push του Payload  |
| Tests (Vitest, Playwright) | `vardalis_gaz_test`   | Αυτόματο push του Payload  |
| Παραγωγή                   | Ξεχωριστή, ανά πελάτη | Migrations (από το Κύμα 2) |
