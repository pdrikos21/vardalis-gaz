/**
 * Security headers του site (κύμα 7.2): οδηγίες προς τον browser για το τι
 * επιτρέπεται να κάνει μια σελίδα. Προστατεύουν τον επισκέπτη ακόμα κι αν
 * κάποτε ξεφύγει ένα λάθος στον κώδικα ή στο περιεχόμενο.
 *
 *  - Content-Security-Policy (CSP): εκτελούνται ΜΟΝΟ τα scripts του site,
 *    με ένα τυχαίο "συνθηματικό" (nonce) που αλλάζει σε κάθε σελίδα. Ένα
 *    script που "φύτεψε" κάποιος (XSS) δεν έχει το nonce και δεν τρέχει.
 *    Iframes μόνο από YouTube, Vimeo και OpenStreetMap (video και χάρτης).
 *  - frame-ancestors / X-Frame-Options: κανένα άλλο site δεν μπορεί να
 *    "κρύψει" το δικό μας μέσα σε δικό του (clickjacking). Μόνο το ίδιο
 *    (το Live Preview του admin).
 *  - Strict-Transport-Security (HSTS): ο browser θυμάται να ανοίγει το site
 *    ΠΑΝΤΑ με HTTPS. Μόνο στον production server.
 *  - Λοιπά: κανένα "μάντεμα" τύπου αρχείων, λιγότερα στοιχεία στο Referer,
 *    καμία πρόσβαση σε κάμερα, μικρόφωνο, τοποθεσία, πληρωμές.
 *
 * Ό,τι μπλοκάρει ο browser το αναφέρει στο CSP_REPORT_ENDPOINT και
 * εμφανίζεται στη συλλογή "Σφάλματα" του admin (κύμα 7.3).
 *
 * Καθαρές συναρτήσεις (ελέγχονται με unit tests). Τις χρησιμοποιούν το
 * src/proxy.ts (CSP με nonce, σε κάθε σελίδα) και το next.config.ts (τα
 * υπόλοιπα headers, σε κάθε απάντηση).
 */
import { CSP_REPORT_ENDPOINT } from './error-report'

/** Τα sites που επιτρέπεται να εμφανιστούν σε iframe (lib/embeds.ts). */
export const FRAME_ORIGINS = [
  'https://www.youtube-nocookie.com',
  'https://player.vimeo.com',
  'https://www.openstreetmap.org',
] as const

export interface CspOptions {
  /** Το τυχαίο nonce της σελίδας (base64). */
  nonce: string
  /** Ανάπτυξη (pnpm dev): το React και το Next χρειάζονται eval και websocket. */
  dev?: boolean
  /** Μόνο όταν το site είναι σε HTTPS: κάθε http:// αίτημα γίνεται https://. */
  upgradeInsecure?: boolean
}

/** Το Content-Security-Policy μιας σελίδας του site. */
export function buildCsp({ nonce, dev = false, upgradeInsecure = false }: CspOptions): string {
  const directives: Array<[string, ...string[]]> = [
    ['default-src', "'self'"],
    // 'strict-dynamic': ό,τι φορτώνει ένα script με nonce (τα κομμάτια του
    // Next.js) επιτρέπεται. Τίποτε άλλο.
    [
      'script-src',
      "'self'",
      `'nonce-${nonce}'`,
      "'strict-dynamic'",
      ...(dev ? ["'unsafe-eval'"] : []),
    ],
    // Τα inline styles (π.χ. style={...} του React) δεν εκτελούν κώδικα.
    ['style-src', "'self'", "'unsafe-inline'"],
    ['img-src', "'self'", 'data:', 'blob:'],
    ['font-src', "'self'"],
    // Ο browser στέλνει μόνο στο δικό μας site (φόρμα, μετρήσεις).
    ['connect-src', "'self'", ...(dev ? ['ws:'] : [])],
    ['frame-src', ...FRAME_ORIGINS],
    ['frame-ancestors', "'self'"],
    ['form-action', "'self'"],
    ['base-uri', "'self'"],
    ['object-src', "'none'"],
    ['manifest-src', "'self'"],
    // Ό,τι μπλοκάρει ο browser, μας το αναφέρει (συλλογή "Σφάλματα", κύμα 7.3).
    ['report-uri', CSP_REPORT_ENDPOINT],
    ...(upgradeInsecure ? [['upgrade-insecure-requests'] as [string]] : []),
  ]
  return directives.map((parts) => parts.join(' ')).join('; ')
}

/**
 * Για το admin του Payload: χωρίς έλεγχο των scripts (το CMS έχει δικά του
 * inline scripts), αλλά κανένα άλλο site δεν μπορεί να το βάλει σε iframe.
 */
export const ADMIN_CSP = "frame-ancestors 'self'; object-src 'none'; base-uri 'self'"

/** Ένα τυχαίο nonce (16 bytes, base64), διαφορετικό σε κάθε σελίδα. */
export function createNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return btoa(String.fromCharCode(...bytes))
}

/** Τα headers που μπαίνουν σε ΚΑΘΕ απάντηση (σελίδες, admin, API, αρχεία). */
export function securityHeaders(production: boolean): Array<{ key: string; value: string }> {
  return [
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    {
      key: 'Permissions-Policy',
      value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
    },
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
    // 2 χρόνια HTTPS, και για τα subdomains. Μόνο στον production server:
    // σε ανάπτυξη (http://localhost) δεν έχει νόημα.
    ...(production
      ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }]
      : []),
  ]
}
