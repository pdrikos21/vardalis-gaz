/**
 * E2E: η φόρμα επικοινωνίας σε πραγματικό browser (desktop ΚΑΙ κινητό).
 *  - Από τη σελίδα μιας υπηρεσίας, "Ζητήστε προσφορά" ανοίγει τη φόρμα
 *    προσυμπληρωμένη. Η αποστολή δείχνει αριθμό αιτήματος, το αίτημα
 *    σώζεται στο CMS και φεύγουν τα email (εδώ: στην κονσόλα του server).
 *  - Λάθη: τα στοιχεία μένουν, η εστίαση πηγαίνει στο πρώτο λάθος πεδίο.
 *  - "Βλάβη": εμφανίζεται η γραμμή βλαβών 24/7.
 *  - Παγίδα για bots: "επιτυχία" για το bot, τίποτα στη βάση.
 */
import { expect, type Page, test } from '@playwright/test'

import { MIN_FILL_MS } from '../../src/lib/spam'
import { findInquiries, resetInquiries, seedInquiries, testInquiry } from '../helpers/inquiries'
import { resetSiteChrome, seedSiteChrome, testChrome } from '../helpers/siteChrome'

/**
 * Κανείς άνθρωπος δεν στέλνει τη φόρμα σε λιγότερο από 3 δευτερόλεπτα από
 * τη φόρτωση (προστασία από spam). Το test, που "γράφει" αστραπιαία,
 * περιμένει όσο λείπει.
 */
async function waitLikeAHuman(page: Page, loadedAt: number) {
  const remaining = loadedAt + MIN_FILL_MS + 300 - Date.now()
  if (remaining > 0) await page.waitForTimeout(remaining)
}

async function fillForm(page: Page, name: string) {
  await page.getByRole('textbox', { name: 'Ονοματεπώνυμο' }).fill(name)
  await page.getByRole('textbox', { name: 'Τηλέφωνο' }).fill(testInquiry.phone)
  await page.getByRole('textbox', { name: /^Email/ }).fill(testInquiry.email)
  await page.getByRole('textbox', { name: /^Περιοχή/ }).fill(testInquiry.area)
  await page.getByRole('textbox', { name: 'Μήνυμα', exact: true }).fill(testInquiry.message)
}

