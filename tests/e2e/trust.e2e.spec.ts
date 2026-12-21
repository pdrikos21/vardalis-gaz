/**
 * E2E: τα blocks του κύματος 4.3 σε πραγματικό browser (desktop ΚΑΙ κινητό):
 * μαρτυρίες (μόνο με συγκατάθεση), ομάδα (φωτογραφία ή αρχικά), video και
 * χάρτης που φορτώνουν ΜΟΝΟ όταν τα ζητήσει ο επισκέπτης.
 */
import { expect, type Page, test } from '@playwright/test'

import { resetPeople, seedPeople, testPeople } from '../helpers/builder'
import { resetSiteChrome, seedSiteChrome } from '../helpers/siteChrome'

const { page: peoplePage, testimonials, noConsent, team, video, areas } = testPeople
const path = `/${peoplePage.slug}`

async function noHorizontalScroll(page: Page) {
  const overflows = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  )
  expect(overflows).toBe(false)
}

test.describe('Blocks: μαρτυρίες, ομάδα, video, περιοχές', () => {
  test.beforeAll(async () => {
    await seedSiteChrome()
    await seedPeople()
  })

  test.afterAll(async () => {
    await resetPeople()
    await resetSiteChrome()
  })

  test('μαρτυρίες και ομάδα', async ({ page }) => {
    await page.goto(path)
    const main = page.getByRole('main')
    await expect(page.getByRole('heading', { level: 1, name: peoplePage.title })).toBeVisible()

    // Μαρτυρίες: με τη σειρά της λίστας, και ΟΧΙ αυτή χωρίς συγκατάθεση.
    for (const item of testimonials) await expect(main.getByText(item.quote)).toBeVisible()
    await expect(main.getByText(noConsent.quote)).toHaveCount(0)

    // Ομάδα: ονόματα, ειδικότητες, και τα αρχικά όταν δεν υπάρχει φωτογραφία.
    for (const member of team) {
      await expect(main.getByRole('heading', { name: member.name })).toBeVisible()
      await expect(main.getByText(member.role)).toBeVisible()
    }
    await expect(main.getByText('ΕΒ', { exact: true })).toBeVisible()
    await noHorizontalScroll(page)
  })

  test('video: τίποτα από το YouTube μέχρι το πάτημα', async ({ page }) => {
    await page.goto(path)
    await expect(page.locator('iframe')).toHaveCount(0)
    await page.getByRole('button', { name: `Αναπαραγωγή: ${video.title}` }).click()
    const frame = page.locator(`iframe[title="${video.title}"]`)
    await expect(frame).toHaveAttribute('src', /^https:\/\/www\.youtube-nocookie\.com\/embed\//)
    // Το focus πηγαίνει στο video (πληκτρολόγιο).
    await expect(frame).toBeFocused()
  })

  test('περιοχές εξυπηρέτησης: λίστα και χάρτης μόνο με το πάτημα', async ({ page }) => {
    await page.goto(path)
    // Η ενότητα, από τον τίτλο της (οι μαρτυρίες έχουν κι αυτές περιοχές).
    const section = page.getByRole('region', { name: 'Πού εξυπηρετούμε' })
    await expect(section.getByRole('listitem')).toHaveText(areas)

    await expect(section.getByRole('link', { name: 'Άνοιγμα σε νέα καρτέλα' })).toHaveAttribute(
      'href',
      /openstreetmap\.org\/\?mlat=37\.9661&mlon=23\.6476/,
    )
    await expect(section.locator('iframe')).toHaveCount(0)
    await section.getByRole('button', { name: /Εμφάνιση χάρτη/ }).click()
    await expect(section.locator('iframe')).toHaveAttribute(
      'src',
      /openstreetmap\.org\/export\/embed\.html\?bbox=.*&marker=37\.9661,23\.6476/,
    )
    await noHorizontalScroll(page)
  })
})
