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

  test('οι γραμματοσειρές φορτώνουν ΜΟΝΟ από τον δικό μας server', async ({ page, baseURL }) => {
    // Καταγραφή κάθε αιτήματος της σελίδας: κανένα δεν πρέπει να πάει σε τρίτους
    // (π.χ. Google Fonts), για ταχύτητα και GDPR.
    const hosts = new Set<string>()
    page.on('request', (request) => hosts.add(new URL(request.url()).host))
    await page.goto('/')

    const families = await page.evaluate(async () => {
      await document.fonts.ready
      return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family)
    })
    expect(families.join(' ')).toMatch(/commissioner/i)
    expect([...hosts]).toEqual([new URL(baseURL!).host])

    // Ο τίτλος έχει τις πεπλατυσμένες απολήξεις (άξονας FLAR) της ταυτότητας.
    const axes = await page
      .locator('h1')
      .evaluate((h1) => getComputedStyle(h1).fontVariationSettings)
    expect(axes).toContain('"FLAR" 100')
  })
})
