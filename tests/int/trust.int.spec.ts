/**
 * Tests για τα blocks του κύματος 4.3 (Μαρτυρίες, Ομάδα, Video, Περιοχές
 * εξυπηρέτησης): καθαρές συναρτήσεις (video, χάρτης, αρχικά) και κανόνες
 * σε πραγματικό Payload (βάση δοκιμών): συγκατάθεση, ορατότητα, εγκυρότητα.
 */
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { mapEmbedUrl, mapLinkUrl, parseVideoUrl, videoEmbedUrl } from '@/lib/embeds'
import { initials } from '@/lib/pages'
import type { Page } from '@/payload-types'
import config from '@/payload.config'

describe('Video (parseVideoUrl, videoEmbedUrl)', () => {
  const id = 'dQw4w9WgXcQ'

  it('YouTube: όλες οι συνηθισμένες μορφές διεύθυνσης', () => {
    for (const url of [
      `https://www.youtube.com/watch?v=${id}&t=30s`,
      `https://youtu.be/${id}`,
      `https://m.youtube.com/watch?v=${id}`,
      `https://www.youtube.com/shorts/${id}`,
      `https://www.youtube.com/embed/${id}`,
      `https://www.youtube-nocookie.com/embed/${id}`,
    ]) {
      expect(parseVideoUrl(url), url).toEqual({ provider: 'youtube', id })
    }
  })

  it('Vimeo: vimeo.com και player.vimeo.com', () => {
    expect(parseVideoUrl('https://vimeo.com/76979871')).toEqual({
      provider: 'vimeo',
      id: '76979871',
    })
    expect(parseVideoUrl('https://player.vimeo.com/video/76979871')).toEqual({
      provider: 'vimeo',
      id: '76979871',
    })
  })

  it('ό,τι δεν είναι video: απορρίπτεται', () => {
    expect(parseVideoUrl('')).toBeNull()
    expect(parseVideoUrl('όχι διεύθυνση')).toBeNull()
    expect(parseVideoUrl('javascript:alert(1)')).toBeNull()
    expect(parseVideoUrl('https://www.youtube.com/watch?v=short')).toBeNull()
    expect(parseVideoUrl('https://www.youtube.com/channel/abc')).toBeNull()
    expect(parseVideoUrl('https://vimeo.com/about')).toBeNull()
    expect(parseVideoUrl('https://example.com/watch?v=dQw4w9WgXcQ')).toBeNull()
  })

  it('player χωρίς cookies (YouTube) και χωρίς παρακολούθηση (Vimeo)', () => {
    expect(videoEmbedUrl({ provider: 'youtube', id })).toBe(
      `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`,
    )
    expect(videoEmbedUrl({ provider: 'vimeo', id: '1' })).toBe(
      'https://player.vimeo.com/video/1?autoplay=1&dnt=1',
    )
  })
})

describe('Χάρτης (OpenStreetMap)', () => {
  it('πλαίσιο γύρω από την έδρα, με πινέζα', () => {
    const url = new URL(mapEmbedUrl(37.9661, 23.6476, 'city'))
    expect(url.hostname).toBe('www.openstreetmap.org')
    expect(url.searchParams.get('marker')).toBe('37.9661,23.6476')
    const [west, south, east, north] = url.searchParams.get('bbox')!.split(',').map(Number)
    expect(south).toBeLessThan(37.9661)
    expect(north).toBeGreaterThan(37.9661)
    expect(west).toBeLessThan(23.6476)
    expect(east).toBeGreaterThan(23.6476)
    // Πιο φαρδύ απ' ό,τι ψηλό (ο χάρτης στη σελίδα είναι 4:3).
    expect(east! - west!).toBeGreaterThan(north! - south!)
  })

  it('μεγαλύτερο εύρος = μεγαλύτερο πλαίσιο, και σύνδεσμος με το σωστό zoom', () => {
    const height = (zoom: 'neighborhood' | 'region') => {
      const bbox = new URL(mapEmbedUrl(38, 23.7, zoom)).searchParams.get('bbox')!.split(',')
      return Number(bbox[3]) - Number(bbox[1])
    }
    expect(height('region')).toBeGreaterThan(height('neighborhood'))
    expect(mapLinkUrl(38, 23.7, 'neighborhood')).toBe(
      'https://www.openstreetmap.org/?mlat=38&mlon=23.7#map=15/38/23.7',
    )
  })
})

