/**
 * Το "test" όλων των E2E (κύμα 7.4): το κανονικό του Playwright, με έναν
 * αυτόματο έλεγχο προσβασιμότητας στο τέλος ΚΑΘΕ test.
 *
 * Όταν ένα test τελειώσει επιτυχώς, η σελίδα του ελέγχεται με το axe στην
 * κατάσταση που την άφησε (π.χ. ανοιχτό μενού, μήνυμα επιτυχίας της
 * φόρμας, αποτέλεσμα του οδηγού). Έτσι κάθε νέο E2E ελέγχει αυτόματα και
 * την προσβασιμότητα, χωρίς να το θυμάται κανείς.
 *
 * Ελέγχονται μόνο οι δημόσιες σελίδες του site: όχι το admin (το φτιάχνει
 * το Payload), όχι τα API, όχι κενή σελίδα. Ένα test που σκόπιμα "σπάει"
 * τη σελίδα (π.χ. φυτεύει ξένο iframe) το κλείνει με την ετικέτα
 * { tag: NO_A11Y }.
 *
 * Τα αρχεία tests\e2e\*.e2e.spec.ts εισάγουν από εδώ αντί για
 * '@playwright/test'. Όλα τα υπόλοιπα (expect, Page κ.λπ.) μένουν ίδια.
 */
import { test as base } from '@playwright/test'

import { expectAccessible } from '../helpers/a11y'

export * from '@playwright/test'

/** Είναι δημόσια σελίδα του site (όχι admin, API ή κενή); */
export function isPublicPage(url: string, baseURL: string | undefined): boolean {
  if (!baseURL || !url.startsWith(baseURL)) return false
  const { pathname } = new URL(url)
  return !/^\/(admin|api|next)(\/|$)/.test(pathname)
}

/** Ετικέτα για test που σκόπιμα αφήνει τη σελίδα "χαλασμένη". */
export const NO_A11Y = '@no-a11y'

export const test = base.extend({
  // "run" (όχι "use", όπως στα παραδείγματα του Playwright): το ESLint
  // μπερδεύει το "use" με το hook use() του React.
  page: async ({ page, baseURL }, run, testInfo) => {
    await run(page)
    if (testInfo.tags.includes(NO_A11Y) || page.isClosed()) return
    // Μόνο αν το test πέτυχε: αλλιώς το πρώτο λάθος είναι αυτό που μετρά.
    if (testInfo.status !== testInfo.expectedStatus) return
    if (!isPublicPage(page.url(), baseURL)) return
    await expectAccessible(page, { label: 'τέλος του test' }, testInfo)
  },
})
