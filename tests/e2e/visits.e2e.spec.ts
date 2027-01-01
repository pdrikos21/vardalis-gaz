/**
 * E2E: μετρήσεις επισκεψιμότητας χωρίς cookies (κύμα 6.2, μόνο desktop).
 *  - Μια σελίδα που ανοίγει μετράει (και από πού ήρθε ο επισκέπτης).
 *  - Πάτημα σε τηλέφωνο και αποτέλεσμα του οδηγού μετράνε.
 *  - Κανένα cookie από τις μετρήσεις.
 *  - Ο συνδεδεμένος στο CMS ΔΕΝ μετράει, και βλέπει το πλαίσιο "Επισκέψεις".
 */
import { expect, type Page, test } from './fixtures'
import { getPayload } from 'payload'

import { athensDay, type HitType, VISITS_ENDPOINT } from '../../src/lib/visits.js'
import config from '../../src/payload.config.js'
import { login } from '../helpers/login'
import { cleanupTestUser, seedTestUser, testUser } from '../helpers/seedUser'

/** Πόσες μετρήσεις έχει σήμερα μια σελίδα (και ετικέτα, αν δοθεί). */
async function hits(type: HitType, path: string, label?: string): Promise<number> {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'visits',
    where: {
      day: { equals: athensDay(new Date()) },
      type: { equals: type },
      path: { equals: path },
      ...(label === undefined ? {} : { label: { equals: label } }),
    },
    limit: 100,
    overrideAccess: true,
  })
  return docs.reduce((sum, doc) => sum + doc.count, 0)
}

/** Περιμένει να φτάσει στον server η μέτρηση της σελίδας (απάντηση 204). */
const hitSent = (page: Page) =>
  page.waitForResponse(
    (response) => response.url().endsWith(VISITS_ENDPOINT) && response.status() === 204,
  )

test.describe('Μετρήσεις επισκεψιμότητας', () => {
  test('η προβολή σελίδας μετράει, με την προέλευση, χωρίς cookies', async ({ page }) => {
    const before = await hits('pageview', '/erga', 'google.com')
    const sent = hitSent(page)
    await page.goto('/erga', { referer: 'https://www.google.com/search?q=vardalis' })
    await sent
    await expect.poll(() => hits('pageview', '/erga', 'google.com')).toBe(before + 1)
    expect(await page.context().cookies()).toEqual([])
  })

  test('πάτημα σε τηλέφωνο και αποτέλεσμα του οδηγού', async ({ page }) => {
    // Η πρώτη μέτρηση σημαίνει ότι η σελίδα "ζωντάνεψε" (hydration).
    const sent = hitSent(page)
    await page.goto('/')
    await sent
    // Ένα τηλέφωνο στη σελίδα (τα πραγματικά έρχονται από το CMS), έξω από
    // το React. Η κλήση ακυρώνεται: ο browser δοκιμών δεν καλεί.
    await page.evaluate(() => {
      const link = document.createElement('a')
      link.href = 'tel:+30 210 000 0777'
      link.textContent = 'Κλήση δοκιμής'
      link.style.cssText = 'position:fixed;top:50%;left:50%;z-index:99;background:#fff'
      document.body.append(link)
      document.addEventListener('click', (event) => event.preventDefault())
    })
    const calls = await hits('call', '/', '+302100000777')
    await page.getByRole('link', { name: 'Κλήση δοκιμής' }).click()
    await expect.poll(() => hits('call', '/', '+302100000777')).toBe(calls + 1)

    const results = await hits('wizard', '/ti-xreiazomai', 'syntirisi')
    await page.goto('/ti-xreiazomai?odigos=thermansi.syntirisi')
    await expect(page.getByTestId('wizard-result')).toBeVisible()
    await expect.poll(() => hits('wizard', '/ti-xreiazomai', 'syntirisi')).toBe(results + 1)
  })

  test.describe('συνδεδεμένος στο CMS', () => {
    let page: Page

    test.beforeAll(async ({ browser }) => {
      await seedTestUser()
      page = await (await browser.newContext()).newPage()
      await login({ page, user: testUser })
    })

    test.afterAll(async () => {
      await cleanupTestUser()
    })

    test('δεν μετράει, και βλέπει το πλαίσιο "Επισκέψεις"', async () => {
      const before = await hits('pageview', '/ypiresies')
      const sent = hitSent(page)
      await page.goto('/ypiresies')
      await sent
      expect(await hits('pageview', '/ypiresies')).toBe(before)

      await page.goto('/admin')
      const box = page.getByTestId('visits-dashboard')
      await expect(
        box.getByRole('heading', { name: 'Επισκέψεις: τελευταίες 30 ημέρες' }),
      ).toBeVisible()
      await expect(box.getByRole('img', { name: /Προβολές σελίδων ανά ημέρα/ })).toBeVisible()
      // Οι πιο δημοφιλείς σελίδες (μορφή "/διαδρομή (αριθμός)") και η
      // προέλευση του πρώτου test. Ποιες 5 σελίδες φαίνονται εξαρτάται από
      // τα υπόλοιπα tests (που ανοίγουν κι αυτά σελίδες), άρα όχι
      // συγκεκριμένη διαδρομή.
      await expect(
        box
          .getByRole('listitem')
          .filter({ hasText: /^\s*\/\S*\s*\(\d+\)\s*$/ })
          .first(),
      ).toBeVisible()
      await expect(box.getByRole('listitem').filter({ hasText: 'google.com' })).toBeVisible()
    })
  })
})
