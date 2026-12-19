# Vardalis Gaz

Premium εταιρικό website για τη Vardalis Gaz (εγκαταστάσεις φυσικού αερίου,
θέρμανσης και υδραυλικών), με πλήρως παραμετρικό CMS.

**Stack:** Next.js 16, React 19, TypeScript, Payload CMS 3, PostgreSQL 17,
Zod, Vitest, Playwright, Docker

Η αρχιτεκτονική και οι τεχνικές αποφάσεις περιγράφονται στο
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Προαπαιτούμενα

- Node.js 24 (η έκδοση ορίζεται στο `.node-version`, προτείνεται το fnm)
- pnpm 11 (η έκδοση ορίζεται στο `packageManager` του `package.json`)
- Docker Desktop

## Γρήγορη εκκίνηση

    # 1. Μεταβλητές περιβάλλοντος
    cp .env.example .env        # και συμπλήρωσε PAYLOAD_SECRET (64 τυχαίοι hex χαρακτήρες)

    # 2. Βάση δεδομένων (PostgreSQL στο Docker)
    pnpm db:up

    # 3. Πακέτα
    pnpm install

    # 4. Server ανάπτυξης
    pnpm dev

- Website: http://localhost:3000
- Admin: http://localhost:3000/admin (την πρώτη φορά ζητά δημιουργία διαχειριστή)

## Εντολές

| Εντολή                            | Τι κάνει                                              |
| --------------------------------- | ----------------------------------------------------- |
| `pnpm dev`                        | Server ανάπτυξης με hot reload                        |
| `pnpm build`                      | Production build                                      |
| `pnpm db:up` / `pnpm db:down`     | Εκκίνηση / διακοπή της PostgreSQL                     |
| `pnpm typecheck`                  | Έλεγχος τύπων TypeScript                              |
| `pnpm lint`                       | ESLint                                                |
| `pnpm format`                     | Μορφοποίηση με Prettier                               |
| `pnpm test:int`                   | Integration tests (Vitest, βάση δοκιμών)              |
| `pnpm test:e2e`                   | E2E tests (Playwright, desktop + κινητό)              |
| `pnpm e2e:install`                | Εγκατάσταση του Chromium για το Playwright (μία φορά) |
| `pnpm prod:up` / `pnpm prod:down` | Τοπική δοκιμή του production image στη θύρα 3001      |

## Tests

Τα tests τρέχουν πάντα στη χωριστή βάση `vardalis_gaz_test` (`TEST_DATABASE_URL`)
και ποτέ στη βάση ανάπτυξης. Τα E2E ξεκινούν δικό τους server στη θύρα 3100,
οπότε τρέχουν και όσο είναι ανοιχτό το `pnpm dev`.
