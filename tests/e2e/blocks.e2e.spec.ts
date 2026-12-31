/**
 * E2E: τα blocks του κύματος 4.2 σε πραγματικό browser (desktop ΚΑΙ κινητό):
 * slider "Πριν και μετά" (ποντίκι/δάχτυλο και πληκτρολόγιο), κάρτες έργων,
 * λογότυπα προμηθευτών, συχνές ερωτήσεις (με δομημένα δεδομένα) και
 * χρονολόγιο.
 */
import { expect, type Page, test } from './fixtures'

import { resetBlocks, seedBlocks, testBlocks } from '../helpers/builder'
import { testContent } from '../helpers/content'
import { resetSiteChrome, seedSiteChrome } from '../helpers/siteChrome'

const { page: blocksPage, suppliers, hidden, faq, timeline } = testBlocks
const path = `/${blocksPage.slug}`

async function noHorizontalScroll(page: Page) {
  const overflows = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  )
  expect(overflows).toBe(false)
}

test.describe('Blocks: έργα, προμηθευτές, ερωτήσεις, χρονολόγιο', () => {
  test.beforeAll(async () => {
    await seedSiteChrome()
    await seedBlocks()
  })

  test.afterAll(async () => {
    await resetBlocks()
    await resetSiteChrome()
  })

  test('όλα τα blocks εμφανίζονται, χωρίς οριζόντια κύλιση', async ({ page }) => {
    await page.goto(path)
    const main = page.getByRole('main')
    await expect(page.getByRole('heading', { level: 1, name: blocksPage.title })).toBeVisible()

    // Τι χρειάζεστε; (κύμα 9.12): μία κάρτα ανά κατηγορία, με εικονίδιο,
    // σύνδεσμο προς την κατηγορία και την περιγραφή της.
    const cards = main.getByRole('region', { name: 'Τι χρειάζεστε;' })
    await expect(cards.getByRole('article')).toHaveCount(2)
    await expect(cards.getByRole('link', { name: testContent.category.title })).toHaveAttribute(
      'href',
      `/katigories/${testContent.category.slug}`,
    )
    await expect(cards.locator('svg[data-icon="radiator"], svg[data-icon="boiler"]')).toHaveCount(2)
    await expect(cards.getByText(/^Λέβητες, θερμοσίφωνες και καλοριφέρ/)).toBeVisible()

    // Πριν και μετά: slider και σύνδεσμος προς το έργο.
    await expect(main.getByRole('slider', { name: 'Σύγκριση πριν και μετά' })).toBeAttached()
    await expect(
      main.getByRole('link', { name: testContent.project.title }).first(),
    ).toHaveAttribute('href', `/erga/${testContent.project.slug}`)

    // Έργα: η κάρτα του έργου δοκιμής.
    await expect(main.getByRole('heading', { name: 'Πρόσφατα έργα' })).toBeVisible()

    // Χρονολόγιο: οι σταθμοί με τη σειρά τους.
    const steps = main.getByRole('list').filter({ hasText: timeline[0]!.title })
    await expect(steps.getByRole('listitem')).toHaveCount(timeline.length)
    await expect(steps.getByRole('listitem').first()).toContainText(timeline[0]!.year)

    // Προμηθευτές: μόνο οι ορατοί. Με website: σύνδεσμος σε νέα καρτέλα.
    const supplier = main.getByRole('link', { name: suppliers[0]!.name })
    await expect(supplier).toHaveAttribute('href', suppliers[0]!.website!)
    await expect(supplier).toHaveAttribute('target', '_blank')
    await expect(main.getByRole('img', { name: suppliers[1]!.name })).toBeVisible()
    await expect(main.getByText(hidden)).toHaveCount(0)
    await expect(main.getByRole('img', { name: hidden })).toHaveCount(0)

    await noHorizontalScroll(page)
  })

  test('slider: πληκτρολόγιο και ποντίκι/δάχτυλο', async ({ page }) => {
    await page.goto(path)
    const slider = page.getByRole('slider', { name: 'Σύγκριση πριν και μετά' })
    const before = page.getByTestId('before-layer')
    await expect(slider).toHaveValue('50')

    // Πληκτρολόγιο: Home/End και βέλη.
    await slider.focus()
    await page.keyboard.press('End')
    await expect(slider).toHaveValue('100')
    await page.keyboard.press('Home')
    await expect(slider).toHaveValue('0')
    await page.keyboard.press('ArrowRight')
    await expect(slider).toHaveValue('1')
    // Ο browser γράφει το 0 ως "0px": δεχόμαστε και τα δύο.
    await expect(before).toHaveAttribute('style', /inset\(0(px)? 99% 0(px)? 0(px)?\)/)

    // Πάτημα στο 1/4 της φωτογραφίας: η λαβή πηγαίνει εκεί.
    const frame = before.locator('..')
    await frame.scrollIntoViewIfNeeded()
    const box = await frame.boundingBox()
    if (!box) throw new Error('Δεν βρέθηκε η φωτογραφία του slider.')
    await page.mouse.click(box.x + box.width * 0.25, box.y + box.height / 2)
    await expect(slider).toHaveValue('25')
    await expect(before).toHaveAttribute('style', /inset\(0(px)? 75% 0(px)? 0(px)?\)/)
  })

  test('συχνές ερωτήσεις: ανοίγουν με πάτημα, ΕΝΑ FAQPage για τη Google', async ({ page }) => {
    await page.goto(path)
    const answer = page.getByText('Μία φορά τον χρόνο, πριν τον χειμώνα.')
    await expect(answer).toBeHidden()
    await page.getByText(faq[0]!.question).click()
    await expect(answer).toBeVisible()
    // Η δεύτερη παράγραφος της απάντησης.
    await expect(page.getByText('Η συντήρηση περιλαμβάνει και μέτρηση καυσαερίων.')).toBeVisible()

    const scripts = await page.locator('script[type="application/ld+json"]').allTextContents()
    const faqPages = scripts.map((text) => JSON.parse(text)).filter((d) => d['@type'] === 'FAQPage')
    expect(faqPages).toHaveLength(1)
    expect(faqPages[0].mainEntity.map((q: { name: string }) => q.name)).toEqual(
      faq.map((item) => item.question),
    )
  })

  test('σελίδα έργου: "Πριν και μετά" με slider', async ({ page }) => {
    await page.goto(`/erga/${testContent.project.slug}`)
    await expect(page.getByRole('heading', { name: 'Πριν και μετά' })).toBeVisible()
    await expect(page.getByRole('slider', { name: 'Σύγκριση πριν και μετά' })).toBeAttached()
    await noHorizontalScroll(page)
  })
})
