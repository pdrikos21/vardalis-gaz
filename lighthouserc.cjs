/**
 * Lighthouse CI: μετρά την ταχύτητα, την προσβασιμότητα, τις καλές πρακτικές
 * και το SEO του site, και ΑΠΟΤΥΓΧΑΝΕΙ αν πέσουν κάτω από τους στόχους του
 * blueprint (performance budgets).
 *
 * Τρέχει πάνω στο production build (standalone), με προσομοίωση ΚΙΝΗΤΟΥ και
 * αργού δικτύου (η προεπιλογή του Lighthouse), γιατί το site είναι mobile-first.
 *
 * Τοπικά: pnpm build && pnpm lhci
 * Είναι .cjs γιατί το Lighthouse CI φορτώνει τις ρυθμίσεις με require().
 */

// Θύρα του production server για τη μέτρηση (όχι 3000, για να μη
// συγκρούεται με το "pnpm dev").
const PORT = 3200

// Βάση δεδομένων του production server της μέτρησης. Οι σελίδες διαβάζουν
// πλέον το header από το CMS, άρα ο server συνδέεται στη βάση. ΟΧΙ στη βάση
// ανάπτυξης: σε production το Payload τρέχει τις migrations μόνο του, και η
// βάση ανάπτυξης (που αλλάζει με "push") θα το σταματούσε. Χρησιμοποιούμε τη
// vardalis_gaz_prod (την ίδια με το container), ή όποια δώσει το
// LHCI_DATABASE_URL. Ο server κληρονομεί αυτή την τιμή, και το .env δεν την
// αλλάζει (το Next.js δεν πειράζει μεταβλητές που υπάρχουν ήδη).
// Το .env (αν υπάρχει: στο CI δεν υπάρχει, εκεί οι τιμές έρχονται από το workflow).
try {
  process.loadEnvFile('.env')
} catch {
  // Χωρίς .env: χρησιμοποιούνται οι μεταβλητές του περιβάλλοντος.
}
function lhciDatabaseUrl() {
  if (process.env.LHCI_DATABASE_URL) return process.env.LHCI_DATABASE_URL
  if (!process.env.DATABASE_URL) return undefined
  const url = new URL(process.env.DATABASE_URL)
  url.pathname = '/vardalis_gaz_prod'
  return url.toString()
}
const databaseUrl = lhciDatabaseUrl()
if (databaseUrl) process.env.DATABASE_URL = databaseUrl

// Η μέτρηση γίνεται ΣΑΝ το τελικό, δημόσιο site: ανοιχτό στη Google
// (robots.txt, χωρίς "noindex") και με τη δική του διεύθυνση, ώστε να
// ελέγχεται και το SEO (canonical, robots.txt, ευρετηρίαση).
process.env.ALLOW_INDEXING = 'true'
process.env.SITE_URL = `http://127.0.0.1:${PORT}`

// ---- Όρια για τις σελίδες που βλέπουν οι επισκέπτες ----
const publicPageAssertions = {
  // ---- Στόχοι του blueprint (ενότητα 6) ----
  'categories:performance': ['error', { minScore: 0.95 }],
  'categories:accessibility': ['error', { minScore: 0.95 }],
  'categories:best-practices': ['error', { minScore: 0.95 }],
  'categories:seo': ['error', { minScore: 1 }],

  // ---- Core Web Vitals (εργαστηριακές μετρήσεις) ----
  // LCP: πότε εμφανίζεται το μεγαλύτερο στοιχείο (στόχος <= 2,5 s).
  'largest-contentful-paint': ['error', { maxNumericValue: 2500 }],
  // CLS: πόσο "πηδάει" η σελίδα όσο φορτώνει (στόχος <= 0,1).
  'cumulative-layout-shift': ['error', { maxNumericValue: 0.1 }],
  // TBT: πόσο "κολλάει" η σελίδα. Στο εργαστήριο είναι ο δείκτης που
  // προβλέπει το INP (στόχος INP <= 200 ms).
  'total-blocking-time': ['error', { maxNumericValue: 200 }],

  // ---- Performance budgets (μέγεθος αρχείων που κατεβαίνουν) ----
  // JavaScript: το βαρύτερο κομμάτι για τα κινητά. 250 KB (συμπιεσμένα).
  'resource-summary:script:size': ['error', { maxNumericValue: 250000 }],
  // Συνολικό βάρος σελίδας: 1 MB.
  'resource-summary:total:size': ['error', { maxNumericValue: 1000000 }],
}

