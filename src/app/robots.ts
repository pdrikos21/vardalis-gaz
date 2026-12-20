/**
 * /robots.txt: τι επιτρέπεται να διαβάσουν οι μηχανές αναζήτησης.
 * Διαβάζει το ALLOW_INDEXING σε κάθε αίτημα (όχι στο build), ώστε το ίδιο
 * Docker image να είναι κλειστό στη Google στον δοκιμαστικό server και
 * ανοιχτό στο τελικό site, μόνο με μια ρύθμιση.
 */
import type { MetadataRoute } from 'next'

import { env } from '@/lib/env'
import { buildRobots } from '@/lib/sitemap'

export const dynamic = 'force-dynamic'

export default function robots(): MetadataRoute.Robots {
  return buildRobots({ allowIndexing: env.ALLOW_INDEXING, siteUrl: env.SITE_URL })
}
