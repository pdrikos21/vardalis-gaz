/**
 * sitemap.xml και robots.txt: οι οδηγίες για τις μηχανές αναζήτησης.
 *
 *  - sitemap.xml: η λίστα με ΟΛΕΣ τις δημόσιες σελίδες και πότε άλλαξαν
 *    τελευταία, ώστε η Google να τις βρίσκει (και να ξαναδιαβάζει μόνο
 *    όσες άλλαξαν).
 *  - robots.txt: τι επιτρέπεται να διαβάσουν. Μέχρι το τελικό site
 *    (ALLOW_INDEXING=true) απαγορεύει τα πάντα.
 * Καθαρές συναρτήσεις: ελέγχονται με unit tests.
 */
import type { MetadataRoute } from 'next'

import { absoluteUrl, pathFor, type RoutedCollection } from './routes'

/** Οι σταθερές σελίδες του site (χωρίς έγγραφο στο CMS). */
export const STATIC_PATHS = [
  '/',
  '/ypiresies',
  '/erga',
  '/epikoinonia',
  '/ti-xreiazomai',
  '/exoikonomisi',
  '/politiki-aporritou',
  '/oroi-xrisis',
] as const

export interface SitemapDoc {
  collection: RoutedCollection
  slug: string
  updatedAt?: string | null
}

export function buildSitemap(siteUrl: string, docs: SitemapDoc[]): MetadataRoute.Sitemap {
  const latest = docs
    .map((doc) => doc.updatedAt)
    .filter((value): value is string => Boolean(value))
    .sort()
    .at(-1)

  return [
    // Οι λίστες αλλάζουν όποτε αλλάζει κάποιο έγγραφο τους.
    ...STATIC_PATHS.map((path) => ({
      url: absoluteUrl(siteUrl, path),
      ...(latest ? { lastModified: latest } : {}),
    })),
    ...docs.map((doc) => ({
      url: absoluteUrl(siteUrl, pathFor(doc.collection, doc.slug)),
      ...(doc.updatedAt ? { lastModified: doc.updatedAt } : {}),
    })),
  ]
}

export function buildRobots({
  allowIndexing,
  siteUrl,
}: {
  allowIndexing: boolean
  siteUrl: string
}): MetadataRoute.Robots {
  if (!allowIndexing) {
    // Site υπό κατασκευή ή δοκιμαστικός server: καμία σελίδα στη Google.
    return { rules: [{ userAgent: '*', disallow: '/' }] }
  }
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Το CMS, το API και ο εσωτερικός οδηγός σχεδίασης δεν αφορούν τη Google.
        disallow: ['/admin', '/api', '/styleguide'],
      },
    ],
    sitemap: absoluteUrl(siteUrl, '/sitemap.xml'),
  }
}
