/**
 * E2E: ο Page Builder. Η αρχική στήνεται από blocks του CMS, οι σελίδες
 * ζουν στη ρίζα του site και οι αριθμοί "μετριούνται" όταν φανούν.
 * Τρέχει σε desktop ΚΑΙ σε κινητό.
 */
import { expect, type Page, test } from '@playwright/test'

import { resetBuilder, seedBuilder, testBuilder } from '../helpers/builder'
import { resetSiteChrome, seedSiteChrome } from '../helpers/siteChrome'

const { home, about, stats } = testBuilder

async function noHorizontalScroll(page: Page) {
  const overflows = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  )
  expect(overflows).toBe(false)
}

test.describe('Page Builder', () => {
  test.beforeAll(async () => {
    await seedSiteChrome()
    await seedBuilder()
  })

  test.afterAll(async () => {
    await resetBuilder()
    await resetSiteChrome()
  })

  test('αρχική από το CMS: Hero, υπηρεσίες, αριθμοί, CTA', async ({ page }) => {
    await page.goto('/')
    // Το header έχει δικό του κουμπί "Ζητήστε προσφορά": ψάχνουμε μόνο στο περιεχόμενο.
    const main = page.getByRole('main')
    await expect(page).toHaveTitle('Vardalis Gaz | Energy solutions')
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.getByRole('heading', { level: 1, name: home.heading })).toBeVisible()
    await expect(page.getByText(home.measure)).toBeVisible()
    await expect(main.getByRole('link', { name: 'Ζητήστε προσφορά' })).toHaveAttribute(
      'href',
      '/epikoinonia',
    )
    // Η γραμμή βλαβών από την Επικοινωνία (Hero με "Βλάβες 24/7").
    await expect(main.getByRole('link', { name: /Βλάβες 24\/7/ })).toBeVisible()

    await expect(page.getByRole('heading', { name: 'Ποιοι είμαστε' })).toBeVisible()
    await expect(main.getByRole('link', { name: 'Συντήρηση λέβητα E2E' })).toBeVisible()
    await expect(main.getByRole('link', { name: 'Όλες οι υπηρεσίες' })).toHaveAttribute(
      'href',
      '/ypiresies',
    )
    await expect(page.getByRole('heading', { name: testBuilder.cta })).toBeVisible()
    await noHorizontalScroll(page)
  })

  test('αριθμοί: "μετρούν" όταν φανούν και καταλήγουν στη σωστή τιμή', async ({ page }) => {
    await page.goto('/')
    const list = page.locator('ul[data-state]')
    // Κάτω από την οθόνη: περιμένουν (στο 0), μέχρι να φτάσει εκεί ο επισκέπτης.
    await expect(list).toHaveAttribute('data-state', 'waiting')
    await list.scrollIntoViewIfNeeded()
    await expect(list).toHaveAttribute('data-state', 'done')
    await expect(list).toContainText('12.500')
    await expect(list).toContainText('1500')
    await expect(list).toContainText('25+')
    for (const item of stats) await expect(list.getByText(item.label)).toBeVisible()
  })

  test('λιγότερη κίνηση (ρύθμιση συστήματος): οι αριθμοί φαίνονται αμέσως', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await expect(page.locator('ul[data-state]')).toHaveCount(0)
    await expect(page.getByText('12.500').first()).toBeAttached()
  })

  test('η αρχική σελίδα του CMS έχει μία διεύθυνση: το "/"', async ({ page }) => {
    const response = await page.request.get(`/${home.slug}`, { maxRedirects: 0 })
    expect(response.status()).toBe(308)
    expect(response.headers().location).toBe('/')

    const sitemap = await (await page.request.get('/sitemap.xml')).text()
    expect(sitemap).toContain(`/${about.slug}`)
    expect(sitemap).not.toContain(home.slug)
  })

  test('σελίδα χωρίς Hero: ο τίτλος της γίνεται h1, με διαδρομή πλοήγησης', async ({ page }) => {
    await page.goto(`/${about.slug}`)
    await expect(page).toHaveTitle(`${about.title} | Vardalis Gaz`)
    await expect(page.getByRole('heading', { level: 1, name: about.title })).toBeVisible()
    const crumbs = page.getByRole('navigation', { name: 'Διαδρομή' })
    await expect(crumbs.getByRole('link', { name: 'Αρχική' })).toHaveAttribute('href', '/')
    await expect(page.getByText(about.text)).toBeVisible()
    await noHorizontalScroll(page)
  })
})
