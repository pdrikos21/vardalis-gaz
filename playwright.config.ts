/**
 * Ρυθμίσεις Playwright για τα E2E tests (πραγματικός browser).
 *
 * - Ξεκινά δικό του dev server στη θύρα 3100, με δικό του φάκελο build
 *   (.next-e2e), ώστε να μη συγκρούεται με το "pnpm dev" στη 3000.
 * - Χρησιμοποιεί τη βάση δοκιμών (TEST_DATABASE_URL), όχι τη βάση ανάπτυξης.
 * - Δοκιμάζει desktop ΚΑΙ κινητό (mobile-first).
 */
import { defineConfig, devices } from '@playwright/test'
import 'dotenv/config'

const PORT = 3100
const baseURL = `http://localhost:${PORT}`

const testDatabaseUrl = process.env.TEST_DATABASE_URL
if (!testDatabaseUrl) {
  throw new Error('Λείπει το TEST_DATABASE_URL από το .env (δες το .env.example).')
}

// Οι βοηθητικές συναρτήσεις των tests (π.χ. δημιουργία χρήστη) φορτώνουν
// το Payload μέσα στη διεργασία του Playwright. Τις στρέφουμε κι αυτές
// στη βάση δοκιμών. Οι workers κληρονομούν αυτή την τιμή.
process.env.DATABASE_URL = testDatabaseUrl

const isCI = Boolean(process.env.CI)

export default defineConfig({
  testDir: './tests/e2e',
  // Στο CI απαγορεύεται ξεχασμένο test.only.
  forbidOnly: isCI,
  // Στο CI δεύτερη ευκαιρία για ασταθή tests (π.χ. αργό πρώτο compile).
  retries: isCI ? 2 : 0,
  // Ένας worker: τα tests μοιράζονται την ίδια βάση δοκιμών.
  workers: 1,
  reporter: isCI ? 'github' : 'list',
  // Το πρώτο compile του dev server αργεί, οπότε δίνουμε άνετο χρόνο.
  timeout: 60_000,
  use: {
    baseURL,
    // Καταγραφή (trace) μόνο όταν ένα test ξαναδοκιμάζεται, για debugging.
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      // Κινητό (Pixel 7, Chromium): μόνο τα tests του δημόσιου website
      // (σελίδες, header, footer, σελίδες περιεχομένου, Page Builder, όλα τα blocks,
      // η φόρμα επικοινωνίας, ο οδηγός "Τι χρειάζομαι;", τα νομικά κείμενα και
      // ο έλεγχος προσβασιμότητας).
      name: 'mobile',
      use: { ...devices['Pixel 7'] },
      testMatch:
        /(frontend|header|footer|pages|builder|blocks|trust|inquiry|wizard|legal|a11y|savings|gas-journey|thermal|hero-stage|case-study)\.e2e\.spec\.ts/,
    },
  ],
  webServer: {
    command: `pnpm dev --port ${PORT}`,
    url: baseURL,
    // Τοπικά: αν τρέχει ήδη server στη 3100, τον ξαναχρησιμοποιεί.
    reuseExistingServer: !isCI,
    timeout: 180_000,
    env: {
      DATABASE_URL: testDatabaseUrl,
      NEXT_DIST_DIR: '.next-e2e',
    },
  },
})
