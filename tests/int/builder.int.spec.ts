/**
 * Tests για τον Page Builder: καθαρές συναρτήσεις (επιλογή υπηρεσιών,
 * αριθμοί, slugs, metadata) και η συλλογή "Σελίδες" σε πραγματικό Payload
 * (βάση δοκιμών): blocks, κανόνες εγκυρότητας και δικαιώματα.
 */
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { validateSlug } from '@/fields/slug'
import { pickServices, type CategoryItem, type ServiceItem } from '@/lib/catalog'
import { formatNumber } from '@/lib/format'
import { pageMetadata } from '@/lib/metadata'
import { blockTone, heroOf, type PageBlock } from '@/lib/pages'
import { toSearchString } from '@/lib/redirects'
import { pathFor, RESERVED_PAGE_SLUGS } from '@/lib/routes'
import { DEFAULT_CHROME, toSiteChrome } from '@/lib/site-chrome'
import type { Page } from '@/payload-types'
import config from '@/payload.config'

const category = (id: number, parent: number | null = null): CategoryItem => ({
  id,
  title: `Κατηγορία ${id}`,
  slug: `cat-${id}`,
  parent,
  description: null,
})
const service = (id: number, categoryId: number): ServiceItem => ({
  id,
  title: `Υπηρεσία ${id}`,
  slug: `service-${id}`,
  excerpt: null,
  category: categoryId,
})

// Θέρμανση (1) -> Λέβητες (2), Υδραυλικά (3).
const categories = [category(1), category(2, 1), category(3)]
const services = [service(10, 1), service(11, 2), service(12, 3), service(13, 3)]

describe('Πλέγμα υπηρεσιών (pickServices)', () => {
  it('όλες, με όριο', () => {
    expect(
      pickServices({ source: 'all', limit: 2 }, services, categories).map((s) => s.id),
    ).toEqual([10, 11])
  })

  it('μιας κατηγορίας, μαζί με τις υποκατηγορίες της', () => {
    const picked = pickServices({ source: 'category', categoryId: 1 }, services, categories)
    expect(picked.map((s) => s.id)).toEqual([10, 11])
  })

  it('επιλεγμένες: με τη σειρά του συντάκτη, χωρίς όσες δεν είναι δημοσιευμένες', () => {
    const picked = pickServices(
      { source: 'manual', serviceIds: [13, 99, 10] },
      services,
      categories,
    )
    expect(picked.map((s) => s.id)).toEqual([13, 10])
  })

  it('κατηγορία χωρίς επιλογή: τίποτα (όχι "όλες" κατά λάθος)', () => {
    expect(pickServices({ source: 'category' }, services, categories)).toEqual([])
  })
})

describe('Βοηθητικά του Page Builder', () => {
  it('αριθμοί: τελεία χιλιάδων από το 10.000, ίδιοι σε server και browser', () => {
    expect(formatNumber(600)).toBe('600')
    expect(formatNumber(1500)).toBe('1500')
    expect(formatNumber(12500)).toBe('12.500')
    expect(formatNumber(1250000)).toBe('1.250.000')
    expect(formatNumber(299.6)).toBe('300')
  })

  it('slugs σελίδων: όχι διευθύνσεις που ήδη υπάρχουν στο site', () => {
    expect(validateSlug('etaireia', RESERVED_PAGE_SLUGS)).toBe(true)
    expect(validateSlug('erga', RESERVED_PAGE_SLUGS)).toMatch(/ήδη διεύθυνση/)
    expect(validateSlug('admin', RESERVED_PAGE_SLUGS)).toMatch(/ήδη διεύθυνση/)
    // Σε άλλες συλλογές το "erga" επιτρέπεται (π.χ. /ypiresies/erga).
    expect(validateSlug('erga')).toBe(true)
  })

  it('οι σελίδες ζουν στη ρίζα του site', () => {
    expect(pathFor('pages', 'etaireia')).toBe('/etaireia')
  })

  it('φόντο block και πρώτο Hero', () => {
    const blocks = [
      { blockType: 'stats', tone: 'white', items: [] },
      { blockType: 'hero', variant: 'night', heading: 'Τίτλος', lead: 'Εισαγωγή' },
    ] as unknown as PageBlock[]
    expect(blocks.map(blockTone)).toEqual(['white', 'night'])
    expect(heroOf({ layout: blocks })?.lead).toBe('Εισαγωγή')
  })

  it('query string για τις ανακατευθύνσεις', () => {
    expect(toSearchString({ page: 'erga', tag: ['a', 'b'], empty: undefined })).toBe(
      'page=erga&tag=a&tag=b',
    )
  })

  it('αρχική: πλήρης τίτλος όταν η καρτέλα SEO είναι κενή', () => {
    const meta = pageMetadata({
      chrome: DEFAULT_CHROME,
      title: 'Αρχική',
      fullTitle: 'Vardalis Gaz | Energy solutions',
      path: '/',
    })
    expect(meta.title).toEqual({ absolute: 'Vardalis Gaz | Energy solutions' })
  })

  it('η αρχική σελίδα (id) από τις Ρυθμίσεις site', () => {
    expect(toSiteChrome({ settings: { homePage: 7 } }).homePageId).toBe(7)
    expect(toSiteChrome({ settings: {} }).homePageId).toBeNull()
  })
})

