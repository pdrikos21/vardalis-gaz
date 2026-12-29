/**
 * E2E: το footer του site και τα δομημένα δεδομένα για τη Google, με
 * δεδομένα από το CMS. Τρέχει σε desktop ΚΑΙ σε κινητό.
 */
import { expect, test } from './fixtures'

import { resetSiteChrome, seedSiteChrome, testChrome } from '../helpers/siteChrome'

test.describe('Footer', () => {
  test.beforeAll(async () => {
    await seedSiteChrome()
  })

  test.afterAll(async () => {
    await resetSiteChrome()
  })

  test('επικοινωνία: κλήση, email, διεύθυνση, οδηγίες στον χάρτη', async ({ page }) => {
    await page.goto('/')
    const footer = page.getByRole('contentinfo')

    await expect(footer.getByRole('link', { name: testChrome.phone })).toHaveAttribute(
      'href',
      'tel:+302101234567',
    )
    await expect(footer.getByRole('link', { name: testChrome.email })).toHaveAttribute(
      'href',
      `mailto:${testChrome.email}`,
    )
    await expect(footer.locator('address')).toContainText('Θηβών 100')
    const map = footer.getByRole('link', { name: 'Οδηγίες στον χάρτη' })
    await expect(map).toHaveAttribute('target', '_blank')
    await expect(footer.getByRole('link', { name: /Βλάβες 24\/7/ })).toBeVisible()
  })

  test('η υπογραφή του δημιουργού ανοίγει το portfolio του σε νέα καρτέλα', async ({ page }) => {
    await page.goto('/')
    const footer = page.getByRole('contentinfo')

    await expect(footer).toContainText('Designed by Panagiotis Drikos')
    const credit = footer.getByRole('link', { name: /Panagiotis Drikos/ })
    await expect(credit).toHaveAttribute('href', 'https://pdrikos21.github.io/')
    await expect(credit).toHaveAttribute('target', '_blank')
    await expect(credit).toHaveAttribute('rel', /noopener/)
  })

  test('ωράριο σε φυσικά ελληνικά και στοιχεία εταιρείας', async ({ page }) => {
    await page.goto('/')
    const footer = page.getByRole('contentinfo')

    await expect(footer.getByText('Δευτέρα έως Παρασκευή')).toBeVisible()
    await expect(footer.getByText('08:00 - 17:00')).toBeVisible()
    // exact: αλλιώς ταιριάζει και η σημείωση "Αργίες: κλειστά".
    await expect(footer.getByText('Κλειστά', { exact: true })).toBeVisible()
    await expect(footer.getByText(`ΑΦΜ ${testChrome.vatNumber}`)).toBeVisible()
    await expect(footer.getByRole('link', { name: 'Facebook' })).toHaveAttribute('rel', /noopener/)
  })

  test('στήλες συνδέσμων από το Μενού του CMS', async ({ page }) => {
    await page.goto('/')
    const links = page.getByRole('navigation', { name: 'Σύνδεσμοι footer' })
    await expect(links.getByRole('heading', { name: 'Εταιρεία' })).toBeVisible()
    await expect(links.getByRole('link', { name: 'Έργα' })).toHaveAttribute('href', '/erga')

    // Τίποτα δεν βγαίνει έξω από την οθόνη (μεγάλα email, νομικά στοιχεία).
    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    )
    expect(overflows).toBe(false)
  })

  test('δομημένα δεδομένα schema.org για τη Google', async ({ page }) => {
    await page.goto('/')
    const json = await page.locator('script[type="application/ld+json"]').first().textContent()
    const data = JSON.parse(json ?? '{}')

    expect(data['@type']).toContain('Plumber')
    expect(data.telephone).toBe('+302101234567')
    expect(data.vatID).toBe(`EL${testChrome.vatNumber}`)
    expect(data.address.postalCode).toBe('18450')
    expect(data.openingHoursSpecification).toHaveLength(2)
    expect(data.contactPoint.telephone).toBe('+306901234567')
  })
})
