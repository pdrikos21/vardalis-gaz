/**
 * E2E: προσβασιμότητα (axe, WCAG 2.2 AA) σε ΟΛΕΣ τις δημόσιες σελίδες και
 * στις καταστάσεις τους (κύμα 7.4), σε desktop ΚΑΙ κινητό.
 *
 * Το fixture (tests/e2e/fixtures.ts) ελέγχει ήδη τη σελίδα στο τέλος κάθε
 * test. Εδώ ελέγχουμε και όσα δεν είναι "τέλος" κάποιου test: κάθε σελίδα
 * με περιεχόμενο, το ανοιχτό μενού, τη φόρμα με λάθη και κάθε βήμα του
 * οδηγού "Τι χρειάζομαι;".
 */
import { expect, type Page, test } from './fixtures'

import { expectAccessible } from '../helpers/a11y'
import { resetContent, seedContent, testContent } from '../helpers/content'
import { resetSiteChrome, seedSiteChrome } from '../helpers/siteChrome'
import { resetWizard, seedWizard } from '../helpers/wizard'

/** Όλες οι δημόσιες σελίδες, με περιεχόμενο δοκιμής. */
const PAGES = [
  '/',
  '/ypiresies',
  `/katigories/${testContent.category.slug}`,
  `/ypiresies/${testContent.service.slug}`,
  '/erga',
  `/erga/${testContent.project.slug}`,
  '/epikoinonia',
  '/ti-xreiazomai',
  '/politiki-aporritou',
  '/oroi-xrisis',
  // Η σελίδα 404.
  '/den-yparxei-e2e',
]

/** Το κουμπί-απάντηση του οδηγού (σύνδεσμος) με αυτό το κείμενο. */
const answer = (page: Page, label: string) =>
  page.getByRole('main').getByRole('link', { name: new RegExp(`^${label}`) })

test.describe('Προσβασιμότητα (axe)', () => {
  test.beforeAll(async () => {
    await seedSiteChrome()
    await seedContent()
    await seedWizard()
  })

  test.afterAll(async () => {
    await resetWizard()
    await resetContent()
    await resetSiteChrome()
  })

  test('όλες οι δημόσιες σελίδες', async ({ page }, testInfo) => {
    for (const path of PAGES) {
      await page.goto(path)
      await expect(page.locator('h1')).toBeVisible()
      await expectAccessible(page, {}, testInfo)
    }
  })

  test('ανοιχτό μενού: υπομενού (desktop) ή μενού κινητού', async ({
    page,
    isMobile,
  }, testInfo) => {
    await page.goto('/')
    if (isMobile) {
      await page.getByRole('button', { name: 'Μενού' }).click()
      await expect(page.locator('#mobile-menu')).toBeVisible()
      await expectAccessible(page, { label: 'ανοιχτό μενού κινητού' }, testInfo)
    } else {
      const nav = page.getByRole('navigation', { name: 'Κύριο μενού' })
      await nav.getByRole('button', { name: 'Υπομενού: Υπηρεσίες' }).click()
      await expect(nav.getByRole('link', { name: 'Συντήρηση λέβητα' })).toBeVisible()
      await expectAccessible(page, { label: 'ανοιχτό υπομενού' }, testInfo)
    }
  })

  test('φόρμα: βλάβη (γραμμή 24/7) και λάθη στα πεδία', async ({ page }, testInfo) => {
    await page.goto('/epikoinonia')
    await page.getByText('Βλάβη ή επισκευή').click()
    await expect(page.getByTestId('inquiry-emergency')).toBeVisible()
    await expectAccessible(page, { label: 'βλάβη' }, testInfo)

    await page.getByRole('textbox', { name: 'Τηλέφωνο' }).fill('123')
    await page.getByRole('button', { name: 'Αποστολή' }).click()
    await expect(page.getByRole('main').getByRole('alert')).toBeVisible()
    await expectAccessible(page, { label: 'λάθη στα πεδία' }, testInfo)
  })

  test('οδηγός: κάθε βήμα, το αποτέλεσμα και "Μυρίζει αέριο"', async ({ page }, testInfo) => {
    await page.goto('/ti-xreiazomai')
    await answer(page, 'Θέλω φυσικό αέριο').click()
    await expect(page).toHaveURL(/odigos=aerio$/)
    await expectAccessible(page, { label: 'βήμα 2' }, testInfo)

    await answer(page, 'Όχι').click()
    await expect(page).toHaveURL(/odigos=aerio\.oxi$/)
    await expectAccessible(page, { label: 'βήμα 3' }, testInfo)

    await answer(page, 'Μονοκατοικία').click()
    await expect(page.getByTestId('wizard-result')).toBeVisible()
    await expectAccessible(page, { label: 'αποτέλεσμα' }, testInfo)

    await page.goto('/ti-xreiazomai')
    await answer(page, 'Μυρίζει αέριο').click()
    await expect(page.getByTestId('wizard-result')).toBeVisible()
    await expectAccessible(page, { label: 'Μυρίζει αέριο' }, testInfo)
  })
})
