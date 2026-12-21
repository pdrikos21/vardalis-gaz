/**
 * Ανάγνωση των κοινών στοιχείων κάθε σελίδας (header, footer) από το CMS.
 *
 * - Σε production τα δεδομένα μένουν στην cache του Next.js: η βάση δεν
 *   ρωτιέται σε κάθε επίσκεψη. Όταν κάποιος αποθηκεύσει ένα από τα τρία
 *   globals, το hook revalidateSiteChrome ακυρώνει την cache και η επόμενη
 *   επίσκεψη βλέπει αμέσως την αλλαγή. Το ίδιο και όταν αλλάξει μια σελίδα,
 *   υπηρεσία, κατηγορία, έργο ή εικόνα (π.χ. το slug μιας υπηρεσίας του
 *   μενού: lib/content-cache.ts). Για ασφάλεια ανανεώνεται και μόνη της
 *   κάθε 10 λεπτά.
 * - Σε ανάπτυξη (pnpm dev, E2E tests) διαβάζονται κάθε φορά από τη βάση, ώστε
 *   μια αλλαγή να φαίνεται αμέσως.
 * - Οι σελίδες αποδίδονται σε κάθε αίτημα (connection()), όχι στο build: έτσι
 *   το build (π.χ. στο Docker) δεν χρειάζεται βάση δεδομένων.
 * - Αν η βάση δεν απαντά, το site ΔΕΝ πέφτει: δείχνει τα βασικά (DEFAULT_CHROME).
 */
import config from '@payload-config'
import { unstable_cache } from 'next/cache'
import { connection } from 'next/server'
import { getPayload } from 'payload'
import { cache } from 'react'

import { DEFAULT_CHROME, SITE_CHROME_TAG, toSiteChrome, type SiteChrome } from './site-chrome'

/** Διαβάζει τα τρία globals με τα δικαιώματα ΕΠΙΣΚΕΠΤΗ (όχι διαχειριστή). */
async function load(): Promise<SiteChrome> {
  const payload = await getPayload({ config })
  // overrideAccess: false = ό,τι βλέπει ένας ανώνυμος επισκέπτης. Έτσι ένα
  // link μενού προς μη δημοσιευμένη υπηρεσία δεν εμφανίζεται.
  const read = { overrideAccess: false, draft: false } as const
  const [settings, contact, navigation] = await Promise.all([
    payload.findGlobal({ slug: 'site-settings', depth: 1, ...read }),
    payload.findGlobal({ slug: 'contact', depth: 0, ...read }),
    payload.findGlobal({ slug: 'navigation', depth: 1, ...read }),
  ])
  return toSiteChrome({ settings, contact, navigation })
}

const loadCached = unstable_cache(load, [SITE_CHROME_TAG], {
  tags: [SITE_CHROME_TAG],
  revalidate: 600,
})

/**
 * Τα στοιχεία header/footer. Το cache() του React εξασφαλίζει μία ανάγνωση
 * ανά αίτημα, όσα components κι αν τα ζητήσουν.
 */
export const getSiteChrome = cache(async (): Promise<SiteChrome> => {
  // Απόδοση σε κάθε αίτημα: δεν τρέχει στο build (εκεί δεν υπάρχει βάση).
  await connection()
  try {
    return process.env.NODE_ENV === 'production' ? await loadCached() : await load()
  } catch (error) {
    console.error('[site-chrome] Το CMS δεν απάντησε, εμφανίζονται τα βασικά.', error)
    return DEFAULT_CHROME
  }
})
