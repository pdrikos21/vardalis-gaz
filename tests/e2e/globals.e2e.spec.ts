/**
 * E2E: ρυθμίσεις του site από το admin panel (desktop).
 * Ελέγχει ότι τα globals εμφανίζονται στο dashboard και ότι μια αλλαγή
 * από τη φόρμα αποθηκεύεται και διαβάζεται δημόσια από το API.
 */
import { expect, type Page, test } from '@playwright/test'

import { login } from '../helpers/login'
import { cleanupTestUser, seedTestUser, testUser } from '../helpers/seedUser'

test.describe('Ρυθμίσεις (admin)', () => {
  let page: Page

  test.beforeAll(async ({ browser }) => {
    await seedTestUser()
    page = await (await browser.newContext()).newPage()
    await login({ page, user: testUser })
  })

  test.afterAll(async () => {
    await cleanupTestUser()
  })

  test('οι ρυθμίσεις εμφανίζονται στο dashboard', async () => {
    await page.goto('/admin')
    for (const label of ['Ρυθμίσεις site', 'Επικοινωνία & ωράριο', 'Μενού']) {
      await expect(page.getByText(label, { exact: true }).first()).toBeVisible()
    }
  })

  test('οι φόρμες Επικοινωνίας και Μενού ανοίγουν με τις καρτέλες τους', async () => {
    await page.goto('/admin/globals/contact')
    for (const tab of ['Τηλέφωνα & email', 'Διεύθυνση', 'Ωράριο', 'Social']) {
      await expect(page.getByRole('button', { name: tab }).first()).toBeVisible()
    }
    // Στην καρτέλα Ωράριο υπάρχει το κουμπί προσθήκης γραμμής ωραρίου.
    await page.getByRole('button', { name: 'Ωράριο' }).first().click()
    await expect(page.getByText('Ωράριο λειτουργίας').first()).toBeVisible()

    await page.goto('/admin/globals/navigation')
    await expect(page.getByRole('button', { name: 'Κύριο μενού' }).first()).toBeVisible()
    await expect(page.getByText('Κουμπί δράσης').first()).toBeVisible()
  })

  test('αλλαγή συνθήματος από τη φόρμα των ρυθμίσεων', async ({ request }) => {
    await page.goto('/admin/globals/site-settings')
    await page.fill('#field-tagline', 'Σύνθημα E2E')
    await page.click('#action-save')
    await expect(page.getByText(/successfully|επιτυχ/i).first()).toBeVisible()

    // Δημόσια ανάγνωση (χωρίς σύνδεση): το request του test δεν έχει cookies.
    const response = await request.get('/api/globals/site-settings')
    expect(response.status()).toBe(200)
    expect((await response.json()).tagline).toBe('Σύνθημα E2E')

    // Επαναφορά της προεπιλογής, με τη σύνδεση του admin.
    const reset = await page.request.post('/api/globals/site-settings', {
      data: { tagline: 'Energy solutions' },
    })
    expect(reset.status()).toBe(200)
  })
})
