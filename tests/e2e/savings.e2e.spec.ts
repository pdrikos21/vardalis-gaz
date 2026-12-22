/**
 * E2E: ο υπολογιστής εξοικονόμησης (κύμα 10.1), σε desktop ΚΑΙ κινητό.
 *  - Η σελίδα /exoikonomisi: το αποτέλεσμα αλλάζει ζωντανά (πεδίο, slider,
 *    ηλικία λέβητα, τετραγωνικά με μόνωση).
 *  - Λάθος ποσό: σαφές μήνυμα, χωρίς αποτέλεσμα.
 *  - Ένας υπολογισμός ανοίγει από link (?ypologismos=...).
 *  - "Ζητήστε προσφορά": η φόρμα με τα στοιχεία στο μήνυμα.
 *  - Το block "Υπολογιστής εξοικονόμησης" σε σελίδα του Page Builder,
 *    με την υπηρεσία του block προεπιλεγμένη στη φόρμα.
 *
 * Οι τιμές είναι οι αρχικές (lib/savings.ts, DEFAULT_SAVINGS).
 */
import { getPayload } from 'payload'

import { EURO, SQUARE_METRES } from '../../src/lib/savings.js'
import config from '../../src/payload.config.js'
import { resetContent, seedContent, testContent } from '../helpers/content'
import { resetSiteChrome, seedSiteChrome } from '../helpers/siteChrome'

import { expect, type Page, test } from './fixtures'

const BLOCK_PAGE = { title: 'Μετατροπή E2E', slug: 'metatropi-e2e' }

/** Το κουμπί "Ζητήστε προσφορά" του υπολογιστή (όχι αυτό του header). */
const quoteLink = (page: Page) =>
  page.getByTestId('savings-result').getByRole('link', { name: 'Ζητήστε προσφορά' })

/** Το ποσό της εξοικονόμησης (μετά την ομαλή "κύλιση" του αριθμού). */
const amount = (page: Page) => page.getByTestId('savings-amount')

async function seedBlockPage() {
  const payload = await getPayload({ config })
  const service = await payload.find({
    collection: 'services',
    where: { slug: { equals: testContent.service.slug } },
    limit: 1,
  })
  await payload.create({
    collection: 'pages',
    data: {
      title: BLOCK_PAGE.title,
      slug: BLOCK_PAGE.slug,
      _status: 'published',
      layout: [
        {
          blockType: 'savings',
          title: 'Πόσα θα γλιτώνατε;',
          service: service.docs[0]!.id,
          tone: 'white',
        },
      ],
    },
  })
}

async function cleanup() {
  const payload = await getPayload({ config })
  await payload.delete({ collection: 'pages', where: { slug: { equals: BLOCK_PAGE.slug } } })
  await resetContent()
  await resetSiteChrome()
}

