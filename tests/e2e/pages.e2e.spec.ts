/**
 * E2E: οι σελίδες του site με περιεχόμενο από το CMS (υπηρεσίες,
 * κατηγορίες, έργα), το SEO τους, οι ανακατευθύνσεις, η σελίδα 404, το
 * sitemap.xml και το robots.txt. Τρέχει σε desktop ΚΑΙ σε κινητό.
 */
import { expect, type Page, test } from './fixtures'

import { renameService, resetContent, seedContent, testContent } from '../helpers/content'
import { resetSiteChrome, seedSiteChrome } from '../helpers/siteChrome'

const { category, subcategory, service, sibling, draft, project } = testContent
const servicePath = `/ypiresies/${service.slug}`
const projectPath = `/erga/${project.slug}`

/** Το περιεχόμενο κάθε <script type="application/ld+json"> της σελίδας. */
async function jsonLd(page: Page): Promise<Array<Record<string, unknown>>> {
  const scripts = await page.locator('script[type="application/ld+json"]').allTextContents()
  return scripts.map((text) => JSON.parse(text))
}

async function noHorizontalScroll(page: Page) {
  const overflows = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  )
  expect(overflows).toBe(false)
}

test.describe('Σελίδες περιεχομένου', () => {
  test.beforeAll(async () => {
    await seedSiteChrome()
    await seedContent()
  })

  test.afterAll(async () => {
    await resetContent()
    await resetSiteChrome()
  })

  test('Υπηρεσίες: ανά κύρια κατηγορία, χωρίς τα πρόχειρα', async ({ page }) => {
    await page.goto('/ypiresies')
    await expect(page.getByRole('heading', { level: 1, name: 'Υπηρεσίες' })).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: category.title })).toBeVisible()
    await expect(page.getByRole('link', { name: service.title })).toHaveAttribute(
      'href',
      servicePath,
    )
    await expect(page.getByText(draft.title)).toHaveCount(0)
    await expect(page.getByText(/2 υπηρεσίες σε 1 κατηγορία/)).toBeVisible()
    await noHorizontalScroll(page)
  })

  test('υπηρεσία: διαδρομή, κείμενο, σχετικά έργα, SEO και schema.org', async ({ page }) => {
    await page.goto(servicePath)
    await expect(page).toHaveTitle(`${service.title} | Vardalis Gaz`)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      new RegExp(`${servicePath}$`),
    )
    // Πριν το τελικό site: καμία σελίδα στη Google.
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)

    const crumbs = page.getByRole('navigation', { name: 'Διαδρομή' })
    await expect(crumbs.getByRole('link', { name: category.title })).toHaveAttribute(
      'href',
      `/katigories/${category.slug}`,
    )
    await expect(crumbs.getByText(service.title)).toHaveAttribute('aria-current', 'page')

    // Ένας μόνο h1: ο τίτλος "H1" του editor έγινε h2.
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.getByRole('heading', { level: 2, name: 'Τι περιλαμβάνει' })).toBeVisible()
    await expect(page.getByRole('link', { name: project.title })).toBeVisible()
    await expect(page.getByRole('link', { name: sibling.title })).toBeVisible()

    const types = (await jsonLd(page)).map((data) => data['@type'])
    expect(types).toContain('Service')
    expect(types).toContain('BreadcrumbList')
    await noHorizontalScroll(page)
  })

  test('κατηγορία: υποκατηγορίες και υπηρεσίες', async ({ page }) => {
    await page.goto(`/katigories/${category.slug}`)
    await expect(page.getByRole('heading', { level: 1, name: category.title })).toBeVisible()
    await expect(page.getByRole('link', { name: subcategory.title })).toBeVisible()
    await expect(page.getByRole('link', { name: service.title })).toBeVisible()
    // Το /katigories δεν έχει δική του σελίδα: πηγαίνει στις Υπηρεσίες.
    await page.goto('/katigories')
    await expect(page).toHaveURL(/\/ypiresies$/)
  })

  test('Έργα: λίστα και φίλτρο ανά υπηρεσία', async ({ page }) => {
    await page.goto('/erga')
    await expect(page.getByRole('link', { name: project.title })).toBeVisible()

    const filters = page.getByRole('navigation', { name: 'Φίλτρο έργων ανά υπηρεσία' })
    await expect(filters.getByRole('link', { name: 'Όλα' })).toHaveAttribute('aria-current', 'page')
    await filters.getByRole('link', { name: sibling.title }).click()
    await expect(page).toHaveURL(new RegExp(`ypiresia=${sibling.slug}`))
    await expect(filters.getByRole('link', { name: sibling.title })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(page.getByRole('link', { name: project.title })).toBeVisible()
    // Η φιλτραρισμένη λίστα δεν είναι ξεχωριστή σελίδα για τη Google. Έλεγχος
    // με φόρτωμα από την αρχή, όπως τη διαβάζει η Google (όχι μετά από
    // πλοήγηση μέσα στο site, όπου το <head> ενημερώνεται σταδιακά).
    await page.goto(page.url())
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/erga$/)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await noHorizontalScroll(page)
  })

  test('έργο: στοιχεία, πριν/μετά, gallery', async ({ page }) => {
    await page.goto(projectPath)
    await expect(page.getByRole('heading', { level: 1, name: project.title })).toBeVisible()
    await expect(page.getByText(project.area, { exact: true })).toBeVisible()
    await expect(page.getByText('Μάρτιος 2026')).toBeVisible()
    await expect(page.getByRole('link', { name: service.title }).first()).toHaveAttribute(
      'href',
      servicePath,
    )
    await expect(page.getByText('Πριν', { exact: true })).toBeVisible()
    await expect(page.getByText(project.caption)).toBeVisible()
    await noHorizontalScroll(page)
  })

  test('πρόχειρο ή άγνωστη διεύθυνση: σελίδα 404 με κωδικό 404', async ({ page }) => {
    const response = await page.goto(`/ypiresies/${draft.slug}`)
    expect(response?.status()).toBe(404)
    await expect(page.getByRole('heading', { name: 'Αυτή η σελίδα δεν βρέθηκε' })).toBeVisible()

    const unknown = await page.goto('/den-yparxei-e2e')
    expect(unknown?.status()).toBe(404)
    await expect(page.getByRole('link', { name: 'Αρχική σελίδα' })).toBeVisible()
  })

  test('παλιό URL από τις Ανακατευθύνσεις: μόνιμη ανακατεύθυνση', async ({ page }) => {
    const response = await page.request.get(testContent.redirectFrom, { maxRedirects: 0 })
    expect(response.status()).toBe(308)
    expect(response.headers().location).toBe(servicePath)

    await page.goto(testContent.redirectFrom)
    await expect(page).toHaveURL(new RegExp(`${servicePath}$`))
  })

  test('ελληνικό παλιό URL με τελική κάθετο (όπως του παλιού site): στη νέα σελίδα', async ({
    page,
  }) => {
    // Ο browser στέλνει τα ελληνικά κωδικοποιημένα (%CF%80...) και το παλιό
    // WordPress είχε "/" στο τέλος: και τα δύο πρέπει να δουλεύουν.
    const response = await page.goto(encodeURI(`${testContent.greekRedirectFrom}/`))
    expect(response?.status()).toBe(200)
    await expect(page).toHaveURL(new RegExp(`${servicePath}$`))
  })

  test('sitemap.xml και robots.txt', async ({ page }) => {
    const sitemap = await (await page.request.get('/sitemap.xml')).text()
    expect(sitemap).toContain(servicePath)
    expect(sitemap).toContain(projectPath)
    expect(sitemap).not.toContain(draft.slug)

    const robots = await (await page.request.get('/robots.txt')).text()
    expect(robots).toMatch(/Disallow: \/\s*$/m)
  })
})

test.describe('Αλλαγή slug', () => {
  const renamed = `${service.slug}-neo`

  test.beforeAll(async () => {
    await seedContent()
  })

  test.afterAll(async () => {
    await resetContent()
  })

  test('το παλιό URL οδηγεί αυτόματα στη νέα διεύθυνση', async ({ page, isMobile }) => {
    test.skip(isMobile, 'Ένας έλεγχος αρκεί (δεν αφορά την οθόνη).')
    await renameService(service.slug, renamed)

    const response = await page.request.get(servicePath, { maxRedirects: 0 })
    expect(response.status()).toBe(308)
    expect(response.headers().location).toBe(`/ypiresies/${renamed}`)
  })
})
