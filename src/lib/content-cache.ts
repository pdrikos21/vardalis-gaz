/**
 * Cache του περιεχομένου με στοχευμένη ανανέωση (κύμα 7.1).
 *
 * Σε production κάθε ανάγνωση του site (λίστα υπηρεσιών, σελίδα, έργο κ.λπ.)
 * μένει στην cache του Next.js: η βάση δεν ρωτιέται σε κάθε επίσκεψη, άρα
 * οι σελίδες απαντούν πιο γρήγορα. Κάθε ανάγνωση δηλώνει από ποιες
 * συλλογές εξαρτάται ("ετικέτες", π.χ. content:services). Όταν κάποιος
 * αποθηκεύσει ή σβήσει κάτι στο CMS, ακυρώνονται ΜΟΝΟ οι ετικέτες της
 * συλλογής του, και η επόμενη επίσκεψη βλέπει αμέσως την αλλαγή.
 *
 * Σε ανάπτυξη και στα tests δεν υπάρχει cache: κάθε αλλαγή φαίνεται αμέσως.
 * Η προεπισκόπηση (πρόχειρα) δεν περνά ποτέ από την cache.
 */
import { SITE_CHROME_TAG } from './site-chrome'

/**
 * Οι πηγές περιεχομένου του site: οι συλλογές του CMS, τα Νομικά κείμενα
 * και οι τιμές του υπολογιστή εξοικονόμησης.
 */
export const CONTENT_SOURCES = [
  'pages',
  'services',
  'service-categories',
  'projects',
  'suppliers',
  'testimonials',
  'team-members',
  'media',
  'redirects',
  'legal',
  'savings',
] as const
export type ContentSource = (typeof CONTENT_SOURCES)[number]

/** Η ετικέτα της cache μιας πηγής, π.χ. "content:services". */
export function contentTag(source: ContentSource): string {
  return `content:${source}`
}

/**
 * Πηγές που εμφανίζονται ΚΑΙ στο header/footer: το μενού δείχνει σελίδες,
 * υπηρεσίες, κατηγορίες και έργα, και οι Ρυθμίσεις site τα λογότυπα.
 * Μια αλλαγή τους ανανεώνει και την cache του header/footer.
 */
const CHROME_SOURCES = new Set<ContentSource>([
  'pages',
  'services',
  'service-categories',
  'projects',
  'media',
])

/** Ποιες ετικέτες ακυρώνονται όταν αλλάξει κάτι σε μια πηγή. */
export function tagsToExpire(source: string): string[] {
  if (!CONTENT_SOURCES.includes(source as ContentSource)) return []
  const tags = [contentTag(source as ContentSource)]
  if (CHROME_SOURCES.has(source as ContentSource)) tags.push(SITE_CHROME_TAG)
  return tags
}

/** Για ασφάλεια, κάθε ανάγνωση ανανεώνεται και μόνη της μία φορά την ώρα. */
export const CONTENT_REVALIDATE_SECONDS = 3600

/** Cache μόνο στον production server (όχι σε ανάπτυξη και tests). */
export function contentCacheEnabled(): boolean {
  return process.env.NODE_ENV === 'production'
}
