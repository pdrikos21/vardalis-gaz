/**
 * E2E tests του δημόσιου website. Τρέχουν σε desktop ΚΑΙ σε κινητό.
 */
import { expect, test } from './fixtures'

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

test.describe('Οδηγός σχεδίασης (/styleguide)', () => {
  test('φορτώνει, είναι κρυφός από τις μηχανές αναζήτησης και χωρά στην οθόνη', async ({
    page,
  }) => {
    await page.goto('/styleguide')

    await expect(page).toHaveTitle(/Οδηγός σχεδίασης/)
    // noindex: δεν εμφανίζεται σε μηχανές αναζήτησης.
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    // Ένας πραγματικός τίτλος h1 (τα δείγματα τυπογραφίας είναι aria-hidden).
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)

    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    )
    expect(overflows).toBe(false)
  })

  test('τα κουμπιά δείχνουν εμφανές focus από το πληκτρολόγιο', async ({ page }) => {
    await page.goto('/styleguide')

    // Tab μέχρι να βρεθεί το πρώτο κουμπί (όπως θα έκανε ένας χρήστης πληκτρολογίου).
    let isButton = false
    for (let i = 0; i < 40 && !isButton; i++) {
      await page.keyboard.press('Tab')
      isButton = await page.evaluate(
        () => document.activeElement?.getAttribute('data-ui') === 'button',
      )
    }
    expect(isButton).toBe(true)

    // Περίγραμμα focus: συμπαγές, 3px (styles.css, :focus-visible, κύμα 9.14).
    const outline = await page.evaluate(() => {
      const style = getComputedStyle(document.activeElement as Element)
      return `${style.outlineStyle} ${style.outlineWidth}`
    })
    expect(outline).toBe('solid 3px')
  })

  test('το πεδίο με σφάλμα ανακοινώνει το μήνυμά του', async ({ page }) => {
    await page.goto('/styleguide')

    const phone = page.getByRole('textbox', { name: 'Τηλέφωνο' })
    await expect(phone).toHaveAttribute('aria-invalid', 'true')
    await expect(phone).toHaveAccessibleDescription(/10 ψηφία/)
    // Τα προαιρετικά πεδία το λένε στην ετικέτα τους.
    await expect(page.getByRole('textbox', { name: /Email \(προαιρετικό\)/ })).toBeVisible()
  })
})
