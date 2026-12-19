/**
 * E2E tests του admin panel (μόνο desktop).
 * Συνδέονται με ψεύτικο χρήστη στη βάση δοκιμών και ελέγχουν τις βασικές οθόνες.
 */
import { expect, type Page, test } from '@playwright/test'

import { login } from '../helpers/login'
import { cleanupTestUser, seedTestUser, testUser } from '../helpers/seedUser'

test.describe('Admin panel', () => {
  let page: Page

  // Μία σύνδεση για όλα τα tests της ομάδας (πιο γρήγορο).
  test.beforeAll(async ({ browser }) => {
    await seedTestUser()

    const context = await browser.newContext()
    page = await context.newPage()

    await login({ page, user: testUser })
  })

  test.afterAll(async () => {
    await cleanupTestUser()
  })

  test('ανοίγει το Dashboard', async () => {
    await page.goto('/admin')
    await expect(page).toHaveURL(/\/admin$/)
    await expect(page.locator('span[title="Dashboard"]').first()).toBeVisible()
  })

  test('ανοίγει η λίστα χρηστών με ελληνικό τίτλο', async () => {
    await page.goto('/admin/collections/users')
    await expect(page.locator('h1', { hasText: 'Χρήστες' }).first()).toBeVisible()
  })

  test('ανοίγει η φόρμα νέου χρήστη', async () => {
    await page.goto('/admin/collections/users/create')
    await expect(page.locator('input[name="email"]')).toBeVisible()
  })

  test('επισκέπτης χωρίς σύνδεση δεν βλέπει χρήστες μέσω API', async ({ request }) => {
    // Νέο "καθαρό" αίτημα χωρίς cookies σύνδεσης.
    const response = await request.get('/api/users')
    expect(response.status()).toBe(403)
  })
})
