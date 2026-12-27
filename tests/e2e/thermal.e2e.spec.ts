/**
 * E2E: "Δείτε τη διαφορά" κάτω από τον υπολογιστή (κύμα 10.3), σε desktop
 * ΚΑΙ κινητό.
 *  - Με μειωμένη κίνηση: στατικό σχέδιο, οι μετρητές δείχνουν αμέσως τα
 *    σύνολα της εποχής, η γραμμή της σύγκρισης κινείται με τα πλήκτρα.
 *  - Κανονικά: η 3D σκηνή (αν ο browser έχει WebGL), οι μετρητές τρέχουν
 *    μόνοι τους και σταματούν με την "Παύση".
 *  - Το σπίτι ακολουθεί τα τετραγωνικά του υπολογισμού.
 *
 * Οι τιμές είναι οι αρχικές (lib/savings.ts, DEFAULT_SAVINGS).
 */
import { formatNumber } from '../../src/lib/format.js'
import { computeSavings, DEFAULT_INPUT, DEFAULT_SAVINGS, EURO } from '../../src/lib/savings.js'
import { seasonCosts } from '../../src/lib/thermal.js'
import { resetSiteChrome, seedSiteChrome } from '../helpers/siteChrome'

import { expect, type Page, test } from './fixtures'

const result = computeSavings(DEFAULT_INPUT, DEFAULT_SAVINGS)
const euros = (value: number) => `${formatNumber(Math.round(value))} ${EURO}`

/** Η ενότητα, αφού έρθει στην οθόνη (φορτώνει όταν πλησιάσει). */
async function house(page: Page) {
  await page.getByTestId('savings-house-slot').scrollIntoViewIfNeeded()
  const section = page.getByTestId('savings-house')
  await section.scrollIntoViewIfNeeded()
  return section
}

/** "Χάνει" το WebGL του canvas (όπως σε ένα παλιό κινητό με πολλές 3D σελίδες). */
async function loseWebGL(page: Page, canvasTestId: string) {
  await page.getByTestId(canvasTestId).evaluate((canvas: HTMLCanvasElement) => {
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  })
}

test.describe('Δείτε τη διαφορά', () => {
  test.beforeAll(async () => {
    await resetSiteChrome()
    await seedSiteChrome()
  })

  test.afterAll(resetSiteChrome)

  test('μειωμένη κίνηση: σχέδιο, σύνολα της εποχής, σύγκριση με πλήκτρα', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/exoikonomisi')
    const section = await house(page)
    await expect(section.getByRole('heading', { name: 'Δείτε τη διαφορά' })).toBeVisible()
    await expect(section).toHaveAttribute('data-mode', 'static')

    // Χειμώνας: τα σύνολα των 90 ημερών, αμέσως.
    const winter = seasonCosts(result, DEFAULT_SAVINGS, 'xeimonas')
    await expect(page.getByTestId('savings-house-day')).toHaveText('Μέρα 90 από 90')
    await expect(page.getByTestId('savings-house-oil')).toHaveText(euros(winter.oil))
    await expect(page.getByTestId('savings-house-gas')).toHaveText(euros(winter.gas))
    await expect(page.getByTestId('savings-house-saving')).toHaveText(
      euros(winter.oil - winter.gas),
    )

    // Όλος ο χρόνος: τα χρονιάτικα ποσά του υπολογιστή.
    await section.getByRole('radio', { name: /Όλος ο χρόνος/ }).check()
    await expect(page.getByTestId('savings-house-day')).toHaveText('Μέρα 365 από 365')
    await expect(page.getByTestId('savings-house-oil')).toHaveText(euros(result.oilCost))
    await expect(page.getByTestId('savings-house-gas')).toHaveText(euros(result.gasCost))

    // Η γραμμή της σύγκρισης: ένα βήμα ανά πλήκτρο.
    const split = section.getByRole('slider', { name: /Σύγκριση/ })
    await split.focus()
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')
    await expect(page.getByTestId('savings-house-view')).toHaveAttribute('data-split', '48')
    await expect(page.getByTestId('savings-house-diagram')).toHaveAttribute(
      'style',
      /inset\(0px 52% 0px 0px\)|inset\(0 52% 0 0\)/,
    )

    // Με κουμπί, οι μετρητές παίζουν από την αρχή.
    await section.getByRole('button', { name: 'Παίξτε τους μετρητές' }).click()
    await expect(section.getByRole('button', { name: 'Παύση' })).toBeVisible()
  })

  test('χάνεται το WebGL: πίσω στο στατικό σχέδιο, οι μετρητές συνεχίζουν', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto('/exoikonomisi')
    const section = await house(page)
    const webgl = await page.evaluate(() => {
      const canvas = document.createElement('canvas')
      return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
    })
    test.skip(!webgl, 'Ο browser των tests δεν έχει WebGL.')
    await expect(section).toHaveAttribute('data-mode', 'webgl', { timeout: 20_000 })
    await loseWebGL(page, 'savings-house-canvas')
    await expect(section).toHaveAttribute('data-mode', 'static')
    // Η σύγκριση δουλεύει και στο σχέδιο.
    const split = section.getByRole('slider', { name: /Σύγκριση/ })
    await split.focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByTestId('savings-house-view')).toHaveAttribute('data-split', '51')
    expect(errors).toEqual([])
  })

  test('κανονικά: 3D σκηνή, μετρητές που τρέχουν, παύση', async ({ page }) => {
    await page.goto('/exoikonomisi?ypologismos=tm-200-palios-kaki')
    const section = await house(page)
    const webgl = await page.evaluate(() => {
      const canvas = document.createElement('canvas')
      return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
    })
    await expect(section).toHaveAttribute('data-mode', webgl ? 'webgl' : 'static', {
      timeout: 20_000,
    })
    // Το σπίτι της εικόνας ακολουθεί τα τετραγωνικά.
    await expect(page.getByTestId('savings-house-area')).toHaveText(/^200\s/)

    // Οι μετρητές ξεκινούν μόνοι τους.
    const day = page.getByTestId('savings-house-day')
    await expect(day).not.toHaveText('Μέρα 0 από 90')
    await section.getByRole('button', { name: 'Παύση' }).click()
    await expect(section.getByRole('button', { name: 'Συνέχεια' })).toBeVisible()
    const paused = await day.textContent()
    await page.waitForTimeout(600)
    await expect(day).toHaveText(paused!)

    // Συνέχεια, ως το τέλος της εποχής.
    await section.getByRole('button', { name: 'Συνέχεια' }).click()
    await expect(day).toHaveText('Μέρα 90 από 90', { timeout: 15_000 })
    await expect(section.getByRole('button', { name: 'Ξανά από την αρχή' })).toBeVisible()
  })
})