test.describe('Υπολογιστής εξοικονόμησης', () => {
  test.beforeAll(async () => {
    await cleanup()
    await seedSiteChrome()
    await seedContent()
    await seedBlockPage()
  })

  test.afterAll(cleanup)

  test('αλλάζει ζωντανά: λίτρα, slider, ηλικία λέβητα', async ({ page }) => {
    await page.goto('/exoikonomisi')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Υπολογιστής εξοικονόμησης' }),
    ).toBeVisible()
    // Αρχικά: 1200 λίτρα, λέβητας 10-20 ετών.
    await expect(amount(page)).toHaveText(`380 ${EURO}`)
    await expect(page.getByTestId('savings-payback')).toHaveText('9,1 χρόνια')

    const field = page.getByRole('textbox', { name: 'Πόσα λίτρα πετρέλαιο καίτε τον χρόνο;' })
    await field.fill('2000')
    await expect(amount(page)).toHaveText(`680 ${EURO}`)
    await expect(page.getByTestId('savings-payback')).toHaveText('5,1 χρόνια')

    // Με το πληκτρολόγιο, στο slider: ένα βήμα = 50 λίτρα.
    const slider = page.getByRole('slider', { name: /ρυθμιστικό/ })
    await slider.focus()
    await page.keyboard.press('ArrowRight')
    await expect(field).toHaveValue('2050')

    await page.getByRole('radio', { name: 'Πάνω από 20 χρόνια' }).check()
    // 2050 λίτρα με λέβητα πάνω από 20 ετών: απόσβεση μέσα στα 10 χρόνια.
    await expect(amount(page)).toHaveText(`860 ${EURO}`)
    await expect(page.getByTestId('savings-payback')).toHaveText('4,1 χρόνια')
    await expect(page.getByTestId('savings-payback-mark')).toBeVisible()
  })

  test('τετραγωνικά: εμφανίζεται η μόνωση', async ({ page }) => {
    await page.goto('/exoikonomisi')
    await expect(page.getByRole('group', { name: 'Πώς είναι η μόνωση του σπιτιού;' })).toHaveCount(
      0,
    )
    await page.getByRole('radio', { name: 'Τετραγωνικά' }).check()
    await expect(
      page.getByRole('textbox', { name: 'Πόσα τετραγωνικά είναι το σπίτι;' }),
    ).toHaveValue('100')
    // 100 τετραγωνικά, μέτρια μόνωση, λέβητας 10-20 ετών.
    await expect(amount(page)).toHaveText(`410 ${EURO}`)
    await page.getByRole('radio', { name: /^Κακή/ }).check()
    await expect(amount(page)).toHaveText(`600 ${EURO}`)
  })

  test('λάθος ποσό: μήνυμα, χωρίς αποτέλεσμα', async ({ page }) => {
    await page.goto('/exoikonomisi')
    const field = page.getByRole('textbox', { name: 'Πόσα λίτρα πετρέλαιο καίτε τον χρόνο;' })
    await field.fill('5')
    await expect(field).toHaveAttribute('aria-invalid', 'true')
    await expect(page.getByText('Γράψτε έναν αριθμό από 100 έως 10.000.')).toBeVisible()
    await expect(amount(page)).toHaveText('-')
    await expect(page.getByTestId('savings-chart')).toHaveCount(0)
  })

  test('ένας υπολογισμός ανοίγει από link, και η προσφορά έχει τα στοιχεία', async ({ page }) => {
    await page.goto('/exoikonomisi?ypologismos=tm-150-palios-kaki')
    await expect(page.getByRole('radio', { name: 'Τετραγωνικά' })).toBeChecked()
    await expect(page.getByRole('radio', { name: /^Κακή/ })).toBeChecked()
    await expect(page.getByRole('radio', { name: 'Πάνω από 20 χρόνια' })).toBeChecked()
    await expect(
      page.getByRole('textbox', { name: 'Πόσα τετραγωνικά είναι το σπίτι;' }),
    ).toHaveValue('150')

    await quoteLink(page).click()
    await expect(page).toHaveURL('/epikoinonia?eidos=prosfora&ypologismos=tm-150-palios-kaki')
    const message = page.getByRole('textbox', { name: /^Μήνυμα/ })
    await expect(message).toHaveValue(/Από τον υπολογιστή εξοικονόμησης:/)
    await expect(message).toHaveValue(new RegExp(`σπίτι 150 ${SQUARE_METRES}, μόνωση: κακή`))
    await expect(message).toHaveValue(
      new RegExp(`εκτίμηση εξοικονόμησης: περίπου \\d+ ${EURO} τον χρόνο`),
    )
    await expect(page.getByRole('radio', { name: /^Αίτηση προσφοράς/ })).toBeChecked()
  })

  test('block στον Page Builder, με την υπηρεσία του στη φόρμα', async ({ page }) => {
    await page.goto(`/${BLOCK_PAGE.slug}`)
    await expect(page.getByRole('heading', { level: 2, name: 'Πόσα θα γλιτώνατε;' })).toBeVisible()
    await expect(page.getByTestId('savings-calculator')).toBeVisible()
    await expect(amount(page)).toHaveText(`380 ${EURO}`)
    await expect(quoteLink(page)).toHaveAttribute(
      'href',
      `/epikoinonia?eidos=prosfora&ypiresia=${testContent.service.slug}&ypologismos=litra-1200-mesaios`,
    )
  })
})
