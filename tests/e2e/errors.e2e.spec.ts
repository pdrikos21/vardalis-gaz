/**
 * E2E: κεντρική καταγραφή σφαλμάτων (κύμα 7.3, desktop).
 *  - Ένα σφάλμα JavaScript στον browser του επισκέπτη φτάνει στη συλλογή
 *    "Σφάλματα", με τη σελίδα του.
 *  - Ό,τι μπλοκάρει το Content-Security-Policy αναφέρεται κι αυτό.
 *  - Ο Διαχειριστής βλέπει το πλαίσιο "Σφάλματα" στην αρχική του admin.
 */
import { expect, NO_A11Y, type Page, test } from './fixtures'
import { getPayload } from 'payload'

import config from '../../src/payload.config.js'
import { login } from '../helpers/login'
import { cleanupTestUser, seedTestUser, testUser } from '../helpers/seedUser'

const BROWSER_ERROR = 'E2E σφάλμα στον browser'
const BLOCKED = 'https://e2e-mplokarismeno.test'

/** Οι καταγραφές με μήνυμα που περιέχει το κείμενο. */
async function logged(text: string) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'error-logs',
    where: { message: { like: text } },
    overrideAccess: true,
  })
  return docs
}

async function cleanup() {
  const payload = await getPayload({ config })
  for (const text of [BROWSER_ERROR, 'e2e-mplokarismeno']) {
    await payload.delete({ collection: 'error-logs', where: { message: { like: text } } })
  }
}

/** Περιμένει να "ζωντανέψει" η σελίδα (το React έχει αναλάβει). */
async function open(page: Page, path: string) {
  await page.goto(path)
  await page.waitForLoadState('networkidle')
}

test.describe('Καταγραφή σφαλμάτων', () => {
  test.beforeAll(cleanup)
  test.afterAll(cleanup)

  test('σφάλμα JavaScript στον browser: στη συλλογή "Σφάλματα"', async ({ page }) => {
    await open(page, '/erga')
    await page.evaluate((message) => {
      setTimeout(() => {
        throw new Error(message)
      })
    }, BROWSER_ERROR)
    await expect.poll(async () => (await logged(BROWSER_ERROR)).length).toBe(1)
    const [doc] = await logged(BROWSER_ERROR)
    expect(doc).toMatchObject({ source: 'browser', path: '/erga', count: 1, resolved: false })
  })

  // Η σελίδα μένει σκόπιμα με ένα ξένο iframe χωρίς τίτλο.
  test('ό,τι μπλοκάρει το CSP αναφέρεται', { tag: NO_A11Y }, async ({ page }) => {
    await open(page, '/ypiresies')
    await page.evaluate((src) => {
      const frame = document.createElement('iframe')
      frame.src = `${src}/selida`
      document.body.append(frame)
    }, BLOCKED)
    await expect.poll(async () => (await logged('e2e-mplokarismeno')).length).toBe(1)
    const [doc] = await logged('e2e-mplokarismeno')
    expect(doc).toMatchObject({
      source: 'csp',
      message: `frame-src: ${BLOCKED}`,
      path: '/ypiresies',
    })
  })

  test.describe('στο admin', () => {
    test.beforeAll(seedTestUser)
    test.afterAll(cleanupTestUser)

    test('ο Διαχειριστής βλέπει το πλαίσιο "Σφάλματα"', async ({ page }) => {
      await login({ page, user: testUser })
      await page.goto('/admin')
      const box = page.getByTestId('errors-dashboard')
      await expect(box.getByRole('heading', { name: /Σφάλματα: \d+ ανοιχτά/ })).toBeVisible()
      await expect(box.getByRole('link', { name: BROWSER_ERROR })).toHaveAttribute(
        'href',
        /\/admin\/collections\/error-logs\/\d+$/,
      )
      await box.getByRole('link', { name: 'Όλα τα ανοιχτά σφάλματα' }).click()
      await expect(page).toHaveURL(/\/admin\/collections\/error-logs\?where/)
    })
  })
})
