/**
 * Μετρήσεις επισκεψιμότητας ΧΩΡΙΣ cookies και ΧΩΡΙΣ υπηρεσίες τρίτων
 * (καμία Google Analytics): κοινοί κανόνες για browser και server.
 *
 * Τι μετράμε, και μόνο σε ΣΥΝΟΛΑ ανά ημέρα (όχι ανά επισκέπτη):
 *  - pageview: μια σελίδα που άνοιξε (και από ποιο site ήρθε ο επισκέπτης,
 *    π.χ. google.com, μόνο στην πρώτη σελίδα της επίσκεψης),
 *  - call: πάτημα σε τηλέφωνο της εταιρείας (ποιο νούμερο),
 *  - email: πάτημα στο email της εταιρείας,
 *  - wizard: ο οδηγός "Τι χρειάζομαι;" έφτασε σε αποτέλεσμα (ποιο),
 *  - κύμα 9.14, ενέργειες: quote (πάτημα "Ζητήστε προσφορά"), calculator
 *    (χρήση του υπολογιστή εξοικονόμησης), project (προβολή έργου), gallery
 *    (άνοιγμα φωτογραφίας), hero (σημείο πληροφοριών στο hero), contact
 *    (αίτημα που στάλθηκε από τη φόρμα).
 *
 * Δεν αποθηκεύεται τίποτα που ταυτοποιεί άνθρωπο: ούτε IP, ούτε cookie,
 * ούτε "αποτύπωμα" του browser. Γι' αυτό δεν χρειάζεται banner συγκατάθεσης.
 *
 * Το αρχείο ΔΕΝ εισάγει τίποτα από τον server: το χρησιμοποιεί και το
 * μικρό script του browser (components/site/VisitTracker.tsx).
 */

/** Η διεύθυνση όπου ο browser στέλνει κάθε μέτρηση (Payload endpoint). */
export const VISITS_ENDPOINT = '/api/visits/hit'

export const HIT_TYPES = [
  'pageview',
  'call',
  'email',
  'wizard',
  'quote',
  'calculator',
  'project',
  'gallery',
  'hero',
  'contact',
] as const
export type HitType = (typeof HIT_TYPES)[number]

/** Οι ενέργειες του κύματος 9.14 (μετρώνται μαζί στο πλαίσιο του admin). */
export const ACTION_TYPES = [
  'quote',
  'calculator',
  'project',
  'gallery',
  'hero',
  'contact',
] as const
export type ActionType = (typeof ACTION_TYPES)[number]

export const HIT_TYPE_LABELS: Record<HitType, string> = {
  pageview: 'Προβολή σελίδας',
  call: 'Πάτημα "Κλήση"',
  email: 'Πάτημα email',
  wizard: 'Αποτέλεσμα οδηγού',
  quote: 'Πάτημα "Ζητήστε προσφορά"',
  calculator: 'Χρήση του υπολογιστή',
  project: 'Προβολή έργου',
  gallery: 'Άνοιγμα φωτογραφίας',
  hero: 'Σημείο πληροφοριών (hero)',
  contact: 'Αίτημα από τη φόρμα',
}

/** Μία μέτρηση, όπως την έστειλε ο browser και την ελέγξαμε. */
export interface Hit {
  type: HitType
  /** Η σελίδα, χωρίς ?παραμέτρους και #, π.χ. "/ypiresies". */
  path: string
  /** pageview: site προέλευσης, call: το νούμερο, wizard: το αποτέλεσμα. */
  label: string
}

/** Πόσες ημέρες δείχνει το πλαίσιο του admin. */
export const STATS_DAYS = 30

/** Πόσο κρατιούνται τα σύνολα (δεν είναι προσωπικά δεδομένα, αλλά δεν τα χρειαζόμαστε). */
export const VISIT_RETENTION_MONTHS = 24

/** Όριο μεγέθους μιας μέτρησης (bytes): μια σωστή είναι κάτω από 200. */
export const MAX_HIT_BYTES = 1024

// Οι διευθύνσεις του site είναι μικρά λατινικά, αριθμοί, παύλες και "/".
const PATH_PATTERN = /^\/[a-z0-9\-/]{0,150}$/
// Όνομα site (π.χ. google.com), νούμερο τηλεφώνου, id αποτελέσματος οδηγού.
const HOST_PATTERN = /^[a-z0-9.-]{1,100}$/
const PHONE_PATTERN = /^\+?\d{3,15}$/
const ID_PATTERN = /^[a-z0-9-]{1,40}$/
// Slug σελίδας (έργο, υπηρεσία) ή id εξαρτήματος (hotspot).
const SLUG_PATTERN = /^[a-z0-9-]{1,80}$/
// Ετικέτα κενή ή slug.
const optionalSlug = (label: string) => label === '' || SLUG_PATTERN.test(label)