describe('Συλλογή "Σελίδες"', () => {
  let payload: Payload
  const created: number[] = []

  beforeAll(async () => {
    payload = await getPayload({ config })
  })

  afterAll(async () => {
    for (const id of created) await payload.delete({ collection: 'pages', id })
  })

  /** Σελίδα με ένα Hero και έναν πίνακα Αριθμών. */
  const layout = (statsItems: number): Page['layout'] => [
    { blockType: 'hero', variant: 'simple', heading: 'Η εταιρεία μας' },
    {
      blockType: 'stats',
      tone: 'white',
      items: Array.from({ length: statsItems }, (_, index) => ({
        value: (index + 1) * 100,
        label: `Μέτρηση ${index + 1}`,
      })),
    },
  ]

  async function rejection(promise: Promise<unknown>): Promise<string> {
    try {
      await promise
    } catch (error) {
      const err = error as { message: string; data?: { errors?: { message: string }[] } }
      return [err.message, ...(err.data?.errors ?? []).map((e) => e.message)].join(' | ')
    }
    throw new Error('Αναμενόταν απόρριψη, αλλά η ενέργεια πέτυχε.')
  }

  it('δημιουργία σελίδας με blocks και αυτόματο slug', async () => {
    const page = await payload.create({
      collection: 'pages',
      data: { title: 'Η εταιρεία (builder test)', layout: layout(3), _status: 'published' },
    })
    created.push(page.id)
    expect(page.slug).toBe('i-etaireia-builder-test')
    expect(page.layout.map((block) => block.blockType)).toEqual(['hero', 'stats'])
  })

  it('slug που είναι ήδη διεύθυνση του site: απορρίπτεται', async () => {
    const message = await rejection(
      payload.create({
        collection: 'pages',
        data: { title: 'Έργα', slug: 'erga', layout: layout(2), _status: 'published' },
      }),
    )
    expect(message).toMatch(/ήδη διεύθυνση/)
  })

  it('Αριθμοί: τουλάχιστον 2, έως 4 (για να μη "σπάει" το πλέγμα)', async () => {
    await expect(
      payload.create({
        collection: 'pages',
        data: { title: 'Λίγοι αριθμοί', layout: layout(1), _status: 'published' },
      }),
    ).rejects.toThrow()
    await expect(
      payload.create({
        collection: 'pages',
        data: { title: 'Πολλοί αριθμοί', layout: layout(5), _status: 'published' },
      }),
    ).rejects.toThrow()
  })

  it('πρόχειρη σελίδα: αόρατη στους επισκέπτες', async () => {
    const draft = await payload.create({
      collection: 'pages',
      data: { title: 'Πρόχειρη σελίδα builder', layout: layout(2), _status: 'draft' },
      draft: true,
    })
    created.push(draft.id)
    const visible = await payload.find({
      collection: 'pages',
      where: { id: { equals: draft.id } },
      overrideAccess: false,
      draft: false,
    })
    expect(visible.docs).toHaveLength(0)
  })
})
