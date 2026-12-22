/**
 * Κεντρικός χάρτης διαδρομών (URL) του site: σε ποια διεύθυνση εμφανίζεται
 * κάθε έγγραφο. Υπάρχει ΜΟΝΟ εδώ, ώστε μενού, προεπισκόπηση Google, sitemap
 * και αυτόματα redirects να συμφωνούν πάντα μεταξύ τους.
 */
export const ROUTE_PREFIX = {
  // Σελίδες του Page Builder: στη ρίζα του site, π.χ. "/etaireia".
  pages: '',
  services: '/ypiresies',
  'service-categories': '/katigories',
  projects: '/erga',
} as const

export type RoutedCollection = keyof typeof ROUTE_PREFIX

/** Οι συλλογές που έχουν δικές τους σελίδες. */
export const ROUTED_COLLECTIONS = Object.keys(ROUTE_PREFIX) as RoutedCollection[]

export function isRoutedCollection(slug: string): slug is RoutedCollection {
  return slug in ROUTE_PREFIX
}

/**
 * Slugs που ΔΕΝ μπορεί να πάρει μια σελίδα του Page Builder: είναι ήδη
 * διαδρομές του site ή του συστήματος (θα "έκρυβαν" τη σελίδα ή το CMS).
 */
export const RESERVED_PAGE_SLUGS = [
  'admin',
  'api',
  'next',
  'ypiresies',
  'katigories',
  'erga',
  'epikoinonia',
  'ti-xreiazomai',
  'exoikonomisi',
  'politiki-aporritou',
  'oroi-xrisis',
  'styleguide',
  'sitemap',
  'robots',
  'icon',
  'preview',
] as const

/** Η διαδρομή ενός εγγράφου, π.χ. pathFor('services', 'lebites') -> "/ypiresies/lebites". */
export function pathFor(collection: RoutedCollection, slug: string): string {
  return `${ROUTE_PREFIX[collection]}/${slug}`
}

/** Πλήρης διεύθυνση από διαδρομή, π.χ. "https://www.vardalisgaz.gr/erga/nikaia". */
export function absoluteUrl(siteUrl: string, path: string): string {
  return `${siteUrl.replace(/\/+$/, '')}${path.startsWith('/') ? path : `/${path}`}`
}