function isHitType(value: unknown): value is HitType {
  return HIT_TYPES.includes(value as HitType)
}

/**
 * Ελέγχει μια μέτρηση που ήρθε από το Internet (μπορεί να είναι πειραγμένη).
 * Ό,τι δεν είναι ακριβώς όπως το στέλνει το δικό μας script απορρίπτεται,
 * ώστε κανείς να μη "γεμίσει" τη βάση με σκουπίδια.
 * Το wizardResults: τα αποτελέσματα του οδηγού που υπάρχουν πραγματικά.
 */
export function parseHit(raw: unknown, wizardResults: ReadonlySet<string>): Hit | null {
  if (typeof raw !== 'object' || raw === null) return null
  const { type, path, label = '' } = raw as Record<string, unknown>
  if (!isHitType(type) || typeof path !== 'string' || typeof label !== 'string') return null
  if (!PATH_PATTERN.test(path)) return null

  switch (type) {
    case 'pageview':
      return label === '' || HOST_PATTERN.test(label) ? { type, path, label } : null
    case 'call':
      return PHONE_PATTERN.test(label) ? { type, path, label } : null
    case 'email':
      return label === '' ? { type, path, label } : null
    case 'wizard':
      return ID_PATTERN.test(label) && wizardResults.has(label) ? { type, path, label } : null
    case 'calculator':
      return label === '' ? { type, path, label } : null
    case 'quote':
    case 'contact':
      return optionalSlug(label) ? { type, path, label } : null
    case 'project':
    case 'gallery':
    case 'hero':
      return SLUG_PATTERN.test(label) ? { type, path, label } : null
  }
}

/**
 * Από ποιο ΑΛΛΟ site ήρθε ο επισκέπτης (μόνο το όνομα, π.χ. "google.com"),
 * ή "" αν ήρθε απευθείας ή από το δικό μας site.
 */
export function referrerHost(referrer: string, ownHost: string): string {
  const clean = (host: string) => host.toLowerCase().replace(/^www\./, '')
  try {
    const host = clean(new URL(referrer).hostname)
    return host && host !== clean(ownHost) && HOST_PATTERN.test(host) ? host : ''
  } catch {
    return ''
  }
}

/** Η ημέρα σε ώρα Ελλάδας, π.χ. "2026-12-21": ο "κάδος" όπου μετράει μια μέτρηση. */
export function athensDay(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Athens' }).format(date)
}

/** Η ημέρα n ημέρες πριν από τη day (και οι δύο "YYYY-MM-DD"). */
export function shiftDay(day: string, days: number): string {
  const date = new Date(`${day}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/**
 * Μηχανές αναζήτησης, εργαλεία μέτρησης (π.χ. Lighthouse) και άλλα
 * προγράμματα: δεν είναι επισκέπτες, δεν μετράνε.
 */
const BOT_PATTERN =
  /bot|crawl|spider|slurp|lighthouse|pagespeed|preview|facebookexternalhit|curl|wget|python|java\/|go-http|node-fetch|axios/i

export function isBot(userAgent: string | null | undefined): boolean {
  return !userAgent || BOT_PATTERN.test(userAgent)
}

/**
 * Ο ίδιος ο υπολογιστής (localhost): ανάπτυξη και tests, όπου όλες οι
 * επισκέψεις έρχονται από την ίδια διεύθυνση. Εξαιρείται από το όριο.
 * Στον server, πίσω από τον reverse proxy (κύμα 9), η διεύθυνση είναι του
 * επισκέπτη (X-Forwarded-For).
 */
export function isLocalAddress(ip: string): boolean {
  return /^(::1|127\.|::ffff:127\.)/.test(ip)
}

/**
 * Απλό όριο ανά "κλειδί" (αποτύπωμα IP), μόνο στη μνήμη του server: έως
 * max μετρήσεις ανά windowMs. Προστατεύει από όποιον στέλνει χιλιάδες
 * ψεύτικες μετρήσεις. Τίποτα δεν γράφεται στη βάση.
 */
export function createRateLimiter(max: number, windowMs: number) {
  const windows = new Map<string, { start: number; count: number }>()
  return (key: string, now: number = Date.now()): boolean => {
    const current = windows.get(key)
    if (!current || now - current.start >= windowMs) {
      // Μικρή "σκούπα": η μνήμη δεν μεγαλώνει χωρίς όριο.
      if (windows.size > 10_000) windows.clear()
      windows.set(key, { start: now, count: 1 })
      return true
    }
    current.count += 1
    return current.count <= max
  }
}
