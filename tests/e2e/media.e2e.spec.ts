/**
 * E2E: ανέβασμα φωτογραφίας από το admin panel, όπως θα το κάνει ο χρήστης
 * (desktop). Ελέγχει όλη τη διαδρομή: φόρμα, ανέβασμα μέσω HTTP,
 * επεξεργασία με sharp, αποθήκευση, και ότι η εικόνα σερβίρεται δημόσια.
 */
import { expect, type Page, test } from '@playwright/test'
import sharp from 'sharp'

import { login } from '../helpers/login'
import { cleanupTestUser, seedTestUser, testUser } from '../helpers/seedUser'

test.describe('Πολυμέσα (admin)', () => {
  let page: Page

  test.beforeAll(async ({ browser }) => {
    await seedTestUser()
    page = await (await browser.newContext()).newPage()
    await login({ page, user: testUser })
  })

  test.afterAll(async () => {
    await cleanupTestUser()
  })

  test('ανέβασμα φωτογραφίας με alt και δημόσια πρόσβαση στο αρχείο', async ({ request }) => {
    // Φωτογραφία δοκιμής 3000x2000, φτιαγμένη επί τόπου.
    const photo = await sharp({
      create: { width: 3000, height: 2000, channels: 3, background: { r: 128, g: 182, b: 46 } },
    })
      .jpeg()
      .toBuffer()

    await page.goto('/admin/collections/media/create')
    await page.locator('input[type="file"]').setInputFiles({
      name: 'e2e-photo.jpg',
      mimeType: 'image/jpeg',
      buffer: photo,
    })
    await page.fill('#field-alt', 'Φωτογραφία δοκιμής E2E')
    await page.click('#action-save')

    // Μετά την αποθήκευση το admin πηγαίνει στη σελίδα του νέου αρχείου (/media/<id>).
    await page.waitForURL(/\/admin\/collections\/media\/\d+/)
    const id = page.url().split('/').pop()

    // Το έγγραφο διαβάζεται δημόσια (χωρίς σύνδεση) και έχει μικρύνει στα 2560 px.
    const response = await request.get(`/api/media/${id}`)
    expect(response.status()).toBe(200)
    const doc = await response.json()
    expect(doc.alt).toBe('Φωτογραφία δοκιμής E2E')
    expect(doc.width).toBe(2560)

    // Το ίδιο το αρχείο της εικόνας σερβίρεται.
    const file = await request.get(doc.url)
    expect(file.status()).toBe(200)
    expect(file.headers()['content-type']).toContain('image/')

    // Καθαρισμός: διαγραφή μέσω του API με τη σύνδεση του admin (cookies της σελίδας).
    const del = await page.request.delete(`/api/media/${id}`)
    expect(del.status()).toBe(200)
  })
})
