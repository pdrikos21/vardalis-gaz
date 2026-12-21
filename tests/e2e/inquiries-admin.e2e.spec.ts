/**
 * E2E: τα αιτήματα στο admin (μόνο desktop).
 *  - Στην αρχική του admin, το πλαίσιο "Νέα αιτήματα" με το πιο πρόσφατο,
 *    τηλέφωνο για κλήση και link στη λίστα με μόνο τα νέα.
 *  - Εξαγωγή σε CSV για τον συνδεδεμένο χρήστη, 401 για τον επισκέπτη.
 */
import { expect, type Page, test } from '@playwright/test'
import { getPayload } from 'payload'

import config from '../../src/payload.config.js'
import { login } from '../helpers/login'
import { cleanupTestUser, seedTestUser, testUser } from '../helpers/seedUser'

const inquiry = {
  name: 'Πελάτης Dashboard E2E',
  phone: '690 765 4321',
  message: 'Θέλω προσφορά για λέβητα συμπύκνωσης.',
}

async function resetInquiry() {
  const payload = await getPayload({ config })
  await payload.delete({ collection: 'inquiries', where: { name: { equals: inquiry.name } } })
}

test.describe('Αιτήματα στο admin', () => {
  let page: Page

  test.beforeAll(async ({ browser }) => {
    await seedTestUser()
    await resetInquiry()
    const payload = await getPayload({ config })
    await payload.create({
      collection: 'inquiries',
      data: { ...inquiry, kind: 'quote', status: 'new' },
    })
    page = await (await browser.newContext()).newPage()
    await login({ page, user: testUser })
  })

  test.afterAll(async () => {
    await resetInquiry()
    await cleanupTestUser()
  })

  test('πλαίσιο "Νέα αιτήματα" στην αρχική του admin', async () => {
    await page.goto('/admin')
    const box = page.getByTestId('inquiries-dashboard')
    await expect(box.getByRole('heading', { name: /νέ(ο|α) αίτημα/ })).toBeVisible()
    await expect(box.getByRole('link', { name: inquiry.name })).toHaveAttribute(
      'href',
      /\/admin\/collections\/inquiries\/\d+$/,
    )
    await expect(box.getByRole('link', { name: inquiry.phone })).toHaveAttribute(
      'href',
      'tel:6907654321',
    )
    await expect(box).toContainText('μόλις τώρα')

    await box.getByRole('link', { name: 'Όλα τα νέα αιτήματα' }).click()
    await expect(page).toHaveURL(/\/admin\/collections\/inquiries\?where/)
    await expect(page.getByRole('link', { name: inquiry.name }).first()).toBeVisible()
  })

  test('εξαγωγή σε CSV: μόνο για συνδεδεμένους', async ({ request }) => {
    const response = await page.request.get('/api/inquiries/export')
    expect(response.status()).toBe(200)
    expect(response.headers()['content-disposition']).toMatch(/aitimata-.*\.csv/)
    expect(await response.text()).toContain(`"${inquiry.name}"`)

    // Επισκέπτης χωρίς σύνδεση (νέο αίτημα, χωρίς cookies).
    expect((await request.get('/api/inquiries/export')).status()).toBe(401)
  })
})
