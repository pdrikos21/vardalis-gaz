/**
 * E2E: διαχείριση περιεχομένου από το admin panel (desktop).
 * Ελέγχει ότι οι νέες συλλογές εμφανίζονται στο μενού, ότι μια κατηγορία
 * δημιουργείται από τη φόρμα και ότι το slug φτιάχνεται αυτόματα σε greeklish.
 */
import { expect, type Page, test } from '@playwright/test'

import { login } from '../helpers/login'
import { cleanupTestUser, seedTestUser, testUser } from '../helpers/seedUser'

test.describe('Περιεχόμενο (admin)', () => {
  let page: Page

  test.beforeAll(async ({ browser }) => {
    await seedTestUser()
    page = await (await browser.newContext()).newPage()
    await login({ page, user: testUser })
  })

  test.afterAll(async () => {
    await cleanupTestUser()
  })

  test('οι συλλογές περιεχομένου εμφανίζονται στο dashboard', async () => {
    await page.goto('/admin')
    for (const label of ['Υπηρεσίες', 'Κατηγορίες υπηρεσιών', 'Έργα', 'Προμηθευτές']) {
      await expect(page.getByText(label, { exact: true }).first()).toBeVisible()
    }
  })

  test('νέα κατηγορία με αυτόματο slug σε greeklish', async () => {
    await page.goto('/admin/collections/service-categories/create')
    await page.fill('#field-title', 'Ηλιακοί Θερμοσίφωνες E2E')
    await page.click('#action-save')

    // Μετά την αποθήκευση το admin πηγαίνει στη σελίδα της νέας κατηγορίας.
    await page.waitForURL(/\/admin\/collections\/service-categories\/\d+/)
    const id = page.url().split('/').pop()

    // Ανάγνωση της νέας κατηγορίας μέσω του API: το slug φτιάχτηκε αυτόματα.
    const response = await page.request.get(`/api/service-categories/${id}`)
    expect(response.status()).toBe(200)
    expect((await response.json()).slug).toBe('iliakoi-thermosifones-e2e')

    // Καθαρισμός με τη σύνδεση του admin.
    const del = await page.request.delete(`/api/service-categories/${id}`)
    expect(del.status()).toBe(200)
  })
})
