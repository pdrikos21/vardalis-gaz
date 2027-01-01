/**
 * Tests του κύματος 9.14 (brand, 3D hero, στατιστικά, αξιολογήσεις, case
 * studies, εικόνες, μετρήσεις ενεργειών):
 *  - χρόνια εμπειρίας από το έτος ή την ακριβή ημερομηνία ίδρυσης,
 *  - η προβολή των hotspots (χωρίς three.js) είναι ίδια με της κάμερας,
 *  - τα έτοιμα κείμενα των hotspots και η σειρά του admin,
 *  - οι νέες μετρήσεις (προσφορά, υπολογιστής, έργο, gallery, hero, φόρμα),
 *  - θολή προεπισκόπηση, πλάτη για srcset και focal point των εικόνων,
 *  - οι κανόνες των νέων πεδίων στο CMS (αριθμοί, hotspots, αξιολογήσεις),
 *  - το λογότυπο και τα κουμπιά ως HTML.
 */
import { getPayload, type Payload } from 'payload'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import sharp from 'sharp'
import { PerspectiveCamera, Vector3 } from 'three'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { Stars } from '@/components/blocks/TestimonialsSection'
import { BrandLogo } from '@/components/site/BrandLogo'
import { heroHotspots } from '@/components/site/hero3d/hotspots-content'
import {
  cameraFor,
  HOTSPOT_ANCHORS,
  HOTSPOT_DEFAULTS,
  HOTSPOT_PARTS,
  projectToFrame,
} from '@/components/site/hero3d/layout'
import { Button } from '@/components/ui'
import { addBlurPlaceholder } from '@/collections/Media'
import { yearsSince } from '@/lib/company-years'
import { imageSources, toImage } from '@/lib/media'
import { ACTION_TYPES, parseHit } from '@/lib/visits'
import config from '@/payload.config'

describe('Χρόνια εμπειρίας (yearsSince)', () => {
  it('μόνο με έτος: η διαφορά των ετών', () => {
    expect(yearsSince(1987, null, new Date('2027-01-01T10:00:00Z'))).toBe(40)
    expect(yearsSince(1987, null, new Date('2027-12-31T10:00:00Z'))).toBe(40)
  })

  it('με ακριβή ημερομηνία: μόνο τα πλήρη συμπληρωμένα έτη', () => {
    const founded = '1987-09-15T12:00:00.000Z'
    expect(yearsSince(1987, founded, new Date('2027-09-14T12:00:00Z'))).toBe(39)
    expect(yearsSince(1987, founded, new Date('2027-09-15T12:00:00Z'))).toBe(40)
  })

  it('χωρίς στοιχεία: κανένας αριθμός (το στατιστικό δεν εμφανίζεται)', () => {
    expect(yearsSince(null, null)).toBeNull()
    expect(yearsSince(undefined, 'όχι ημερομηνία')).toBeNull()
  })
})

describe('3D hero: προβολή και hotspots', () => {
  it('η προβολή χωρίς three.js είναι ίδια με της κάμερας της σκηνής', () => {
    for (const aspect of [4 / 3, 12 / 5, 0.8]) {
      const pose = cameraFor(aspect)
      const camera = new PerspectiveCamera(pose.fov, aspect, 0.1, 20)
      camera.position.set(...pose.position)
      camera.lookAt(new Vector3(...pose.target))
      camera.updateMatrixWorld()
      for (const part of HOTSPOT_PARTS) {
        const point = new Vector3(...HOTSPOT_ANCHORS[part]).project(camera)
        const ours = projectToFrame(HOTSPOT_ANCHORS[part], aspect)
        expect(ours.x).toBeCloseTo(point.x * 0.5 + 0.5, 6)
        expect(ours.y).toBeCloseTo(0.5 - point.y * 0.5, 6)
      }
    }
  })

  it('στη φαρδιά σκηνή η εγκατάσταση πάει δεξιά, στο κουτί μένει στη μέση', () => {
    const wide = projectToFrame(HOTSPOT_ANCHORS.boiler, 12 / 5)
    const box = projectToFrame(HOTSPOT_ANCHORS.boiler, 4 / 3)
    expect(wide.x).toBeGreaterThan(0.58)
    expect(box.x).toBeGreaterThan(0.35)
    expect(box.x).toBeLessThan(0.65)
    // Όλα τα σημεία μέσα στο κάδρο.
    for (const part of HOTSPOT_PARTS) {
      for (const aspect of [4 / 3, 12 / 5]) {
        const { x, y } = projectToFrame(HOTSPOT_ANCHORS[part], aspect)
        expect(x).toBeGreaterThan(0.02)
        expect(x).toBeLessThan(0.98)
        expect(y).toBeGreaterThan(0.02)
        expect(y).toBeLessThan(0.98)
      }
    }
  })

  it('χωρίς κείμενα από το admin: τα έτοιμα για όλα τα εξαρτήματα', () => {
    const items = heroHotspots(null)
    expect(items.map((item) => item.id)).toEqual([...HOTSPOT_PARTS])
    expect(items[0]).toEqual({ id: 'boiler', ...HOTSPOT_DEFAULTS.boiler })
  })

  it('με κείμενα από το admin: μόνο αυτά, με τη σειρά τους', () => {
    const items = heroHotspots([
      { part: 'vessel', title: ' Δοχείο ', text: 'Κρατά σταθερή την πίεση.' },
      { part: 'pump', title: 'Κυκλοφορητής', text: '' },
    ])
    expect(items).toEqual([{ id: 'vessel', title: 'Δοχείο', text: 'Κρατά σταθερή την πίεση.' }])
  })
})

