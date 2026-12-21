/**
 * "Πολιτική απορρήτου" και "Όροι χρήσης" (κύμα 6.3): κοινοί κανόνες.
 *
 * Τα κείμενα τα γράφει η εταιρεία στο CMS (Ρυθμίσεις > Νομικά κείμενα),
 * με έτοιμο αρχικό κείμενο (lib/legal-texts.ts). Μέσα στο κείμενο μπορούν
 * να μπουν "θέσεις" σε άγκιστρα, π.χ. {email} ή {διατήρηση}, που
 * συμπληρώνονται αυτόματα:
 *  - τα στοιχεία της εταιρείας από το "Επικοινωνία & ωράριο",
 *  - οι χρόνοι διατήρησης από τον κώδικα (lib/inquiry-admin.ts, lib/visits.ts).
 * Έτσι το κείμενο λέει ΠΑΝΤΑ ό,τι κάνει πραγματικά το site, και μια αλλαγή
 * τηλεφώνου ή email δεν χρειάζεται να γίνει και στα νομικά κείμενα.
 */
import { INQUIRY_RETENTION_MONTHS, SPAM_RETENTION_DAYS } from './inquiry-admin'
import type { SiteChrome } from './site-chrome'
import { VISIT_RETENTION_MONTHS } from './visits'

export const LEGAL_DOCS = {
  privacy: { path: '/politiki-aporritou', title: 'Πολιτική απορρήτου' },
  terms: { path: '/oroi-xrisis', title: 'Όροι χρήσης' },
} as const
export type LegalKind = keyof typeof LEGAL_DOCS

/** Η ημερομηνία του αρχικού κειμένου (μέχρι να οριστεί άλλη στο CMS). */
export const LEGAL_DEFAULT_UPDATED = '2026-12-21T10:00:00.000Z'

/** Οι "θέσεις" που συμπληρώνονται αυτόματα, με την εξήγησή τους για το CMS. */
export const LEGAL_PLACEHOLDERS = {
  επωνυμία: 'η επωνυμία της εταιρείας',
  διεύθυνση: 'η διεύθυνση της εταιρείας',
  email: 'το email επικοινωνίας',
  τηλέφωνο: 'το τηλέφωνο επικοινωνίας',
  διατήρηση: 'πόσο κρατιούνται τα αιτήματα (π.χ. "24 μήνες")',
  'διατήρηση-spam': 'πόσο κρατιούνται τα spam (π.χ. "30 ημέρες")',
  'διατήρηση-μετρήσεων': 'πόσο κρατιούνται οι μετρήσεις επισκεψιμότητας',
} as const
export type LegalPlaceholder = keyof typeof LEGAL_PLACEHOLDERS

/** "24 μήνες", "1 μήνα", "30 ημέρες". */
const months = (count: number) => `${count} ${count === 1 ? 'μήνα' : 'μήνες'}`
const days = (count: number) => `${count} ${count === 1 ? 'ημέρα' : 'ημέρες'}`

/** Αν κάτι δεν έχει συμπληρωθεί στο CMS, το κείμενο παραπέμπει στην Επικοινωνία. */
const SEE_CONTACT = '(βλ. σελίδα "Επικοινωνία")'

/** Οι τιμές των θέσεων, από τα στοιχεία του CMS και τις ρυθμίσεις του κώδικα. */
export function legalValues(chrome: SiteChrome): Record<LegalPlaceholder, string> {
  const address = chrome.address
  const addressLine = address
    ? [address.street, [address.postalCode, address.city].filter(Boolean).join(' ')]
        .filter(Boolean)
        .join(', ')
    : ''
  return {
    επωνυμία: chrome.company.legalName ?? chrome.siteName,
    διεύθυνση: addressLine || SEE_CONTACT,
    email: chrome.emails[0]?.email ?? SEE_CONTACT,
    τηλέφωνο: chrome.phone?.display ?? SEE_CONTACT,
    διατήρηση: months(INQUIRY_RETENTION_MONTHS),
    'διατήρηση-spam': days(SPAM_RETENTION_DAYS),
    'διατήρηση-μετρήσεων': months(VISIT_RETENTION_MONTHS),
  }
}

/** Μια θέση στο κείμενο: λέξη (ελληνικά, λατινικά, παύλες) μέσα σε άγκιστρα. */
const PLACEHOLDER_PATTERN = /\{([\p{L}\d-]+)\}/gu

/** Οι θέσεις που υπάρχουν σε ένα κείμενο (για έλεγχο ορθογραφίας τους). */
export function placeholdersIn(text: string): string[] {
  return [...text.matchAll(PLACEHOLDER_PATTERN)].map((match) => match[1] ?? '')
}

/**
 * Συμπληρώνει τις θέσεις σε ΟΛΟ το κείμενο του editor (Lexical JSON): σε
 * κάθε "text" κόμβο και στα links. Άγνωστη θέση (π.χ. ορθογραφικό λάθος)
 * μένει όπως γράφτηκε, ώστε να φανεί και να διορθωθεί.
 * Δεν αλλάζει το αρχικό αντικείμενο (επιστρέφει νέο).
 */
export function fillPlaceholders<T>(state: T, values: Record<string, string>): T {
  const fill = (text: string) =>
    text.replace(PLACEHOLDER_PATTERN, (whole, name: string) => values[name] ?? whole)

  const walk = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(walk)
    if (typeof node !== 'object' || node === null) return node
    const result: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(node)) {
      result[key] = key === 'text' && typeof value === 'string' ? fill(value) : walk(value)
    }
    return result
  }
  return walk(state) as T
}

// ---------------------------------------------------------------------------
// Μικρά "εργαλεία" για να γράφεται το αρχικό κείμενο σε κώδικα (Lexical JSON).
// ---------------------------------------------------------------------------

const BLOCK = { direction: 'ltr' as const, format: '' as const, indent: 0, version: 1 }

type Inline = string | { link: string; text: string }

function text(value: string) {
  return { type: 'text', text: value, format: 0, detail: 0, mode: 'normal', style: '', version: 1 }
}

function inline(parts: Inline[]) {
  return parts.map((part) =>
    typeof part === 'string'
      ? text(part)
      : {
          type: 'link',
          fields: { linkType: 'custom', url: part.link, newTab: part.link.startsWith('http') },
          children: [text(part.text)],
          ...BLOCK,
          version: 3,
        },
  )
}

export const lexical = {
  doc: (...children: object[]) => ({ root: { type: 'root', ...BLOCK, children } }),
  h2: (value: string) => ({ type: 'heading', tag: 'h2', children: [text(value)], ...BLOCK }),
  p: (...parts: Inline[]) => ({
    type: 'paragraph',
    textFormat: 0,
    children: inline(parts),
    ...BLOCK,
  }),
  ul: (...items: Inline[][]) => ({
    type: 'list',
    listType: 'bullet',
    tag: 'ul',
    start: 1,
    ...BLOCK,
    children: items.map((parts, index) => ({
      type: 'listitem',
      value: index + 1,
      children: inline(parts),
      ...BLOCK,
    })),
  }),
}
