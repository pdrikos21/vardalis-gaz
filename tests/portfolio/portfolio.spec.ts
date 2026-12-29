/**
 * Οι εικόνες του portfolio για το README (κύμα 9.9): "pnpm portfolio".
 *
 * Γράφει στον φάκελο docs/screenshots:
 *  - home, services, project, savings, thermal, wizard: screenshots του site σε
 *    desktop (1440x900) και κινητό (Pixel 7), όπως τα βλέπει ο επισκέπτης.
 *  - admin: το admin με το Live Preview (μόνο desktop).
 *  - gas-journey.webp: κινούμενη εικόνα της 3D "Διαδρομής του αερίου",
 *    φτιαγμένη από frames καθώς η σελίδα κυλά (μόνο desktop).
 *
 * Προσωπικά δεδομένα: καμία εικόνα δεν δείχνει αιτήματα πελατών (ούτε το
 * Dashboard του admin, που τα συνοψίζει). Για το admin φτιάχνεται ένας
 * ΠΡΟΣΩΡΙΝΟΣ διαχειριστής με τυχαίο κωδικό που δεν τυπώνεται πουθενά, και
 * σβήνεται στο τέλος, ό,τι κι αν γίνει.
 *
 * Κάθε εικόνα ελέγχεται με το μάτι πριν το commit (ο φάκελος ανοίγει μόνος του).
 */
import { randomBytes } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { expect, type Locator, type Page, test } from '@playwright/test'
import { getPayload } from 'payload'
import sharp from 'sharp'

import { SKIP_LAST_ADMIN_GUARD } from '../../src/hooks/userRoles.js'
import config from '../../src/payload.config.js'
import { login } from '../helpers/login'

const OUT = path.resolve('docs/screenshots')

/** Ποιότητα JPEG: καθαρό κείμενο, μικρό αρχείο για το git. */
const JPEG_QUALITY = 82

test.beforeAll(async () => {
  await mkdir(OUT, { recursive: true })
})

/**
 * Η σελίδα έτοιμη για φωτογραφία: χωρίς το σήμα "N" του dev server του
 * Next.js, με φορτωμένες γραμματοσειρές και εικόνες, και με λίγο χρόνο για
 * να "κάτσουν" οι κινήσεις εμφάνισης.
 */
async function settle(page: Page) {
  await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' })
  await page.evaluate(() => document.fonts.ready)
  await page.evaluate(async () => {
    const images = Array.from(document.images).filter((image) => !image.complete)
    await Promise.all(
      images.map(
        (image) =>
          new Promise((resolve) => {
            image.addEventListener('load', resolve, { once: true })
            image.addEventListener('error', resolve, { once: true })
          }),
      ),
    )
  })
  await page.waitForTimeout(800)
}

/** Ένα screenshot της οθόνης (όχι όλης της σελίδας), π.χ. home-desktop.jpg. */
async function shot(page: Page, name: string, project: string) {
  await settle(page)
  await page.screenshot({
    path: path.join(OUT, `${name}-${project}.jpg`),
    type: 'jpeg',
    quality: JPEG_QUALITY,
  })
}

/** Κύλιση ώστε το στοιχείο να είναι λίγο κάτω από την κορυφή της οθόνης. */
async function scrollNearTop(locator: Locator, offset = 80) {
  await locator.evaluate((element, gap) => {
    window.scrollBy(0, element.getBoundingClientRect().top - gap)
  }, offset)
}

/**
 * Η 3D σκηνή φορτώνει με την πρώτη κίνηση του επισκέπτη (όχι με το
 * άνοιγμα). Λίγη ρόδα του ποντικιού, μέχρι το στοιχείο να γράψει
 * data-mode="webgl". Χωρίς WebGL μένει το στατικό σχέδιο (κι αυτό φαίνεται).
 */
async function engage3d(page: Page, section: Locator) {
  const hasWebGL = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
  })
  await expect(async () => {
    await page.mouse.wheel(0, 1)
    await expect(section).toHaveAttribute('data-mode', hasWebGL ? 'webgl' : 'static', {
      timeout: 4_000,
    })
  }).toPass({ timeout: 60_000 })
  return hasWebGL
}

test('αρχική', async ({ page }, info) => {
  await page.goto('/')
  await shot(page, 'home', info.project.name)
})

test('υπηρεσίες', async ({ page }, info) => {
  await page.goto('/ypiresies')
  await shot(page, 'services', info.project.name)
})

test('έργο με "πριν και μετά"', async ({ page }, info) => {
  await page.goto('/erga')
  // Το πρώτο έργο της λίστας (το πιο πρόσφατο).
  const first = page.locator('main a[href^="/erga/"]').first()
  test.skip((await first.count()) === 0, 'Δεν υπάρχει κανένα έργο.')
  await first.click()
  await page.waitForURL(/\/erga\/[^/?]+$/)
  // Αν το έργο έχει σύγκριση "πριν / μετά", αυτή μπαίνει στο κάδρο.
  const compare = page.getByTestId('before-layer').first()
  if ((await compare.count()) > 0) await scrollNearTop(compare, 120)
  await shot(page, 'project', info.project.name)
})

test('υπολογιστής εξοικονόμησης', async ({ page }, info) => {
  await page.goto('/exoikonomisi')
  // Κάτω από το header (80px), με λίγο αέρα.
  await scrollNearTop(page.getByTestId('savings-calculator'), 112)
  await shot(page, 'savings', info.project.name)
})

