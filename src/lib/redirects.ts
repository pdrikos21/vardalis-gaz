/**
 * Κανόνες για τις ανακατευθύνσεις (redirects): όταν μια παλιά διεύθυνση
 * (π.χ. του παλιού site ή ένα slug που άλλαξε) πρέπει να οδηγεί κάπου αλλού.
 * Χωρίς αυτές, τα παλιά links στη Google και στα social βγάζουν σελίδα 404
 * και το site χάνει τη θέση του στις αναζητήσεις.
 */

import { linkHref, type CmsLink } from './links'

/** 301 = μόνιμη (η Google μεταφέρει την "αξία" στη νέα σελίδα), 302 = προσωρινή. */
export const REDIRECT_TYPE_OPTIONS = [
  { label: '301 - Μόνιμη', value: '301' },
  { label: '302 - Προσωρινή', value: '302' },
]

/** Διαδρομές που ανήκουν στο σύστημα: ένα redirect εκεί θα "κλείδωνε" το CMS. */
const RESERVED_PREFIXES = ['/admin', '/api', '/_next']

/**
 * Κανονικοποίηση διαδρομής, ώστε το ίδιο URL να γράφεται πάντα ίδια:
 *  - πλήρες URL (επικολλημένο από τον browser) -> κρατιέται μόνο η διαδρομή
 *  - προστίθεται "/" στην αρχή, αφαιρείται το "/" στο τέλος
 *  - το query (?page=...) κρατιέται: τα παλιά sites το χρησιμοποιούν συχνά
 */
export function normalizeRedirectPath(input: string): string {
  let value = input.trim()
  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value)
      value = `${url.pathname}${url.search}`
    } catch {
      // Μη έγκυρο URL: συνεχίζει όπως είναι, θα το πιάσει ο έλεγχος.
    }
  }
  if (!value.startsWith('/')) value = `/${value}`
  const [path, query] = value.split(/\?(.*)/s)
  const cleanPath = path.length > 1 ? path.replace(/\/+$/, '') : path
  return query ? `${cleanPath}?${query}` : cleanPath
}

/** Ελέγχει τη διαδρομή "από". Επιστρέφει true ή μήνυμα σφάλματος. */
export function validateRedirectFrom(path: string): true | string {
  if (!path || path === '/') return 'Γράψε την παλιά διαδρομή, π.χ. /palia-selida.'
  if (/\s/.test(path)) return 'Η διαδρομή δεν μπορεί να έχει κενά.'
  if (path.startsWith('//')) return 'Μη έγκυρη διαδρομή.'
  const pathname = path.split('?')[0].toLowerCase()
  if (
    RESERVED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
  ) {
    return 'Οι διαδρομές /admin, /api και /_next ανήκουν στο σύστημα και δεν ανακατευθύνονται.'
  }
  return true
}

/**
 * Οι διαδρομές που ψάχνουμε στις ανακατευθύνσεις για μια διεύθυνση που δεν
 * βρέθηκε: πρώτα με το query (?page=...), μετά χωρίς. Κάθε μία και με
 * ελληνικούς χαρακτήρες και κωδικοποιημένη (%CE%...), γιατί ο συντάκτης
 * μπορεί να επικόλλησε το παλιό URL με οποιαδήποτε από τις δύο μορφές.
 */
export function redirectCandidates(pathname: string, search = ''): string[] {
  const forms = new Set([pathname])
  try {
    const decoded = decodeURIComponent(pathname)
    forms.add(decoded)
    forms.add(encodeURI(decoded))
  } catch {
    // Χαλασμένη κωδικοποίηση (π.χ. "%E0"): μένει μόνο η αρχική μορφή.
  }
  const query = search.replace(/^\?/, '')
  const candidates = new Set<string>()
  if (query) for (const form of forms) candidates.add(normalizeRedirectPath(`${form}?${query}`))
  for (const form of forms) candidates.add(normalizeRedirectPath(form))
  return [...candidates]
}

/** Μια ανακατεύθυνση όπως τη διαβάζει το site (depth 1: ο προορισμός είναι έγγραφο). */
export interface RedirectDoc {
  from?: string | null
  to?: CmsLink | null
  type?: string | null
}

/**
 * Πού οδηγεί μια ανακατεύθυνση. null όταν ο προορισμός δεν είναι διαθέσιμος
 * (π.χ. σελίδα που έγινε πρόχειρο) ή θα οδηγούσε στην ίδια σελίδα (βρόχος).
 */
export function redirectTarget(
  doc: RedirectDoc,
  currentPath: string,
): { href: string; permanent: boolean } | null {
  const href = doc.to ? linkHref(doc.to) : null
  if (!href) return null
  if (href.startsWith('/') && normalizeRedirectPath(href) === normalizeRedirectPath(currentPath)) {
    return null
  }
  return { href, permanent: doc.type !== '302' }
}

/** Οι παράμετροι μιας σελίδας του Next.js -> query string (για τις ανακατευθύνσεις). */
export function toSearchString(params: Record<string, string | string[] | undefined>): string {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    for (const item of Array.isArray(value) ? value : [value]) {
      if (item !== undefined) query.append(key, item)
    }
  }
  return query.toString()
}