// ---- Όρια για τον οδηγό σχεδίασης (/styleguide) ----
// Εσωτερική σελίδα (noindex) που δείχνει ΟΛΑ τα στοιχεία μαζί: είναι πολύ
// βαρύτερη από κάθε πραγματική σελίδα. Μετριέται κυρίως για την
// προσβασιμότητα (ίδιο αυστηρό όριο). Η ταχύτητά της έχει πιο χαλαρά όρια,
// ώστε να μη "κοκκινίζει" το CI για μια σελίδα που δεν βλέπει κανείς.
// Το SEO δεν μετρά: η σελίδα είναι ΣΚΟΠΙΜΑ κρυφή από τη Google (noindex).
const styleguideAssertions = {
  ...publicPageAssertions,
  'categories:performance': ['error', { minScore: 0.9 }],
  'total-blocking-time': ['error', { maxNumericValue: 400 }],
  'categories:seo': 'off',
}

// ---- Όρια για τη σελίδα με τις 3D ενότητες (/styleguide/3d) ----
// ΙΔΙΑ αυστηρά με τις πραγματικές σελίδες: δείχνει τι κοστίζει στο άνοιγμα
// μιας σελίδας η "Διαδρομή του αερίου" και το "Δείτε τη διαφορά" (το
// three.js πρέπει να κατεβαίνει μόνο όταν φτάσει ο επισκέπτης στην ενότητα).
// Μόνο το SEO δεν μετρά: είναι εσωτερική σελίδα (noindex).
const demo3dAssertions = {
  ...publicPageAssertions,
  'categories:seo': 'off',
}

// Σελίδες που μετράμε: αρχική, λίστες υπηρεσιών και έργων, επικοινωνία
// (η φόρμα), υπολογιστής εξοικονόμησης (ζωντανό γράφημα), οδηγός σχεδίασης
// και οι 3D ενότητες. Ο οδηγός σχεδίασης δείχνει ΟΛΑ τα δομικά στοιχεία:
// έτσι ο έλεγχος προσβασιμότητας καλύπτει κάθε κουμπί, κάρτα και πεδίο.
const PATHS = [
  '/',
  '/ypiresies',
  '/erga',
  '/epikoinonia',
  '/exoikonomisi',
  '/styleguide',
  '/styleguide/3d',
]

module.exports = {
  ci: {
    collect: {
      // Ξεκινά τον production server, τον "ζεσταίνει" (κάθε σελίδα 2 φορές,
      // όπως θα είναι στο πραγματικό site μετά το ανέβασμα) και περιμένει το
      // μήνυμα "LHCI-WARM" (scripts/lhci-server.mjs).
      startServerCommand: `node scripts/prepare-standalone.mjs && cross-env PORT=${PORT} HOSTNAME=127.0.0.1 node scripts/lhci-server.mjs`,
      startServerReadyPattern: 'LHCI-WARM',
      startServerReadyTimeout: 120000,
      url: PATHS.map((path) => `http://127.0.0.1:${PORT}${path}`),
      // 3 μετρήσεις ανά σελίδα: κρατιέται η διάμεση, για σταθερά αποτελέσματα.
      numberOfRuns: 3,
    },
    assert: {
      // Κάθε σελίδα με τα δικά της όρια: κάθε διεύθυνση ταιριάζει σε ΕΝΑ από τα τρία.
      assertMatrix: [
        { matchingUrlPattern: '/styleguide$', assertions: styleguideAssertions },
        { matchingUrlPattern: '/styleguide/3d$', assertions: demo3dAssertions },
        {
          matchingUrlPattern: '^(?!.*/styleguide(/3d)?$)',
          assertions: publicPageAssertions,
        },
      ],
    },
    upload: {
      // Οι αναφορές (HTML/JSON) γράφονται ΜΟΝΟ στον φάκελο .lighthouseci/,
      // ποτέ σε δημόσιο server. Στο CI δεν ανεβαίνουν πουθενά (το repository
      // είναι δημόσιο): οι βαθμοί και τα όρια φαίνονται στο log του job.
      target: 'filesystem',
      outputDir: '.lighthouseci',
    },
  },
}
