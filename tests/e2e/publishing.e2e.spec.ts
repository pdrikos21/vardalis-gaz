/**
 * E2E: δημοσίευση από το admin panel (desktop). Ελέγχει ότι οι φόρμες
 * έχουν πρόχειρο/δημοσίευση και SEO, και ότι ένα redirect που φτιάχνεται
 * από τη φόρμα αποθηκεύεται κανονικοποιημένο.
 */
import { expect, type Page, test } from '@playwright/test'

import { login } from '../helpers/login'
import { cleanupTestUser, seedTestUser, testUser } from '../helpers/seedUser'

test.describe('Δημοσίευση (admin)', () => {
  let page: Page

  test.beforeAll(async ({ browser }) => {
    await seedTestUser()
    page = await (await browser.newContext()).newPage()
    await login({ page, user: testUser })
  })

  test.afterAll(async () => {
    await cleanupTestUser()
  })

  test('η φόρμα υπηρεσίας έχει πρόχειρο, δημοσίευση και SEO', async () => {
    await page.goto('/admin/collections/services/create')
    // Με autosave τα πρόχειρα σώζονται μόνα τους: φαίνεται μόνο το "Publish".
    await expect(page.locator('#action-save')).toHaveText(/Publish/)
    // Τα πεδία του SEO plugin (components από το importMap).
    await expect(page.locator('#field-meta__title')).toBeVisible()
    await expect(page.locator('#field-meta__description')).toBeVisible()
    // Αυτόματη συμπλήρωση για τίτλο, περιγραφή και εικόνα.
    await expect(page.getByRole('button', { name: 'Auto-generate' })).toHaveCount(3)
  })

  test('νέο redirect από τη φόρμα, με επικολλημένο παλιό URL', async () => {
    await page.goto('/admin')
    await expect(page.getByText('Ανακατευθύνσεις', { exact: true }).first()).toBeVisible()

    await page.goto('/admin/collections/redirects/create')
    await page.fill('#field-from', 'https://www.palio-site.gr/epikoinonia.html')
    await page.fill('#field-to__url', '/epikoinonia')
    await page.click('#action-save')
    await page.waitForURL(/\/admin\/collections\/redirects\/\d+/)
    const id = page.url().split('/').pop()

    const response = await page.request.get(`/api/redirects/${id}`)
    expect((await response.json()).from).toBe('/epikoinonia.html')

    const del = await page.request.delete(`/api/redirects/${id}`)
    expect(del.status()).toBe(200)
  })
})
