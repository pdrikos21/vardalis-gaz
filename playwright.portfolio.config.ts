/**
 * Ρυθμίσεις Playwright για τις εικόνες του portfolio (κύμα 9.9): τα
 * screenshots και η κινούμενη εικόνα της 3D διαδρομής για το README.
 *
 * ΔΕΝ είναι tests: δεν τρέχουν στο CI. Τρέχουν μόνο με "pnpm portfolio",
 * όποτε αλλάξει κάτι που φαίνεται, και γράφουν στον φάκελο docs/screenshots.
 *
 * - Χρησιμοποιούν τη βάση ΑΝΑΠΤΥΞΗΣ (DATABASE_URL του .env), δηλαδή το
 *   πραγματικό περιεχόμενο της εταιρείας, όχι τα δεδομένα των tests.
 * - Ξεκινούν δικό τους dev server στη θύρα 3400, με τον φάκελο build των E2E
 *   (.next-e2e): ένας άλλος φάκελος θα άλλαζε μόνος του το tsconfig.json.
 * - Browser: ο Chromium του Playwright (pnpm e2e:install). Στα Windows με
 *   ΟΡΑΤΟ παράθυρο, ώστε η 3D σκηνή να ζωγραφίζεται από την πραγματική κάρτα
 *   γραφικών (όπως τη βλέπει ο επισκέπτης). Με το PORTFOLIO_BROWSER μπορεί
 *   να χρησιμοποιηθεί εγκατεστημένος browser (π.χ. "chrome" ή "msedge").
 */
import { defineConfig, devices } from '@playwright/test'
import 'dotenv/config'

const PORT = 3400
const baseURL = `http://localhost:${PORT}`

if (!process.env.DATABASE_URL) {
  throw new Error('Λείπει το DATABASE_URL από το .env (δες το .env.example).')
}

// Εγκατεστημένος browser μόνο αν ζητηθεί (ο Edge, π.χ., μπορεί να λείπει).
const channel = process.env.PORTFOLIO_BROWSER || undefined
// Ορατό παράθυρο στα Windows (κάρτα γραφικών για το 3D), κρυφό αλλού.
const headless = process.platform !== 'win32'

export default defineConfig({
  testDir: './tests/portfolio',
  // Μία εικόνα τη φορά: σταθερός χρόνος για τις κινήσεις της 3D σκηνής.
  workers: 1,
  reporter: 'list',
  // Το πρώτο compile κάθε σελίδας στον dev server αργεί.
  timeout: 180_000,
  use: {
    baseURL,
    channel,
    headless,
    // Ελληνικά, ώστε ημερομηνίες και αριθμοί να βγαίνουν όπως στο site.
    locale: 'el-GR',
    timezoneId: 'Europe/Athens',
    colorScheme: 'light',
  },
  projects: [
    {
      // Μεγάλη οθόνη laptop, σε απλή ανάλυση: καθαρές και μικρές εικόνες.
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], channel, viewport: { width: 1440, height: 900 } },
    },
    {
      // Κινητό (Pixel 7), σε διπλή ανάλυση: καθαρό κείμενο στο README.
      name: 'mobile',
      use: { ...devices['Pixel 7'], channel, deviceScaleFactor: 2 },
    },
  ],
  webServer: {
    command: `pnpm dev --port ${PORT}`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 240_000,
    env: {
      NEXT_DIST_DIR: '.next-e2e',
    },
  },
})
