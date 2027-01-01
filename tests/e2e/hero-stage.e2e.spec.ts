/**
 * E2E του κύματος 9.14: το hero ως "σκηνή" (3D εγκατάσταση ή τεχνικό σχέδιο),
 * τα αυτόματα στατιστικά, οι αξιολογήσεις και το χρονολόγιο. Σε desktop ΚΑΙ
 * κινητό.
 *
 * Η 3D σκηνή δεν φορτώνει σε αυτοματοποιημένο browser (navigator.webdriver),
 * εκτός με ?engine=force: έτσι τα υπόλοιπα tests μένουν γρήγορα, και εδώ
 * ελέγχεται σκόπιμα (όρια τριγώνων και draw calls, εναλλακτική χωρίς WebGL).
 */
import { expect, test } from './fixtures'

import { resetContent, seedContent } from '../helpers/content'
import { resetSiteChrome, seedSiteChrome } from '../helpers/siteChrome'
import { reset914, seed914, test914 } from '../helpers/wave914'

const enginePath = `/${test914.engine.slug}`
const blueprintPath = `/${test914.blueprint.slug}`

test.describe('Hero "σκηνή", στατιστικά, αξιολογήσεις, χρονολόγιο', () => {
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

  test('3D hero: η στατική εικόνα αμέσως, τίτλος, hotspots που ανοίγουν και κλείνουν', async ({
    page,
    isMobile,
  }) => {
    await page.goto(enginePath)
    const hero = page.locator('[data-hero-stage="engine"]')
    await expect(page.getByRole('heading', { level: 1, name: test914.heading })).toBeVisible()
    const poster = hero.getByRole('img', { name: /Επιτοίχιος λέβητας αερίου/ })
    await expect(poster).toBeVisible()
    expect(
      await poster.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0),
    ).toBe(true)
    // Αυτοματοποιημένος browser: καμία 3D σκηνή, κανένα HDRI.
    await expect(hero.locator('[data-hero-engine]')).toHaveAttribute('data-hero-engine', 'poster')

    const buttons = hero.locator('[data-hotspot] button:visible')
    await expect(buttons).toHaveCount(isMobile ? 4 : 6)
    const boiler = hero.getByRole('button', { name: 'Λέβητας συμπύκνωσης' })
    await expect(boiler).toHaveAttribute('aria-expanded', 'false')
    await boiler.click()
    await expect(boiler).toHaveAttribute('aria-expanded', 'true')
    const panel = hero.getByRole('group', { name: 'Λέβητας συμπύκνωσης' })
    await expect(panel).toBeVisible()
    await expect(panel).toContainText('θερμότητα των καυσαερίων')
    // Στόχος αφής 44 x 44 px.
    const box = await boiler.boundingBox()
    expect(box?.width).toBeGreaterThanOrEqual(44)
    expect(box?.height).toBeGreaterThanOrEqual(44)
    // Esc: κλείνει, και η εστίαση μένει στο κουμπί.
    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await expect(boiler).toBeFocused()
  })

  test('3D hero: η σκηνή φορτώνει (?engine=force) με τρίγωνα και draw calls εντός ορίων', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Στο κινητό μένει σκόπιμα η στατική εικόνα.')
    test.setTimeout(150_000)
    const exr: string[] = []
    page.on('request', (request) => {
      if (request.url().endsWith('.exr')) exr.push(request.url())
    })
    await page.goto(`${enginePath}?engine=force`)
    const frame = page.locator('[data-hero-engine]')
    // Πριν από κάθε κίνηση: τίποτα δεν έχει κατέβει.
    await page.waitForTimeout(500)
    expect(exr).toHaveLength(0)
    await page.mouse.move(600, 300)
    await expect(frame).toHaveAttribute('data-hero-engine', 'live', { timeout: 120_000 })
    expect(exr).toHaveLength(1)
    const canvas = frame.locator('canvas')
    const triangles = Number(await canvas.getAttribute('data-triangles'))
    const calls = Number(await canvas.getAttribute('data-calls'))
    expect(triangles).toBeGreaterThan(20_000)
    expect(triangles).toBeLessThan(100_000)
    expect(calls).toBeGreaterThan(10)
    expect(calls).toBeLessThan(50)
  })

  test('3D hero: χωρίς WebGL2 ή με μειωμένη κίνηση μένει η στατική εικόνα', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Στο κινητό μένει σκόπιμα η στατική εικόνα.')
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        type: string,
        ...rest: unknown[]
      ) {
        return type === 'webgl2'
          ? null
          : (original as (...args: unknown[]) => unknown).call(this, type, ...rest)
      } as typeof original
    })
    await page.goto(`${enginePath}?engine=force`)
    await page.mouse.move(600, 300)
    await page.waitForTimeout(1500)
    await expect(page.locator('[data-hero-engine]')).toHaveAttribute('data-hero-engine', 'poster')
    await expect(page.locator('[data-hero-engine] img')).toBeVisible()

    const reduced = await page.context().newPage()
    await reduced.emulateMedia({ reducedMotion: 'reduce' })
    await reduced.goto(`${enginePath}?engine=force`)
    await reduced.mouse.move(600, 300)
    await reduced.waitForTimeout(1500)
    await expect(reduced.locator('[data-hero-engine]')).toHaveAttribute(
      'data-hero-engine',
      'poster',
    )
    await reduced.close()
  })

  test('στατιστικά: τα χρόνια από το 1987, τα έργα από το CMS', async ({ page }) => {
    await page.goto(enginePath)
    const years = String(new Date().getFullYear() - 1987)
    const list = page.locator('ul', { hasText: 'χρόνια εμπειρίας' })
    await list.scrollIntoViewIfNeeded()
    await expect(list).toContainText(years)
    await expect(list).toContainText('χρόνια εμπειρίας')
    await expect(list).toContainText('600')
  })

  test('αξιολογήσεις: αστέρια, Google, carousel με κουμπιά, "Αξιολογήστε μας"', async ({
    page,
  }) => {
    await page.goto(enginePath)
    const section = page.getByRole('region', { name: 'Τι λένε οι πελάτες E2E' })
    await section.scrollIntoViewIfNeeded()
    await expect(section.getByRole('img', { name: '5 στα 5 αστέρια' }).first()).toBeVisible()
    await expect(section.getByRole('img', { name: '4 στα 5 αστέρια' })).toBeAttached()
    await expect(section.getByRole('link', { name: /Η αξιολόγηση στο Google/ })).toHaveAttribute(
      'href',
      'https://g.page/r/vardalis-e2e/1',
    )
    await expect(section.getByRole('link', { name: 'Αξιολογήστε μας' })).toHaveAttribute(
      'href',
      test914.reviewUrl,
    )
    const track = section.getByRole('region', { name: 'Λίστα αξιολογήσεων' })
    const previous = section.getByRole('button', { name: 'Προηγούμενη αξιολόγηση' })
    const next = section.getByRole('button', { name: 'Επόμενη αξιολόγηση' })
    if (await next.isVisible()) {
      await expect(previous).toBeDisabled()
      const start = await track.evaluate((element) => element.scrollLeft)
      await next.click()
      await expect
        .poll(() => track.evaluate((element) => element.scrollLeft))
        .toBeGreaterThan(start)
      await expect(previous).toBeEnabled()
    }
  })

  test('hero "τεχνικό σχέδιο": το σχέδιο, οι διαστάσεις και τα hotspots', async ({
    page,
    isMobile,
  }) => {
    await page.goto(blueprintPath)
    const hero = page.locator('[data-hero-stage="blueprint"]')
    await expect(page.getByRole('heading', { level: 1, name: test914.heading })).toBeVisible()
    await expect(
      hero.getByRole('img', { name: /Τεχνικό σχέδιο: επιτοίχιος λέβητας/ }),
    ).toBeVisible()
    await expect(hero.locator('svg:visible text', { hasText: '460' })).toBeVisible()
    await expect(hero.locator('[data-hotspot] button:visible')).toHaveCount(isMobile ? 4 : 6)
  })

  test('χρονολόγιο: οι σταθμοί με τη σειρά, η γραμμή "σχεδιάζεται" με το scroll', async ({
    page,
  }) => {
    await page.goto(blueprintPath)
    const section = page.getByRole('region', { name: 'Η πορεία μας E2E' })
    const stations = section.locator('li.timeline-station')
    await expect(stations).toHaveCount(test914.timeline.length)
    await expect(stations.first()).toContainText('1987')
    await section.scrollIntoViewIfNeeded()
    await page.mouse.wheel(0, 800)
    await expect(stations.first()).toHaveAttribute('data-reached', '')
  })
})
