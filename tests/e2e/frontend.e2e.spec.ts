/**
 * E2E tests του δημόσιου website. Τρέχουν σε desktop ΚΑΙ σε κινητό.
 */
import { expect, test } from '@playwright/test'

test.describe('Δημόσιο website', () => {
  test('η αρχική φορτώνει με σωστό τίτλο και ελληνική γλώσσα', async ({ page }) => {
    await page.goto('/')

    await expect(page).toHaveTitle(/Vardalis Gaz/)
    // lang="el": απαραίτητο για αναγνώστες οθόνης και SEO.
    await expect(page.locator('html')).toHaveAttribute('lang', 'el')
    // Υπάρχει ακριβώς ένα κύριο heading.
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('h1')).toBeVisible()
  })

  test('δεν υπάρχει οριζόντιο scroll (σημαντικό στο κινητό)', async ({ page }) => {
    await page.goto('/')

    // Αν κάποιο στοιχείο είναι φαρδύτερο από την οθόνη, η σελίδα "ξεχειλίζει" στο πλάι.
    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    )
    expect(overflows).toBe(false)
  })
})