describe('Μετρήσεις ενεργειών (κύμα 9.14)', () => {
  const none = new Set<string>()

  it('δέχεται τις νέες μετρήσεις, με σωστές ετικέτες', () => {
    expect(parseHit({ type: 'quote', path: '/ypiresies/aerio', label: 'aerio' }, none)).toEqual({
      type: 'quote',
      path: '/ypiresies/aerio',
      label: 'aerio',
    })
    expect(parseHit({ type: 'quote', path: '/', label: '' }, none)?.type).toBe('quote')
    expect(parseHit({ type: 'calculator', path: '/exoikonomisi' }, none)?.type).toBe('calculator')
    expect(parseHit({ type: 'project', path: '/erga/nikaia', label: 'nikaia' }, none)?.label).toBe(
      'nikaia',
    )
    expect(
      parseHit({ type: 'gallery', path: '/erga/nikaia', label: 'nikaia' }, none),
    ).not.toBeNull()
    expect(parseHit({ type: 'hero', path: '/', label: 'boiler' }, none)).not.toBeNull()
    expect(parseHit({ type: 'contact', path: '/epikoinonia' }, none)).not.toBeNull()
    expect(ACTION_TYPES).toHaveLength(6)
  })

  it('απορρίπτει πειραγμένες ετικέτες', () => {
    expect(parseHit({ type: 'calculator', path: '/', label: 'x' }, none)).toBeNull()
    expect(parseHit({ type: 'project', path: '/erga', label: '' }, none)).toBeNull()
    expect(parseHit({ type: 'hero', path: '/', label: '<script>' }, none)).toBeNull()
    expect(parseHit({ type: 'gallery', path: '/', label: 'a'.repeat(81) }, none)).toBeNull()
    expect(parseHit({ type: 'quote', path: '/', label: 'Με κενό' }, none)).toBeNull()
  })
})

describe('Εικόνες: θολή προεπισκόπηση, πλάτη, focal point', () => {
  it('το ανέβασμα φτιάχνει θολή προεπισκόπηση λίγων bytes', async () => {
    const data = await sharp({
      create: { width: 800, height: 600, channels: 3, background: '#103d77' },
    })
      .jpeg()
      .toBuffer()
    const result = (await addBlurPlaceholder({
      data: { alt: 'Δοκιμή' },
      req: { file: { data, mimetype: 'image/jpeg', name: 'x.jpg', size: data.length } },
    } as never)) as { blurDataURL?: string }
    expect(result.blurDataURL).toMatch(/^data:image\/webp;base64,/)
    expect(result.blurDataURL!.length).toBeLessThan(600)
  })

  it('χωρίς νέο αρχείο (π.χ. αλλαγή του alt): τίποτα δεν αλλάζει', async () => {
    const data = { alt: 'Μόνο κείμενο' }
    expect(await addBlurPlaceholder({ data, req: {} } as never)).toBe(data)
  })

  it('srcset: τα μικρότερα πλάτη και στο τέλος το αρχικό', () => {
    const media = {
      url: '/api/media/file/a.jpg',
      width: 2400,
      height: 1600,
      alt: 'Α',
      sizes: {
        small: { url: '/s.webp', width: 480, height: 320 },
        medium: { url: '/m.webp', width: 1200, height: 800 },
        fullscreen: { url: '/f.webp', width: 2400, height: 1600 },
      },
    }
    expect(imageSources(media)).toEqual([
      { src: '/s.webp', width: 480, height: 320 },
      { src: '/m.webp', width: 1200, height: 800 },
      { src: '/api/media/file/a.jpg', width: 2400, height: 1600 },
    ])
    expect(imageSources(7)).toEqual([])
  })

  it('το toImage δίνει θολή προεπισκόπηση και θέση focal point', () => {
    const image = toImage({
      url: '/a.jpg',
      width: 100,
      height: 80,
      alt: 'Α',
      blurDataURL: 'data:image/webp;base64,AAA',
      focalX: 30.4,
      focalY: 70,
    })
    expect(image).toMatchObject({ blurDataURL: 'data:image/webp;base64,AAA', position: '30% 70%' })
  })
})