test('θερμική κάμερα: πετρέλαιο ή φυσικό αέριο', async ({ page }, info) => {
  await page.goto('/exoikonomisi')
  // Το σπίτι "στήνεται" μόνο όταν πλησιάσει ο επισκέπτης (εξοικονόμηση στο άνοιγμα).
  await scrollNearTop(page.getByTestId('savings-house-slot'), 112)
  const house = page.getByTestId('savings-house')
  await expect(house).toBeAttached({ timeout: 30_000 })
  await scrollNearTop(house, 112)
  await engage3d(page, house)
  await scrollNearTop(house, 112)
  // Λίγος χρόνος για να "ζεσταθεί" η θερμική εικόνα.
  await page.waitForTimeout(2_500)
  await shot(page, 'thermal', info.project.name)
})

test('οδηγός "Τι χρειάζομαι;"', async ({ page }, info) => {
  await page.goto('/ti-xreiazomai')
  await shot(page, 'wizard', info.project.name)
})

test.describe('admin (μόνο desktop)', () => {
  // Ο προσωρινός διαχειριστής: τυχαίος κωδικός, δεν αποθηκεύεται, δεν τυπώνεται.
  const user = {
    email: 'portfolio-screenshots@vardalis.invalid',
    password: `${randomBytes(24).toString('base64url')}-Aa1!`,
  }

  async function removeUser() {
    const payload = await getPayload({ config })
    await payload.delete({
      collection: 'users',
      where: { email: { equals: user.email } },
      context: { [SKIP_LAST_ADMIN_GUARD]: true },
    })
  }

  test.beforeAll(async () => {
    await removeUser()
    const payload = await getPayload({ config })
    await payload.create({ collection: 'users', data: { ...user, role: 'admin' } })
  })

  // Σβήνεται πάντα, ακόμα κι αν αποτύχει η φωτογραφία.
  test.afterAll(removeUser)

  test('Live Preview της αρχικής', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'Το admin φωτογραφίζεται μόνο σε desktop.')
    // Η σελίδα που είναι αρχική (Ρυθμίσεις site), αλλιώς η πρώτη σελίδα.
    const payload = await getPayload({ config })
    const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
    const home = settings.homePage
    const homeId =
      typeof home === 'number'
        ? home
        : (home?.id ?? (await payload.find({ collection: 'pages', limit: 1 })).docs[0]?.id)
    test.skip(!homeId, 'Δεν υπάρχει καμία σελίδα.')

    await login({ page, user })
    await page.goto(`/admin/collections/pages/${homeId}`)
    await page.getByRole('button', { name: 'Live Preview' }).click()
    await expect(page.locator('#live-preview-iframe')).toBeVisible()
    // Η προεπισκόπηση φορτώνει τη σελίδα μέσα στο admin.
    await page.waitForTimeout(4_000)
    await shot(page, 'admin', info.project.name)
  })
})

test('η 3D διαδρομή του αερίου (κινούμενη εικόνα)', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Η κινούμενη εικόνα γίνεται μόνο σε desktop.')
  // Πολλά frames: χρειάζεται περισσότερος χρόνος από τις απλές εικόνες.
  test.setTimeout(600_000)
  // Η εσωτερική σελίδα με τις 3D ενότητες (ίδια με το block του Page Builder).
  await page.goto('/styleguide/3d')
  const journey = page.getByTestId('gas-journey')
  await scrollNearTop(journey, 0)
  const webgl = await engage3d(page, journey)
  test.skip(!webgl, 'Ο browser δεν έχει WebGL: χωρίς κινούμενη εικόνα.')
  await settle(page)

  // Σταθμό-σταθμό, όπως κυλά ένας επισκέπτης: η σελίδα πάει στον επόμενο
  // σταθμό και κρατάμε FRAMES_PER_STATION frames όσο η κάμερα "ταξιδεύει"
  // (ακολουθεί με ελατήριο) και ηρεμεί. Το τελευταίο frame κάθε σταθμού
  // μένει περισσότερο στην οθόνη, για να διαβάζεται η κάρτα του.
  const FRAMES_PER_STATION = 16
  const stations = await page
    .locator('[data-testid^="gas-journey-station-"]')
    .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-testid')!))
  // Μόνο η 3D σκηνή (χωρίς το header του site από πάνω).
  const canvas = page.getByTestId('gas-journey-canvas')
  const frames: Buffer[] = []
  const delays: number[] = []
  for (const station of stations) {
    await page.getByTestId(station).evaluate((element) => {
      const rect = element.getBoundingClientRect()
      window.scrollBy(0, rect.top + rect.height / 2 - window.innerHeight / 2)
    })
    for (let i = 0; i < FRAMES_PER_STATION; i++) {
      await page.waitForTimeout(100)
      const box = await canvas.boundingBox()
      const viewport = page.viewportSize()!
      // Το ορατό κομμάτι της σκηνής, κάτω από το header (80px).
      const top = Math.max(box!.y, 80)
      const bottom = Math.min(box!.y + box!.height, viewport.height)
      const frame = await page.screenshot({
        type: 'jpeg',
        quality: 90,
        clip: { x: 0, y: top, width: viewport.width, height: bottom - top },
      })
      // 960 pixels πλάτος: αρκετά για το README, μικρό αρχείο.
      frames.push(await sharp(frame).resize({ width: 960 }).toBuffer())
      delays.push(i === FRAMES_PER_STATION - 1 ? 1_600 : 90)
    }
  }
  // Όλα τα frames στο ίδιο μέγεθος (το πρώτο ορίζει το κάδρο).
  const { width, height } = await sharp(frames[0]).metadata()
  const sized = await Promise.all(
    frames.map((frame) =>
      sharp(frame).resize({ width, height, fit: 'cover', position: 'top' }).toBuffer(),
    ),
  )
  const webp = await sharp(sized, { join: { animated: true } })
    .webp({ quality: 70, effort: 5, loop: 0, delay: delays })
    .toBuffer()
  await writeFile(path.join(OUT, 'gas-journey.webp'), webp)
})
