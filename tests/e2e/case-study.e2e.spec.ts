/**
 * E2E του κύματος 9.14: η σελίδα έργου ως case study. Βασικά στοιχεία,
 * πρόβλημα / λύση / αποτέλεσμα, τεχνικό σχέδιο με σημεία, φάσεις, gallery
 * με φίλτρα και lightbox, μετρήσεις, η αξιολόγηση του έργου, "παρόμοια
 * προσφορά". Σε desktop ΚΑΙ κινητό.
 */
import { expect, test } from './fixtures'

import { resetContent, seedContent, testContent } from '../helpers/content'
import { resetSiteChrome, seedSiteChrome } from '../helpers/siteChrome'
import { reset914, seed914, test914 } from '../helpers/wave914'

const path = `/erga/${testContent.project.slug}`
const { caseStudy } = test914

test.describe('Case study έργου', () => {
  test.beforeAll(async () => {
    await seedSiteChrome()
    await seedContent()
    await seed914()
  })

  test.afterAll(async () => {
    await reset914()
    await resetContent()
    await resetSiteChrome()
  })

  test('βασικά στοιχεία και οι ενότητες του case study', async ({ page }) => {
    await page.goto(path)
    await expect(
      page.getByRole('heading', { level: 1, name: testContent.project.title }),
    ).toBeVisible()
    await expect(page.getByText(caseStudy.overview)).toBeVisible()
    const facts = page.locator('header dl')
    await expect(facts).toContainText('12 ημέρες')
    await expect(facts).toContainText('240 m²')
    await expect(facts).toContainText(testContent.project.area)

    for (const [heading, text] of [
      ['Το πρόβλημα', caseStudy.challenge],
      ['Η τεχνική λύση', caseStudy.solution],
      ['Το αποτέλεσμα', caseStudy.results],
    ] as const) {
      await expect(page.getByRole('heading', { name: heading })).toBeVisible()
      await expect(page.getByText(text)).toBeVisible()
    }

    // Φάσεις των εργασιών, με τη σειρά.
    const phases = page.getByRole('region', { name: 'Οι εργασίες' }).getByRole('listitem')
    await expect(phases).toHaveCount(caseStudy.phases.length)
    await expect(phases.first()).toContainText('01')
    await expect(phases.first()).toContainText('2 ημέρες')

    // Μετρήσεις: ο όρος (dt) και η τιμή (dd), με την πηγή.
    const metrics = page.getByRole('region', { name: 'Τα αποτελέσματα σε αριθμούς' })
    await expect(metrics.getByRole('term').first()).toHaveText(caseStudy.metrics[0]!.label)
    await expect(metrics.getByRole('definition').first()).toContainText('38')
    await expect(metrics).toContainText('Πηγή: Λογαριασμοί E2E')

    // Η αξιολόγηση που συνδέθηκε με το έργο.
    await expect(page.getByRole('region', { name: 'Τι είπε ο πελάτης' })).toContainText(
      test914.testimonials[0]!.quote,
    )

    // Παρόμοια προσφορά: με την υπηρεσία του έργου στη φόρμα.
    await expect(page.getByRole('link', { name: 'Ζητήστε παρόμοια προσφορά' })).toHaveAttribute(
      'href',
      `/epikoinonia?eidos=prosfora&ypiresia=${testContent.service.slug}`,
    )
  })

  test('τεχνικό σχέδιο: τα αριθμημένα σημεία ανοίγουν εξήγηση', async ({ page }) => {
    await page.goto(path)
    const section = page.getByRole('region', { name: 'Το τεχνικό σχέδιο' })
    await expect(section.getByRole('img', { name: testContent.diagramAlt })).toBeVisible()
    const point = section.getByRole('button', { name: test914.diagramPoints[0]!.title })
    await point.click()
    await expect(
      section.getByRole('group', { name: test914.diagramPoints[0]!.title }),
    ).toContainText(test914.diagramPoints[0]!.text)
  })

  test('gallery: φίλτρα ανά φάση και lightbox που κλείνει με Esc', async ({ page }) => {
    await page.goto(path)
    const section = page.getByRole('region', { name: 'Φωτογραφίες' })
    const photos = section.locator('ul > li')
    await expect(photos).toHaveCount(3)

    const after = section.getByRole('button', { name: 'Μετά', exact: true })
    await after.click()
    await expect(after).toHaveAttribute('aria-pressed', 'true')
    await expect(photos).toHaveCount(1)
    await expect(photos.first()).toContainText('Μετά E2E')
    await section.getByRole('button', { name: 'Όλες' }).click()
    await expect(photos).toHaveCount(3)

    // Lightbox: ανοίγει στη φωτογραφία που πατήθηκε, κλείνει με Esc.
    const open = section.getByRole('button', { name: /Μεγέθυνση: Φωτογραφία πριν E2E/ })
    await open.click()
    const lightbox = page.locator('.yarl__root')
    await expect(lightbox).toBeVisible()
    await expect(lightbox.getByRole('button', { name: 'Κλείσιμο' })).toBeVisible()
    await expect(lightbox).toContainText('Πριν E2E')
    await page.keyboard.press('Escape')
    await expect(lightbox).toBeHidden()
    await expect(open).toBeFocused()
  })
})
