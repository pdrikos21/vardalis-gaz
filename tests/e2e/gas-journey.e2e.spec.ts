/**
 * E2E: "Η διαδρομή του αερίου" (κύμα 10.2), σε desktop ΚΑΙ κινητό.
 *  - Το block σε σελίδα του Page Builder: οι 5 σταθμοί με τα κείμενά τους
 *    (του CMS ή τα έτοιμα) και το link της υπηρεσίας.
 *  - Με WebGL: η 3D σκηνή φορτώνει με την πρώτη κίνηση του επισκέπτη
 *    (όχι με το άνοιγμα) και ο τρέχων σταθμός ακολουθεί το scroll (και
 *    προς τα πίσω).
 *  - Με "μειωμένη κίνηση": καμία 3D σκηνή, μόνο το στατικό σχέδιο.
 */
import { getPayload } from 'payload'

import { STATION_DEFAULTS } from '../../src/lib/gas-journey.js'
import config from '../../src/payload.config.js'
import { resetContent, seedContent, testContent } from '../helpers/content'
import { resetSiteChrome, seedSiteChrome } from '../helpers/siteChrome'

import { expect, type Locator, type Page, test } from './fixtures'

const JOURNEY_PAGE = { title: 'Διαδρομή E2E', slug: 'diadromi-e2e' }
const OWN_TITLE = 'Ο λέβητας σας E2E'

async function seedJourneyPage() {
  const payload = await getPayload({ config })
  const service = await payload.find({
    collection: 'services',
    where: { slug: { equals: testContent.service.slug } },
    limit: 1,
  })
  await payload.create({
    collection: 'pages',
    data: {
      title: JOURNEY_PAGE.title,
      slug: JOURNEY_PAGE.slug,
      _status: 'published',
      layout: [
        {
          blockType: 'gasJourney',
          title: 'Από τον δρόμο ως το καλοριφέρ',
          levitas: { title: OWN_TITLE, service: service.docs[0]!.id },
        },
      ],
    },
  })
}

async function cleanup() {
  const payload = await getPayload({ config })
  await payload.delete({ collection: 'pages', where: { slug: { equals: JOURNEY_PAGE.slug } } })
  await resetContent()
  await resetSiteChrome()
}

/** Έχει ο browser WebGL; (Χωρίς WebGL το site δείχνει σωστά το σχέδιο.) */
async function hasWebGL(page: Page) {
  return page.evaluate(() => {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
  })
}

/** "Χάνει" το WebGL του canvas (όπως σε ένα παλιό κινητό με πολλές 3D σελίδες). */
async function loseWebGL(page: Page, canvasTestId: string) {
  await page.getByTestId(canvasTestId).evaluate((canvas: HTMLCanvasElement) => {
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  })
}

/**
 * Η πρώτη κίνηση του επισκέπτη (λίγη ρόδα του ποντικιού), μέχρι η ενότητα
 * να φτάσει στην αναμενόμενη κατάσταση. Ξαναγίνεται αν χρειαστεί: μια κίνηση
 * πριν "ζωντανέψει" η σελίδα (hydration) δεν την ακούει κανείς ακόμη.
 */
async function engageUntil(page: Page, journey: Locator, mode: 'webgl' | 'static') {
  await expect(async () => {
    await page.mouse.wheel(0, 40)
    await expect(journey).toHaveAttribute('data-mode', mode, { timeout: 4_000 })
  }).toPass({ timeout: 25_000 })
}

/** Κύλιση ώστε ο σταθμός να είναι στη μέση της οθόνης. */
async function scrollToStation(page: Page, id: string) {
  await page.getByTestId(`gas-journey-station-${id}`).evaluate((element) => {
    const rect = element.getBoundingClientRect()
    window.scrollBy(0, rect.top + rect.height / 2 - window.innerHeight / 2)
  })
}

