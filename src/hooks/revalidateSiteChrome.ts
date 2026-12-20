/**
 * Hook των globals Ρυθμίσεις site, Επικοινωνία και Μενού: μετά από κάθε
 * αποθήκευση ακυρώνει την cache του header/footer (lib/get-site-chrome.ts),
 * ώστε η αλλαγή να φαίνεται ΑΜΕΣΩΣ στο site.
 *
 * Εκτός Next.js (π.χ. Payload CLI, integration tests) η cache δεν υπάρχει και
 * το revalidateTag πετά σφάλμα: τότε απλώς δεν κάνει τίποτα.
 */
import { revalidateTag } from 'next/cache'
import type { GlobalAfterChangeHook } from 'payload'

import { SITE_CHROME_TAG } from '../lib/site-chrome'

export const revalidateSiteChrome: GlobalAfterChangeHook = ({ doc, req }) => {
  try {
    // expire: 0 = η επόμενη επίσκεψη διαβάζει ΑΜΕΣΩΣ τα νέα δεδομένα
    // (όχι "πρώτα τα παλιά και μετά ανανέωση στο παρασκήνιο").
    revalidateTag(SITE_CHROME_TAG, { expire: 0 })
  } catch {
    req.payload.logger.debug('[site-chrome] Εκτός Next.js: δεν υπάρχει cache να ακυρωθεί.')
  }
  return doc
}
