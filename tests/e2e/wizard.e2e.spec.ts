/**
 * E2E: ο οδηγός "Τι χρειάζομαι;" σε πραγματικό browser (desktop ΚΑΙ κινητό).
 *  - Τρεις απαντήσεις ως το αποτέλεσμα, με την υπηρεσία του CMS, και από
 *    εκεί η αίτηση ανοίγει έτοιμη: είδος, υπηρεσία, απαντήσεις στο μήνυμα.
 *  - "Αλλαγή" μιας απάντησης και "Πίσω" του browser.
 *  - "Μυρίζει αέριο": οδηγίες ασφαλείας και τηλέφωνο, χωρίς φόρμα.
 *  - Τα blocks "Οδηγός" και "Φόρμα επικοινωνίας" σε σελίδα του Page Builder.
 */
import { expect, type Page, test } from './fixtures'

import { resetSiteChrome, seedSiteChrome, testChrome } from '../helpers/siteChrome'
import { resetWizard, seedWizard, testWizard } from '../helpers/wizard'

/** Το κουμπί-απάντηση (σύνδεσμος) με αυτό το κείμενο. */
const answer = (page: Page, label: string) =>
  page.getByRole('main').getByRole('link', { name: new RegExp(`^${label}`) })

test.describe('Οδηγός "Τι χρειάζομαι;"', () => {
  test.beforeAll(async () => {
    await seedSiteChrome()
    await seedWizard()
  })

  test.afterAll(async () => {
    await resetWizard()
    await resetSiteChrome()
  })

  test('από την πρώτη ερώτηση ως την έτοιμη αίτηση προσφοράς', async ({ page }) => {
    await page.goto('/ti-xreiazomai')
    await expect(page.getByRole('heading', { name: 'Τι σας απασχολεί;' })).toBeVisible()

    await answer(page, 'Θέλω φυσικό αέριο').click()
    const second = page.getByRole('heading', { name: 'Το κτίριο έχει ήδη φυσικό αέριο;' })
    await expect(second).toBeVisible()
    // Η εστίαση πάει στη νέα ερώτηση (αναγνώστες οθόνης, κινητό).
    await expect(second).toBeFocused()
    await expect(page).toHaveURL('/ti-xreiazomai?odigos=aerio')

    await answer(page, 'Όχι').click()
    await answer(page, 'Μονοκατοικία').click()

    const result = page.getByTestId('wizard-result')
    await expect(
      result.getByRole('heading', { name: 'Φυσικό αέριο σε μονοκατοικία', exact: true }),
    ).toBeFocused()
    // Η υπηρεσία του CMS που ταιριάζει σε αυτό το αποτέλεσμα.
    await expect(result.getByRole('link', { name: testWizard.service.title })).toBeVisible()
    await expect(page.getByTestId('wizard-trail').getByRole('listitem')).toHaveCount(3)

    await result.getByRole('link', { name: 'Ζητήστε προσφορά' }).click()
    await expect(page).toHaveURL(
      `/epikoinonia?eidos=prosfora&ypiresia=${testWizard.service.slug}&odigos=aerio.oxi.monokatoikia`,
    )
    await expect(page.getByRole('radio', { name: 'Αίτηση προσφοράς' })).toBeChecked()
    await expect(page.getByRole('combobox', { name: /^Υπηρεσία/ })).toHaveValue(
      testWizard.service.slug,
    )
    const message = page.getByRole('textbox', { name: 'Μήνυμα', exact: true })
    await expect(message).toHaveValue(/Τι σας απασχολεί; Θέλω φυσικό αέριο/)
    await expect(message).toHaveValue(/Για τι χώρο πρόκειται; Μονοκατοικία/)

    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    )
    expect(overflows).toBe(false)
  })

  test('"Αλλαγή" μιας απάντησης και "Πίσω" του browser', async ({ page }) => {
    await page.goto('/ti-xreiazomai?odigos=thermansi.neos-levitas')
    await expect(page.getByRole('heading', { name: 'Τι θέρμανση έχετε σήμερα;' })).toBeVisible()

    await page.getByRole('link', { name: 'Αλλαγή απάντησης: Τι σας απασχολεί;' }).click()
    await expect(page).toHaveURL('/ti-xreiazomai')
    await expect(page.getByRole('heading', { name: 'Τι σας απασχολεί;' })).toBeVisible()

    await page.goBack()
    await expect(page.getByRole('heading', { name: 'Τι θέρμανση έχετε σήμερα;' })).toBeVisible()
  })

  test('"Μυρίζει αέριο": οδηγίες ασφαλείας και τηλέφωνο, χωρίς φόρμα', async ({ page }) => {
    await page.goto('/ti-xreiazomai')
    const result = page.getByTestId('wizard-result')
    // Σε πολύ αργό μηχάνημα, ένα πάτημα την ίδια στιγμή που η σελίδα
    // "ζωντανεύει" (hydration) μπορεί να χαθεί: τότε ξαναπατάμε, όπως θα
    // έκανε κι ένας άνθρωπος. Αν η σελίδα έχει ήδη αλλάξει, δεν ξαναπατάμε.
    await expect(async () => {
      if (!(await result.isVisible())) {
        await answer(page, 'Μυρίζει αέριο').click({ timeout: 2_000 })
      }
      await expect(result.getByRole('heading', { name: /Μυρίζει αέριο/ })).toBeVisible({
        timeout: 3_000,
      })
    }).toPass({ timeout: 15_000 })
    await expect(result.getByRole('listitem')).toHaveCount(4)
    await expect(
      result.getByRole('link', { name: new RegExp(testChrome.emergency) }),
    ).toHaveAttribute('href', 'tel:+306901234567')
    await expect(result.getByRole('link', { name: /Ζητήστε προσφορά|Δηλώστε/ })).toHaveCount(0)
  })

  test('blocks "Οδηγός" και "Φόρμα επικοινωνίας" σε σελίδα', async ({ page }) => {
    await page.goto(`/${testWizard.page.slug}`)
    const wizard = page.getByRole('region', { name: testWizard.blockTitle })
    await expect(wizard.getByRole('heading', { name: 'Τι σας απασχολεί;' })).toBeVisible()
    await expect(wizard.getByRole('link', { name: /^Υδραυλικά/ })).toHaveAttribute(
      'href',
      '/ti-xreiazomai?odigos=ydravlika',
    )

    // Η φόρμα του block: ίδια με το /epikoinonia, με το είδος του block.
    const form = page.getByRole('region', { name: testWizard.formTitle })
    await expect(form.getByRole('radio', { name: 'Βλάβη ή επισκευή' })).toBeChecked()
    await expect(form.locator('input[name="page"]')).toHaveValue(`/${testWizard.page.slug}`)
  })
})
