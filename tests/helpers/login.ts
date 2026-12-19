/**
 * Login στο admin panel μέσα από την πραγματική φόρμα σύνδεσης.
 * Οι διευθύνσεις είναι σχετικές: το Playwright προσθέτει το baseURL.
 */
import type { Page } from '@playwright/test'
import { expect } from '@playwright/test'

export interface LoginOptions {
  page: Page
  user: {
    email: string
    password: string
  }
}

export async function login({ page, user }: LoginOptions): Promise<void> {
  await page.goto('/admin/login')

  await page.fill('#field-email', user.email)
  await page.fill('#field-password', user.password)
  await page.click('button[type="submit"]')

  // Μετά το login το Payload πηγαίνει στο Dashboard.
  await page.waitForURL('**/admin')
  await expect(page.locator('span[title="Dashboard"]').first()).toBeVisible()
}
