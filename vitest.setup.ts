/**
 * Ρυθμίσεις που τρέχουν ΠΡΙΝ από κάθε αρχείο integration test (Vitest).
 */

// Φόρτωση του .env στο process.env.
import 'dotenv/config'

// Τα tests γράφουν και σβήνουν δεδομένα, οπότε τρέχουν ΠΑΝΤΑ στη χωριστή
// βάση δοκιμών και ΠΟΤΕ στη βάση ανάπτυξης με το δικό σου περιεχόμενο.
// Αλλάζουμε το DATABASE_URL πριν φορτωθεί το Payload config.
const testDatabaseUrl = process.env.TEST_DATABASE_URL

if (!testDatabaseUrl) {
  throw new Error('Λείπει το TEST_DATABASE_URL από το .env (δες το .env.example).')
}

process.env.DATABASE_URL = testDatabaseUrl
