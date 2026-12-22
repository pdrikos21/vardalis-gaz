/**
 * Κεντρική καταγραφή σφαλμάτων (κύμα 7.3): κοινοί κανόνες για browser και
 * server.
 *
 * Τρεις πηγές καταλήγουν στη συλλογή "Σφάλματα" του admin:
 *  - server: σφάλμα στη δημιουργία μιας σελίδας ή σε ένα API
 *    (src/instrumentation.ts),
 *  - browser: σφάλμα JavaScript στον browser του επισκέπτη
 *    (components/site/ErrorReporter.tsx και η σελίδα σφάλματος),
 *  - csp: ο browser μπλόκαρε κάτι λόγω του Content-Security-Policy.
 *
 * Προσωπικά δεδομένα: κρατάμε ΜΟΝΟ τη σελίδα (χωρίς ?παραμέτρους) και το
 * μήνυμα. Ό,τι μοιάζει με email ή τηλέφωνο σβήνεται πριν αποθηκευτεί.
 *
 * Το αρχείο δεν εισάγει τίποτα από τον server: το χρησιμοποιεί και ο browser.
 */

/** Ο browser στέλνει εδώ τα σφάλματα JavaScript. */
export const ERROR_REPORT_ENDPOINT = '/api/error-logs/report'

/** Ο browser στέλνει εδώ τις παραβιάσεις του CSP (report-uri). */
export const CSP_REPORT_ENDPOINT = '/api/error-logs/csp'

export const ERROR_SOURCES = ['server', 'browser', 'csp'] as const
export type ErrorSource = (typeof ERROR_SOURCES)[number]

export const ERROR_SOURCE_LABELS: Record<ErrorSource, string> = {
  server: 'Server',
  browser: 'Browser επισκέπτη',
  csp: 'Μπλοκαρίστηκε (CSP)',
}

/** Ένα σφάλμα, έτοιμο για αποθήκευση. */
export interface ErrorEntry {
  source: ErrorSource
  message: string
  /** Η σελίδα, χωρίς ?παραμέτρους, π.χ. "/ypiresies". */
  path: string
  /** Τεχνικές λεπτομέρειες: stack, αρχείο και γραμμή, digest κ.λπ. */
  detail: string
}

export const MAX_MESSAGE = 300
export const MAX_DETAIL = 3000
/** Όριο μεγέθους μιας αναφοράς από τον browser (bytes). */
export const MAX_REPORT_BYTES = 8 * 1024

/** Πόσες ημέρες κρατιέται ένα σφάλμα που δεν ξανασυνέβη. */
export const ERROR_RETENTION_DAYS = 30

/**
 * Σβήνει ό,τι μοιάζει με προσωπικό στοιχείο: email, τηλέφωνα (7+ ψηφία),
 * και τις ?παραμέτρους των διευθύνσεων.
 */
export function redact(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[email]')
    .replace(/\+?\d[\d\s-]{6,}\d/g, '[αριθμός]')
    .replace(/(https?:\/\/[^\s?#"')]+)[?#][^\s"')]*/g, '$1')
}

/** Μόνο η σελίδα μιας διεύθυνσης (χωρίς ?παραμέτρους και #), π.χ. "/erga". */
export function cleanPath(value: string | null | undefined): string {
  if (!value) return '/'
  try {
    return new URL(value, 'http://localhost').pathname.slice(0, 200) || '/'
  } catch {
    return '/'
  }
}

/** Κόβει, καθαρίζει από προσωπικά στοιχεία και φτιάχνει την καταχώριση. */
export function toEntry(
  source: ErrorSource,
  message: string,
  path: string | null | undefined,
  detail: string,
): ErrorEntry {
  return {
    source,
    message: redact(message.trim() || 'Άγνωστο σφάλμα').slice(0, MAX_MESSAGE),
    path: cleanPath(path),
    detail: redact(detail).slice(0, MAX_DETAIL),
  }
}

/** Ό,τι στέλνει το ErrorReporter του browser (ελέγχεται πριν αποθηκευτεί). */
export function parseBrowserReport(raw: unknown): ErrorEntry | null {
  if (typeof raw !== 'object' || raw === null) return null
  const { message, path, detail = '' } = raw as Record<string, unknown>
  if (typeof message !== 'string' || typeof path !== 'string' || typeof detail !== 'string') {
    return null
  }
  if (message.trim() === '' || !path.startsWith('/')) return null
  return toEntry('browser', message, path, detail)
}

/**
 * Η αναφορά του browser για μια παραβίαση του CSP (report-uri, μορφή
 * {"csp-report": {...}}). Κρατάμε μόνο το site που μπλοκαρίστηκε, όχι
 * ολόκληρη τη διεύθυνση.
 */
export function parseCspReport(raw: unknown): ErrorEntry | null {
  const report = (raw as { 'csp-report'?: Record<string, unknown> } | null)?.['csp-report']
  if (typeof report !== 'object' || report === null) return null
  const text = (key: string) => (typeof report[key] === 'string' ? (report[key] as string) : '')
  const directive = text('effective-directive') || text('violated-directive').split(' ')[0]
  const page = text('document-uri')
  if (!directive || !page) return null

  const blocked = text('blocked-uri')
  let blockedOrigin = blocked
  try {
    blockedOrigin = new URL(blocked).origin
  } catch {
    // "inline", "eval" κ.λπ.: μένουν όπως είναι.
  }
  const source = text('source-file')
  const line = report['line-number']
  return toEntry(
    'csp',
    `${directive}: ${blockedOrigin || 'inline'}`,
    page,
    [
      `Οδηγία: ${text('violated-directive')}`,
      source ? `Αρχείο: ${cleanPath(source)}${typeof line === 'number' ? `:${line}` : ''}` : '',
    ]
      .filter(Boolean)
      .join('\n'),
  )
}