test.describe('Φόρμα επικοινωνίας', () => {
  let serviceId: number

  test.beforeAll(async () => {
    await seedSiteChrome()
    serviceId = await seedInquiries()
  })

  test.afterAll(async () => {
    await resetInquiries()
    await resetSiteChrome()
  })

  test('αίτηση προσφοράς από υπηρεσία: αριθμός αιτήματος, CMS και email', async ({
    page,
  }, testInfo) => {
    const name = `Πελάτης ${testInfo.project.name} E2E`

    await page.goto(`/ypiresies/${testInquiry.service.slug}`)
    // Το κουμπί της σελίδας (όχι του header, που έχει το ίδιο όνομα).
    await page.getByRole('main').getByRole('link', { name: 'Ζητήστε προσφορά' }).first().click()
    await expect(page).toHaveURL(`/epikoinonia?eidos=prosfora&ypiresia=${testInquiry.service.slug}`)
    const loadedAt = Date.now()

    // Προσυμπληρωμένη: είδος και υπηρεσία.
    await expect(page.getByRole('radio', { name: 'Αίτηση προσφοράς' })).toBeChecked()
    await expect(page.getByRole('combobox', { name: /^Υπηρεσία/ })).toHaveValue(
      testInquiry.service.slug,
    )

    await fillForm(page, name)
    await waitLikeAHuman(page, loadedAt)
    await page.getByRole('button', { name: 'Αποστολή' }).click()

    const success = page.getByTestId('inquiry-success')
    await expect(success).toBeVisible()
    await expect(success).toBeFocused()
    await expect(success).toContainText('Λάβαμε το αίτημά σας')
    await expect(success).toContainText(testInquiry.phone)
    await expect(success).toContainText(`Στείλαμε επιβεβαίωση στο ${testInquiry.email}`)
    const reference = (await success.getByText(/^#\d+$/).textContent()) ?? ''

    // Στο CMS: "Νέο", με την υπηρεσία, και ο αριθμός είναι αυτός που είδε ο πελάτης.
    const [doc] = await findInquiries(name)
    expect(doc).toMatchObject({ kind: 'quote', status: 'new', service: serviceId })
    expect(reference).toBe(`#${doc.id}`)

    // Τα email φεύγουν ΜΕΤΑ την απάντηση: σε λίγο, η κατάσταση γίνεται "Στάλθηκαν".
    await expect
      .poll(async () => (await findInquiries(name))[0]?.emailStatus, { timeout: 15_000 })
      .toBe('sent')

    // Στο κινητό: τίποτα δεν βγαίνει έξω από την οθόνη.
    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    )
    expect(overflows).toBe(false)
  })

  test('λάθη: τα στοιχεία μένουν και η εστίαση πάει στο πρώτο λάθος πεδίο', async ({ page }) => {
    await page.goto('/epikoinonia')
    await page.getByText('Ερώτηση', { exact: true }).click()
    await page.getByRole('textbox', { name: 'Ονοματεπώνυμο' }).fill('Μαρία E2E')
    await page.getByRole('textbox', { name: 'Τηλέφωνο' }).fill('123')
    await page.getByRole('button', { name: 'Αποστολή' }).click()

    await expect(page.getByRole('main').getByRole('alert')).toContainText(
      '2 πεδία χρειάζονται διόρθωση',
    )
    const phone = page.getByRole('textbox', { name: 'Τηλέφωνο' })
    await expect(phone).toBeFocused()
    await expect(phone).toHaveAttribute('aria-invalid', 'true')
    await expect(phone).toHaveValue('123')
    await expect(page.getByRole('textbox', { name: 'Ονοματεπώνυμο' })).toHaveValue('Μαρία E2E')
    // Και η επιλογή του είδους μένει αυτή που διάλεξε ο επισκέπτης.
    await expect(page.getByRole('radio', { name: 'Ερώτηση' })).toBeChecked()
    await expect(page.getByText('Γράψτε λίγα λόγια για το τι χρειάζεστε.')).toBeVisible()
    expect(await findInquiries('Μαρία E2E')).toHaveLength(0)
  })

  test('βλάβη: η φόρμα δείχνει αμέσως τη γραμμή βλαβών 24/7', async ({ page }) => {
    await page.goto('/epikoinonia')
    const emergency = page.getByTestId('inquiry-emergency')
    await expect(emergency).toBeHidden()

    await page.getByText('Βλάβη ή επισκευή').click()
    await expect(page.getByRole('radio', { name: 'Βλάβη ή επισκευή' })).toBeChecked()
    await expect(emergency).toBeVisible()
    await expect(emergency.getByRole('link', { name: testChrome.emergency })).toHaveAttribute(
      'href',
      'tel:+306901234567',
    )
  })

  test('παγίδα για bots: "επιτυχία" για το bot, τίποτα στη βάση', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === 'mobile', 'Αρκεί ένας έλεγχος (desktop).')
    const name = 'Bot E2E'
    await page.goto('/epikoinonia')
    const loadedAt = Date.now()
    await fillForm(page, name)
    // Το κρυφό πεδίο δεν φαίνεται, άρα το συμπληρώνουμε "σαν bot", απευθείας.
    await page.locator('#inquiry-website').evaluate((input: HTMLInputElement) => {
      input.value = 'https://spam.test'
    })
    await waitLikeAHuman(page, loadedAt)
    await page.getByRole('button', { name: 'Αποστολή' }).click()

    await expect(page.getByTestId('inquiry-success')).toBeVisible()
    expect(await findInquiries(name)).toHaveLength(0)
  })
})