test.describe('Η διαδρομή του αερίου', () => {
  test.beforeAll(async () => {
    await cleanup()
    await seedSiteChrome()
    await seedContent()
    await seedJourneyPage()
  })

  test.afterAll(cleanup)

  test('οι 5 σταθμοί, η 3D σκηνή και ο σταθμός που ακολουθεί το scroll', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(`/${JOURNEY_PAGE.slug}`)
    const journey = page.getByTestId('gas-journey')
    await expect(
      journey.getByRole('heading', { level: 2, name: 'Από τον δρόμο ως το καλοριφέρ' }),
    ).toBeVisible()

    // Οι σταθμοί: τα έτοιμα κείμενα και ο δικός μας τίτλος με την υπηρεσία.
    const stations = journey.getByRole('listitem')
    await expect(stations).toHaveCount(5)
    await expect(
      journey.getByRole('heading', { level: 3, name: STATION_DEFAULTS.dromos.title }),
    ).toBeAttached()
    const boiler = page.getByTestId('gas-journey-station-levitas')
    await expect(boiler.getByRole('heading', { level: 3, name: OWN_TITLE })).toBeAttached()
    await expect(boiler.getByRole('link', { name: testContent.service.title })).toHaveAttribute(
      'href',
      new RegExp(`${testContent.service.slug}$`),
    )

    // Η 3D σκηνή (αν ο browser έχει WebGL), αλλιώς το στατικό σχέδιο.
    const webgl = await hasWebGL(page)
    await journey.scrollIntoViewIfNeeded()
    await engageUntil(page, journey, webgl ? 'webgl' : 'static')

    // Ο τρέχων σταθμός ακολουθεί το scroll, και προς τα πίσω.
    await scrollToStation(page, 'levitas')
    await expect(journey).toHaveAttribute('data-active', '3')
    await scrollToStation(page, 'thermansi')
    await expect(journey).toHaveAttribute('data-active', '4')
    await scrollToStation(page, 'metritis')
    await expect(journey).toHaveAttribute('data-active', '1')

    // Το link του σταθμού οδηγεί στην υπηρεσία.
    await scrollToStation(page, 'levitas')
    await boiler.getByRole('link', { name: testContent.service.title }).click()
    await expect(page).toHaveURL(new RegExp(`${testContent.service.slug}$`))
    expect(errors).toEqual([])
  })

  test('χάνεται το WebGL: πίσω στο στατικό σχέδιο, χωρίς σφάλμα', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(`/${JOURNEY_PAGE.slug}`)
    test.skip(!(await hasWebGL(page)), 'Ο browser των tests δεν έχει WebGL.')
    const journey = page.getByTestId('gas-journey')
    await journey.scrollIntoViewIfNeeded()
    await engageUntil(page, journey, 'webgl')
    await loseWebGL(page, 'gas-journey-canvas')
    await expect(journey).toHaveAttribute('data-mode', 'static')
    await expect(page.getByTestId('gas-journey-diagram')).toBeVisible()
    // Ο σταθμός ακολουθεί ακόμη το scroll.
    await scrollToStation(page, 'levitas')
    await expect(journey).toHaveAttribute('data-active', '3')
    expect(errors).toEqual([])
  })

  test('οδηγός σχεδίασης 3D: κρυφή σελίδα με τις δύο 3D ενότητες', async ({ page }) => {
    await page.goto('/styleguide/3d')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Οδηγός σχεδίασης: 3D' }),
    ).toBeVisible()
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    const journey = page.getByTestId('gas-journey')
    await expect(journey).toBeAttached()
    await expect(page.getByTestId('savings-calculator')).toBeAttached()
    // Χωρίς καμία κίνηση του επισκέπτη, η 3D σκηνή ΔΕΝ κατεβαίνει.
    await page.waitForTimeout(1500)
    await expect(journey).toHaveAttribute('data-mode', 'static')
    // Με την πρώτη κίνηση, κατεβαίνει (αν ο browser έχει WebGL).
    const webgl = await hasWebGL(page)
    await engageUntil(page, journey, webgl ? 'webgl' : 'static')
  })

  test('μειωμένη κίνηση: μόνο το στατικό σχέδιο, χωρίς 3D', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(`/${JOURNEY_PAGE.slug}`)
    const journey = page.getByTestId('gas-journey')
    await journey.scrollIntoViewIfNeeded()
    await scrollToStation(page, 'solinoseis')
    await expect(journey).toHaveAttribute('data-active', '2')
    await expect(page.getByTestId('gas-journey-diagram')).toBeVisible()
    // Δίνουμε χρόνο: η σκηνή ΔΕΝ πρέπει να φορτώσει.
    await page.waitForTimeout(1500)
    await expect(journey).toHaveAttribute('data-mode', 'static')
  })
})
