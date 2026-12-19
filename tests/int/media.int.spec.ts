/**
 * Tests για την επεξεργασία εικόνων κατά το ανέβασμα (συλλογή Πολυμέσα).
 *
 * Οι εικόνες δοκιμής φτιάχνονται επί τόπου με το sharp, ώστε τα tests να
 * μη χρειάζονται αρχεία στο repository.
 */
import { existsSync } from 'node:fs'
import path from 'node:path'

import { getPayload, type Payload } from 'payload'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import type { Media } from '@/payload-types'
import config from '@/payload.config'

let payload: Payload
const created: (number | string)[] = []

/** Φτιάχνει μια μονόχρωμη JPEG εικόνα δοκιμής (στο μπλε της ταυτότητας). */
async function makeJpeg(
  width: number,
  height: number,
  options: { gps?: boolean; orientation?: number } = {},
): Promise<Buffer> {
  let image = sharp({
    create: { width, height, channels: 3, background: { r: 16, g: 61, b: 119 } },
  }).jpeg({ quality: 90 })

  if (options.gps) {
    // EXIF με "ευαίσθητα" στοιχεία, όπως αυτά που γράφει ένα κινητό.
    image = image.withExif({
      IFD0: { Make: 'TestPhone', Model: 'Camera 12MP' },
      IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '37/1 58/1 0/1' },
    })
  }
  if (options.orientation) {
    image = image.withMetadata({ orientation: options.orientation })
  }
  return image.toBuffer()
}

/**
 * Ανεβάζει ένα αρχείο στα Πολυμέσα μέσω του Local API.
 * alt = null σημαίνει "χωρίς εναλλακτικό κείμενο". (Όχι undefined: στη
 * JavaScript το undefined ενεργοποιεί την προεπιλεγμένη τιμή της παραμέτρου.)
 */
async function upload(
  data: Buffer,
  name: string,
  mimetype: string,
  alt: string | null = 'Εικόνα δοκιμής',
): Promise<Media> {
  const doc = await payload.create({
    collection: 'media',
    data: alt === null ? {} : { alt },
    file: { data, mimetype, name, size: data.length },
  } as Parameters<Payload['create']>[0])
  created.push(doc.id)
  return doc as Media
}

/**
 * Περιμένει ότι το ανέβασμα θα ΑΠΟΡΡΙΦΘΕΙ και επιστρέφει όλα τα μηνύματα
 * σφάλματος, ώστε το test να ελέγχει και τον ΛΟΓΟ της απόρριψης (όχι απλώς
 * ότι κάτι απέτυχε, που θα περνούσε και για λάθος αιτία).
 */
async function rejectionMessage(promise: Promise<unknown>): Promise<string> {
  try {
    await promise
  } catch (error) {
    const err = error as { message: string; data?: { errors?: { message: string }[] } }
    return [err.message, ...(err.data?.errors ?? []).map((e) => e.message)].join(' | ')
  }
  throw new Error('Αναμενόταν απόρριψη, αλλά το ανέβασμα πέτυχε.')
}

/** Η διαδρομή στον δίσκο ενός αρχείου που αποθήκευσε το Payload. */
function storedPath(filename: string): string {
  const staticDir = payload.collections.media.config.upload.staticDir as string
  return path.resolve(staticDir, filename)
}

describe('Πολυμέσα: επεξεργασία εικόνων', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })

  afterAll(async () => {
    // Η διαγραφή των εγγράφων σβήνει και τα αρχεία τους από τον δίσκο.
    for (const id of created) {
      await payload.delete({ collection: 'media', id }).catch(() => undefined)
    }
  })

  it('μικραίνει μεγάλη φωτογραφία ώστε να χωρά στα 2560 px', async () => {
    const doc = await upload(await makeJpeg(4000, 3000), 'big-photo.jpg', 'image/jpeg')
    expect(doc.width).toBe(2560)
    expect(doc.height).toBe(1920)
  })

  it('ΔΕΝ μεγαλώνει μικρή εικόνα', async () => {
    const doc = await upload(await makeJpeg(640, 480), 'small.jpg', 'image/jpeg')
    expect(doc.width).toBe(640)
    expect(doc.height).toBe(480)
  })

  it('φτιάχνει τα κομμένα μεγέθη με σωστές διαστάσεις και μορφή', async () => {
    const doc = await upload(await makeJpeg(3000, 2000), 'sizes.jpg', 'image/jpeg')

    expect(doc.sizes?.thumbnail).toMatchObject({ width: 400, height: 300, mimeType: 'image/webp' })
    expect(doc.sizes?.card).toMatchObject({ width: 800, height: 600, mimeType: 'image/webp' })
    expect(doc.sizes?.og).toMatchObject({ width: 1200, height: 630, mimeType: 'image/jpeg' })

    // Τα αρχεία υπάρχουν πραγματικά στον δίσκο.
    expect(existsSync(storedPath(doc.filename!))).toBe(true)
    expect(existsSync(storedPath(doc.sizes!.card!.filename!))).toBe(true)
  })

  it('αφαιρεί τα EXIF (π.χ. GPS) από την αποθηκευμένη εικόνα', async () => {
    const original = await makeJpeg(1200, 900, { gps: true })
    // Έλεγχος ότι η εικόνα δοκιμής ΟΝΤΩΣ έχει EXIF πριν το ανέβασμα.
    expect((await sharp(original).metadata()).exif).toBeDefined()

    const doc = await upload(original, 'with-gps.jpg', 'image/jpeg')
    const stored = await sharp(storedPath(doc.filename!)).metadata()
    expect(stored.exif).toBeUndefined()
  })

  it('περιστρέφει σωστά φωτογραφία κινητού (EXIF orientation)', async () => {
    // Αποθηκευμένη "ξαπλωτή" 1200x900 με σήμανση "περιστροφή 90 μοιρών" (orientation 6),
    // όπως οι όρθιες φωτογραφίες κινητού. Μετά την επεξεργασία πρέπει να είναι όρθια.
    const doc = await upload(
      await makeJpeg(1200, 900, { orientation: 6 }),
      'portrait.jpg',
      'image/jpeg',
    )
    expect(doc.width).toBe(900)
    expect(doc.height).toBe(1200)
  })

  it('απορρίπτει SVG (κίνδυνος κρυφού κώδικα)', async () => {
    const svg = Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
    )
    const message = await rejectionMessage(upload(svg, 'logo.svg', 'image/svg+xml'))
    expect(message).toMatch(/Invalid MIME type: image\/svg\+xml/)
  })

  it('απορρίπτει αρχείο που δεν είναι εικόνα, ακόμα κι αν λέγεται .jpg', async () => {
    const fake = Buffer.from('Αυτό είναι κείμενο, όχι εικόνα.')
    const message = await rejectionMessage(upload(fake, 'fake.jpg', 'image/jpeg'))
    // Το περιεχόμενο αναγνωρίζεται ως κείμενο, όποια κατάληξη κι αν έχει.
    expect(message).toMatch(/text\/plain.*not allowed/)
  })

  it('απαιτεί εναλλακτικό κείμενο (alt)', async () => {
    const message = await rejectionMessage(
      upload(await makeJpeg(200, 200), 'no-alt.jpg', 'image/jpeg', null),
    )
    expect(message).toMatch(/alt/)
  })
})
