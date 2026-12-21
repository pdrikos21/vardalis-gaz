/**
 * /sitemap.xml: όλες οι δημόσιες σελίδες για τις μηχανές αναζήτησης.
 * Δημιουργείται σε κάθε αίτημα από το CMS, οπότε μια νέα υπηρεσία ή ένα
 * νέο έργο εμφανίζεται αμέσως. Αν η βάση δεν απαντά, δίνει τις σταθερές
 * σελίδες (αρχική, υπηρεσίες, έργα).
 */
import type { MetadataRoute } from 'next'

import { env } from '@/lib/env'
import { listSitemapDocs } from '@/lib/get-content'
import { getSiteChrome } from '@/lib/get-site-chrome'
import { buildSitemap, type SitemapDoc } from '@/lib/sitemap'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let docs: SitemapDoc[] = []
  try {
    docs = await listSitemapDocs((await getSiteChrome()).homePageId)
  } catch (error) {
    console.error('[sitemap] Το CMS δεν απάντησε, μόνο οι σταθερές σελίδες.', error)
  }
  return buildSitemap(env.SITE_URL, docs)
}
