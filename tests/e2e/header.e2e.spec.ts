/**
 * E2E: το header του site, με δεδομένα από το CMS (μενού, τηλέφωνα, ωράριο,
 * ανακοίνωση). Τρέχει σε desktop ΚΑΙ σε κινητό.
 *
 * Το ρολόι του browser "παγώνει" σε συγκεκριμένη στιγμή (page.clock), ώστε
 * το "Ανοιχτά τώρα" να βγαίνει ίδιο σε κάθε εκτέλεση, όποια ώρα κι αν τρέξει.
 */
import { expect, test } from './fixtures'

import { resetSiteChrome, seedSiteChrome, testChrome } from '../helpers/siteChrome'

/** Δευτέρα 21/12/2026, 10:00 ώρα Ελλάδας: ανοιχτά (ωράριο 08:00-17:00). */
const MONDAY_MORNING = new Date('2026-12-21T10:00:00+02:00')
/** Κυριακή 20/12/2026, 18:00: κλειστά, ανοίγουμε αύριο στις 08:00. */
const SUNDAY_EVENING = new Date('2026-12-20T18:00:00+02:00')

test.describe('Header', () => {
  test.beforeAll(async () => {
    await seedSiteChrome()
  })

  test.afterAll(async () => {
    await resetSiteChrome()
  })

  test('ανακοίνωση, ωράριο και γραμμή βλαβών σε κάθε σελίδα', async ({ page, isMobile }) => {
    await page.clock.setFixedTime(MONDAY_MORNING)
    await page.goto('/')

    await expect(page.getByRole('link', { name: testChrome.announcement })).toBeVisible()
    await expect(page.getByText('Ανοιχτά τώρα')).toBeVisible()
    // Η λεπτομέρεια ("έως 17:00") χωρά μόνο σε μεγαλύτερες οθόνες.
    await expect(page.getByText(', έως 17:00')).toBeVisible({ visible: !isMobile })

    const emergency = page.getByRole('link', { name: /Βλάβες 24\/7/ }).first()
    await expect(emergency).toHaveAttribute('href', 'tel:+306901234567')

    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    )
    expect(overflows).toBe(false)
  })

  test('εκτός ωραρίου: "Κλειστά"', async ({ page }) => {
    await page.clock.setFixedTime(SUNDAY_EVENING)
    await page.goto('/')
    await expect(page.getByText('Κλειστά', { exact: true })).toBeVisible()
  })

  test('ο σύνδεσμος παράκαμψης είναι ο πρώτος στο Tab', async ({ page }) => {
    await page.goto('/')
    await page.keyboard.press('Tab')
    const skip = page.getByRole('link', { name: 'Μετάβαση στο περιεχόμενο' })
    await expect(skip).toBeFocused()
    await expect(skip).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(page.locator('main')).toBeFocused()
  })

  test('desktop: κανένα στοιχείο του header σε δεύτερη γραμμή (κύμα 9.11)', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Το πλήρες μενού είναι μόνο για μεγάλες οθόνες.')
    for (const width of [1024, 1280, 1363, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/')
      const bar = page.locator('header.sticky')
      // Η κύρια μπάρα κρατά το ύψος της (80 px) και τίποτα δεν "σπάει".
      expect((await bar.boundingBox())?.height).toBeLessThanOrEqual(81)
      for (const item of await bar.locator('a:visible, button:visible').all()) {
        const box = await item.boundingBox()
        expect(box?.height, `${width}px: ${await item.innerText()}`).toBeLessThanOrEqual(56)
      }
      const overflows = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      )
      expect(overflows).toBe(false)
    }
  })

  test('desktop: μενού με υπομενού (κλικ, Esc)', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Μόνο σε μεγάλη οθόνη (στο κινητό είναι το μενού "Μενού").')
    await page.goto('/')

    const nav = page.getByRole('navigation', { name: 'Κύριο μενού' })
    await expect(nav.getByRole('link', { name: 'Έργα' })).toBeVisible()
    await expect(page.getByRole('link', { name: testChrome.cta })).toBeVisible()
    // Το τηλέφωνο υπάρχει και στο footer: ψάχνουμε μόνο μέσα στο header.
    const banner = page.getByRole('banner')
    await expect(banner.getByRole('link', { name: testChrome.phone })).toHaveAttribute(
      'href',
      'tel:+302101234567',
    )

    const toggle = nav.getByRole('button', { name: 'Υπομενού: Υπηρεσίες' })
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(nav.getByRole('link', { name: 'Συντήρηση λέβητα' })).toBeVisible()

    // Esc: κλείνει και το focus γυρνά στο κουμπί.
    await page.keyboard.press('Escape')
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await expect(nav.getByRole('link', { name: 'Συντήρηση λέβητα' })).toBeHidden()
    await expect(toggle).toBeFocused()
  })

  test('κινητό: κουμπί "Μενού" (άνοιγμα, Esc, κλήση με ένα πάτημα)', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Μόνο σε κινητό.')
    await page.goto('/')

    // Κλήση με ένα πάτημα, χωρίς να ανοίξει το μενού.
    await expect(page.getByRole('link', { name: `Κλήση ${testChrome.phone}` })).toHaveAttribute(
      'href',
      'tel:+302101234567',
    )

    const menuButton = page.getByRole('button', { name: 'Μενού' })
    await expect(menuButton).toHaveAttribute('aria-expanded', 'false')
    await menuButton.click()

    const closeButton = page.getByRole('button', { name: 'Κλείσιμο' })
    await expect(closeButton).toHaveAttribute('aria-expanded', 'true')
    const panel = page.locator('#mobile-menu')
    await expect(panel.getByRole('link', { name: 'Φυσικό αέριο' })).toBeVisible()
    await expect(panel.getByRole('link', { name: testChrome.cta })).toBeVisible()
    await expect(panel.getByRole('link', { name: /Βλάβες 24\/7/ })).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await expect(menuButton).toBeFocused()
  })
})