describe('HTML: λογότυπο, κουμπιά, αστέρια', () => {
  const html = (element: React.ReactElement) => renderToStaticMarkup(element)

  it('λογότυπο με όνομα για τον αναγνώστη οθόνης (ή διακοσμητικό)', () => {
    expect(html(React.createElement(BrandLogo))).toMatch(/role="img" aria-label="Vardalis Gaz"/)
    expect(html(React.createElement(BrandLogo, { title: null }))).toMatch(/aria-hidden="true"/)
    expect(html(React.createElement(BrandLogo, { variant: 'primary' }))).toMatch(/linearGradient/)
  })

  it('κάθε κουμπί δηλώνει την παραλλαγή του', () => {
    // Το Button θέλει children στα props του τύπου: εδώ δίνονται ως όρισμα.
    const button = Button as unknown as React.FC<{ variant?: string }>
    expect(html(React.createElement(button, null, 'Α'))).toMatch(/data-variant="primary"/)
    expect(html(React.createElement(button, { variant: 'contact' }, 'Α'))).toMatch(
      /data-variant="contact"/,
    )
  })

  it('αστέρια: η βαθμολογία ως κείμενο', () => {
    const markup = html(React.createElement(Stars, { rating: 4 }))
    expect(markup).toMatch(/aria-label="4 στα 5 αστέρια"/)
    expect(markup.match(/fill-gasline/g)).toHaveLength(4)
  })
})

describe('Νέα πεδία στο CMS (πραγματικό Payload)', () => {
  let payload: Payload
  const pages: number[] = []
  const testimonials: number[] = []

  beforeAll(async () => {
    payload = await getPayload({ config })
  })

  afterAll(async () => {
    for (const id of pages) await payload.delete({ collection: 'pages', id })
    for (const id of testimonials) await payload.delete({ collection: 'testimonials', id })
  })

  const page = (layout: unknown[], title: string) =>
    payload.create({
      collection: 'pages',
      data: { title, slug: `w914-${pages.length}-${Date.now()}`, layout, _status: 'published' },
    } as Parameters<typeof payload.create>[0])

  it('αριθμοί: αυτόματη πηγή χωρίς τιμή, αλλά "δική μου τιμή" θέλει τιμή', async () => {
    const doc = await page(
      [
        {
          blockType: 'stats',
          tone: 'white',
          items: [
            { source: 'years', label: 'χρόνια εμπειρίας' },
            { source: 'manual', value: 600, label: 'εγκαταστάσεις' },
          ],
        },
      ],
      'Αριθμοί 9.14',
    )
    pages.push(doc.id as number)
    await expect(
      page(
        [
          {
            blockType: 'stats',
            tone: 'white',
            items: [
              { source: 'manual', label: 'α' },
              { source: 'years', label: 'β' },
            ],
          },
        ],
        'Χωρίς τιμή',
      ),
    ).rejects.toThrow()
  })

  it('hero: 3D με hotspots, αλλά κάθε εξάρτημα μία φορά', async () => {
    const hero = (hotspots: unknown[]) => ({
      blockType: 'hero',
      variant: 'night',
      visual: 'engine',
      heading: 'Ενέργεια. Θέρμανση. Τεχνογνωσία.',
      hotspots,
    })
    const doc = await page(
      [hero([{ part: 'boiler', title: 'Λέβητας', text: 'Συμπύκνωσης.' }])],
      'Hero 9.14',
    )
    pages.push(doc.id as number)
    expect((doc as { layout: Array<{ visual?: string }> }).layout[0]!.visual).toBe('engine')
    await expect(
      page(
        [
          hero([
            { part: 'pump', title: 'Α', text: 'Α.' },
            { part: 'pump', title: 'Β', text: 'Β.' },
          ]),
        ],
        'Διπλό σημείο',
      ),
    ).rejects.toThrow()
  })

  it('αξιολογήσεις: αστέρια 1-5, σύνδεσμος Google μόνο https', async () => {
    const doc = await payload.create({
      collection: 'testimonials',
      data: {
        name: 'Δοκιμή 9.14',
        quote: 'Πολύ καλή δουλειά.',
        rating: 5,
        source: 'google',
        sourceUrl: 'https://g.page/r/test',
        consent: true,
        visible: true,
      },
    })
    testimonials.push(doc.id)
    expect(doc.rating).toBe(5)
    await expect(
      payload.create({
        collection: 'testimonials',
        data: { name: 'Α', quote: 'Β', rating: 6, consent: true },
      }),
    ).rejects.toThrow()
    await expect(
      payload.create({
        collection: 'testimonials',
        data: { name: 'Α', quote: 'Β', source: 'google', sourceUrl: 'javascript:alert(1)' },
      }),
    ).rejects.toThrow()
  })
})
