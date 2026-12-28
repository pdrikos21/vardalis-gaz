/**
 * Ο "χάρτης" του παλιού site (vardalisgaz.gr, WordPress), κύμα 8.
 *
 * Για κάθε σελίδα του παλιού site λέει ΤΙ γίνεται στο νέο:
 *  - service:  γίνεται υπηρεσία (με νέο slug, σε μία από τις κατηγορίες),
 *  - page:     γίνεται σελίδα του Page Builder (Προφίλ, Συνεργάτες),
 *  - gallery:  οι φωτογραφίες της γίνονται ένα έργο (Έργα),
 *  - redirect: δεν μεταφέρεται, το παλιό URL οδηγεί σε μια σελίδα του νέου.
 *
 * Είναι η ΜΙΑ πηγή αλήθειας και για την εισαγωγή (8.1) και για τις
 * ανακατευθύνσεις από τα παλιά URL (8.2): κάθε παλιά σελίδα έχει έναν
 * προορισμό, ώστε να μη χαθεί η θέση της στη Google.
 */

/** Οι κατηγορίες υπηρεσιών του νέου site (φτιάχνονται αν λείπουν). */
export const LEGACY_CATEGORIES = [
  { slug: 'fysiko-aerio-ygraerio', title: 'Φυσικό αέριο και υγραέριο' },
  { slug: 'thermansi', title: 'Θέρμανση και ενέργεια' },
  { slug: 'klimatismos', title: 'Κλιματισμός' },
  { slug: 'ydravlika-kataskeves', title: 'Υδραυλικά και κατασκευές' },
] as const

export type LegacyCategorySlug = (typeof LEGACY_CATEGORIES)[number]['slug']

export type LegacyTarget =
  | { kind: 'service'; slug: string; category: LegacyCategorySlug }
  | { kind: 'page'; slug: 'profil' | 'synergates'; title: string }
  | { kind: 'gallery'; slug: string; title: string }
  | { kind: 'redirect'; to: string }

export interface LegacyPage {
  /** Το id της σελίδας στο WordPress. */
  id: number
  /** Το slug της στο WordPress (τα ελληνικά όπως είναι, όχι κωδικοποιημένα). */
  slug: string
  /** Ο τίτλος της στο παλιό site. */
  title: string
  target: LegacyTarget
}

/** Όλες οι σελίδες του παλιού site (25), από το API του WordPress. */
export const LEGACY_PAGES: readonly LegacyPage[] = [
  // ---- Σελίδες που δεν μεταφέρονται: πάνε στην αντίστοιχη του νέου site ----
  { id: 5, slug: 'home', title: 'Αρχική', target: { kind: 'redirect', to: '/' } },
  { id: 2, slug: 'sample-page', title: 'Δείγμα σελίδας', target: { kind: 'redirect', to: '/' } },
  { id: 9, slug: 'services', title: 'Services', target: { kind: 'redirect', to: '/ypiresies' } },
  {
    id: 15,
    slug: 'get-quote',
    title: 'Επικοινωνία',
    target: { kind: 'redirect', to: '/epikoinonia' },
  },
  {
    id: 1855,
    slug: 'cookies',
    title: 'Cookies',
    target: { kind: 'redirect', to: '/politiki-aporritou' },
  },
  {
    id: 1859,
    slug: 'προστασία-προσωπικών-δεδομένων',
    title: 'Προστασία Προσωπικών Δεδομένων',
    target: { kind: 'redirect', to: '/politiki-aporritou' },
  },

  // ---- Σελίδες του Page Builder ----
  {
    id: 7,
    slug: 'about',
    title: 'Προφίλ',
    target: { kind: 'page', slug: 'profil', title: 'Προφίλ' },
  },
  {
    id: 1877,
    slug: 'sinergates-promitheutes',
    title: 'Συνεργάτες και προμηθευτές',
    target: { kind: 'page', slug: 'synergates', title: 'Συνεργάτες και προμηθευτές' },
  },

  // ---- Οι φωτογραφίες της σελίδας "Έργα" γίνονται ένα έργο ----
  {
    id: 11,
    slug: 'work',
    title: 'Έργα',
    target: { kind: 'gallery', slug: 'fotografies-ergon', title: 'Φωτογραφίες έργων' },
  },

  // ---- Υπηρεσίες ----
  {
    id: 2093,
    slug: 'fisiko-aerio',
    title: 'Φυσικό αέριο',
    target: { kind: 'service', slug: 'fysiko-aerio', category: 'fysiko-aerio-ygraerio' },
  },
  {
    id: 1886,
    slug: 'egkatastasi-fisikou-aeriou',
    title: 'Εγκατάσταση φυσικού αερίου',
    target: {
      kind: 'service',
      slug: 'egkatastasi-fysikou-aeriou',
      category: 'fysiko-aerio-ygraerio',
    },
  },
  {
    id: 1905,
    slug: 'egktastaseis-igraeriou',
    title: 'Εγκαταστάσεις υγραερίου',
    target: { kind: 'service', slug: 'egkatastaseis-ygraeriou', category: 'fysiko-aerio-ygraerio' },
  },
  {
    id: 2063,
    slug: 'autonomia',
    title: 'Αυτονομία',
    target: { kind: 'service', slug: 'autonomia', category: 'fysiko-aerio-ygraerio' },
  },
  {
    id: 2089,
    slug: 'kaminada',
    title: 'Καμινάδα',
    target: { kind: 'service', slug: 'kaminada', category: 'fysiko-aerio-ygraerio' },
  },
  {
    id: 1889,
    slug: 'ενδοδαπεδια-θερμανση',
    title: 'Ενδοδαπέδια θέρμανση',
    target: { kind: 'service', slug: 'endodapedia-thermansi', category: 'thermansi' },
  },
  {
    id: 1903,
    slug: 'antlies-thermotitas',
    title: 'Αντλίες θερμότητας',
    target: { kind: 'service', slug: 'antlies-thermotitas', category: 'thermansi' },
  },
  {
    id: 2083,
    slug: 'iliothermia',
    title: 'Ηλιοθερμία',
    target: { kind: 'service', slug: 'iliothermia', category: 'thermansi' },
  },
  {
    id: 1893,
    slug: 'iliakoi-thermosifones',
    title: 'Ηλιακοί θερμοσίφωνες',
    target: { kind: 'service', slug: 'iliakoi-thermosifones', category: 'thermansi' },
  },
  {
    id: 1883,
    slug: 'energiakes-anavathmiseis',
    title: 'Ενεργειακές αναβαθμίσεις',
    target: { kind: 'service', slug: 'energeiakes-anavathmiseis', category: 'thermansi' },
  },
  {
    id: 1895,
    slug: 'oikiakos-klimatismos',
    title: 'Οικιακός κλιματισμός',
    target: { kind: 'service', slug: 'oikiakos-klimatismos', category: 'klimatismos' },
  },
  {
    id: 1897,
    slug: 'klimatismos-epaggelmatikon-xoron',
    title: 'Κλιματισμός επαγγελματικών χώρων',
    target: {
      kind: 'service',
      slug: 'klimatismos-epangelmatikon-xoron',
      category: 'klimatismos',
    },
  },
  {
    id: 1891,
    slug: 'υδραυλικα-εργα',
    title: 'Υδραυλικά έργα',
    target: { kind: 'service', slug: 'ydravlika-erga', category: 'ydravlika-kataskeves' },
  },
  {
    id: 1881,
    slug: 'mixanologika-erga',
    title: 'Μηχανολογικά έργα',
    target: { kind: 'service', slug: 'michanologika-erga', category: 'ydravlika-kataskeves' },
  },
  {
    id: 1899,
    slug: 'anakainiseis',
    title: 'Ανακαινίσεις',
    target: { kind: 'service', slug: 'anakainiseis', category: 'ydravlika-kataskeves' },
  },
  {
    id: 1901,
    slug: 'kataskevi-pisinas',
    title: 'Κατασκευή πισίνας',
    target: { kind: 'service', slug: 'kataskevi-pisinas', category: 'ydravlika-kataskeves' },
  },
]