describe('Αρχικά (μέλος ομάδας χωρίς φωτογραφία)', () => {
  it('τα δύο πρώτα αρχικά, κεφαλαία (και χωρίς τόνο, όπως γράφονται τα ελληνικά κεφαλαία)', () => {
    expect(initials('Νίκος Βαρδαλής')).toBe('ΝΒ')
    expect(initials('  ελένη  ')).toBe('Ε')
    expect(initials('Άννα Μαρία Παππά')).toBe('ΑΜ')
  })
})

describe('Μαρτυρίες, Ομάδα και τα νέα blocks (με βάση)', () => {
  let payload: Payload
  const created: Array<{ collection: 'testimonials' | 'team-members' | 'pages'; id: number }> = []

  beforeAll(async () => {
    payload = await getPayload({ config })
  })

  afterAll(async () => {
    for (const { collection, id } of created) await payload.delete({ collection, id })
  })

  it('μαρτυρία χωρίς συγκατάθεση: δεν μπορεί να εμφανιστεί (GDPR)', async () => {
    await expect(
      payload.create({
        collection: 'testimonials',
        data: { name: 'Χωρίς συγκατάθεση', quote: 'Κείμενο.', consent: false, visible: true },
      }),
    ).rejects.toThrow()

    const hidden = await payload.create({
      collection: 'testimonials',
      data: { name: 'Κρυφή (trust test)', quote: 'Κείμενο.', consent: false, visible: false },
    })
    created.push({ collection: 'testimonials', id: hidden.id })
    const shown = await payload.create({
      collection: 'testimonials',
      data: { name: 'Ορατή (trust test)', quote: 'Κείμενο.', consent: true },
    })
    created.push({ collection: 'testimonials', id: shown.id })

    // Ο επισκέπτης βλέπει μόνο την ορατή.
    const visible = await payload.find({
      collection: 'testimonials',
      where: { id: { in: [hidden.id, shown.id] } },
      overrideAccess: false,
    })
    expect(visible.docs.map((doc) => doc.id)).toEqual([shown.id])
  })

  it('μέλος ομάδας: όνομα και ειδικότητα υποχρεωτικά', async () => {
    await expect(
      payload.create({
        collection: 'team-members',
        data: { name: 'Χωρίς ειδικότητα' } as never,
      }),
    ).rejects.toThrow()
    const member = await payload.create({
      collection: 'team-members',
      data: { name: 'Μέλος (trust test)', role: 'Υδραυλικός' },
    })
    created.push({ collection: 'team-members', id: member.id })
    expect(member.visible).toBe(true)
  })

  const page = (layout: Page['layout'], title: string) =>
    payload.create({ collection: 'pages', data: { title, layout, _status: 'published' } })

  it('Video: μόνο διευθύνσεις YouTube ή Vimeo', async () => {
    await expect(
      page(
        [
          {
            blockType: 'video',
            url: 'https://example.com/video',
            videoTitle: 'Τίτλος',
            tone: 'night',
          },
        ],
        'Λάθος video',
      ),
    ).rejects.toThrow()
    const doc = await page(
      [
        {
          blockType: 'video',
          url: 'https://youtu.be/dQw4w9WgXcQ',
          videoTitle: 'Τίτλος',
          tone: 'night',
        },
        {
          blockType: 'serviceArea',
          areas: [{ name: 'Νίκαια' }],
          showMap: true,
          mapZoom: 'city',
          tone: 'paper',
        },
      ],
      'Video και περιοχές (trust test)',
    )
    created.push({ collection: 'pages', id: doc.id })
    expect(doc.layout.map((block) => block.blockType)).toEqual(['video', 'serviceArea'])
  })

  it('Περιοχές εξυπηρέτησης: τουλάχιστον μία περιοχή', async () => {
    await expect(
      page(
        [{ blockType: 'serviceArea', areas: [], showMap: false, mapZoom: 'city', tone: 'paper' }],
        'Χωρίς περιοχές',
      ),
    ).rejects.toThrow()
  })
})