/**
 * Παλιά URL που ΔΕΝ είναι σελίδες: τα άρθρα-δείγματα του θέματος του
 * WordPress (2017). Μπορεί να είναι ακόμη στη Google, οπότε πάνε στην αρχική.
 */
export const LEGACY_EXTRA_PATHS = [
  '/hello-world',
  '/how-we-manage-large-construction-projects',
  '/redeveloping-floridas-remote-southern-coast-2',
  '/future-proofing-a-modern-home',
] as const

/** Η νέα διεύθυνση μιας παλιάς σελίδας. */
export function legacyDestination(page: LegacyPage): string {
  switch (page.target.kind) {
    case 'service':
      return `/ypiresies/${page.target.slug}`
    case 'page':
      return `/${page.target.slug}`
    case 'gallery':
      // Η παλιά "Έργα" ήταν η λίστα των έργων: πάει στη νέα λίστα.
      return '/erga'
    case 'redirect':
      return page.target.to
  }
}

/** Το έγγραφο του CMS όπου οδηγεί μια παλιά σελίδα (όταν δεν είναι απλή διεύθυνση). */
export type LegacyReference = { relationTo: 'services' | 'pages' | 'projects'; slug: string }

/** Μία ανακατεύθυνση από το παλιό site. */
export interface LegacyRedirect {
  /** Το παλιό path, χωρίς τελική κάθετο, με τα ελληνικά όπως είναι. */
  from: string
  /** Η νέα διεύθυνση. */
  to: string
  /** Το έγγραφο του προορισμού, αν είναι υπηρεσία, σελίδα ή έργο. */
  reference?: LegacyReference
}

/** Το έγγραφο του προορισμού μιας παλιάς σελίδας (αν υπάρχει). */
function legacyReference(page: LegacyPage): LegacyReference | undefined {
  switch (page.target.kind) {
    case 'service':
      return { relationTo: 'services', slug: page.target.slug }
    case 'page':
      return { relationTo: 'pages', slug: page.target.slug }
    case 'gallery':
    case 'redirect':
      return undefined
  }
}

/**
 * Όλες οι ανακατευθύνσεις από το παλιό site. Η Αρχική ("/") του παλιού
 * είναι ίδια με του νέου, οπότε δεν χρειάζεται.
 */
export function legacyRedirects(): LegacyRedirect[] {
  const pages = LEGACY_PAGES.filter((page) => page.slug !== 'home').map((page) => {
    const reference = legacyReference(page)
    return {
      from: `/${page.slug}`,
      to: legacyDestination(page),
      ...(reference ? { reference } : {}),
    }
  })
  return [...pages, ...LEGACY_EXTRA_PATHS.map((from) => ({ from, to: '/' }))]
}
