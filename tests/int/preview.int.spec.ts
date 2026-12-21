/**
 * Tests για την προεπισκόπηση: διευθύνσεις και έλεγχοι ασφαλείας (μόνο
 * διαδρομές του ίδιου site), και η διεύθυνση του Live Preview του admin.
 */
import { describe, expect, it } from 'vitest'

import { LIVE_PREVIEW_BREAKPOINTS, livePreviewUrl } from '@/lib/live-preview'
import {
  isPreviewCollection,
  PREVIEW_COLLECTIONS,
  previewPath,
  previewUrl,
  safePreviewPath,
} from '@/lib/preview'
import { RESERVED_PAGE_SLUGS } from '@/lib/routes'

describe('Διαδρομές προεπισκόπησης', () => {
  it('η σελίδα κάθε εγγράφου, και η αρχική στο "/"', () => {
    expect(previewPath('pages', 'etaireia')).toBe('/etaireia')
    expect(previewPath('services', 'lebites')).toBe('/ypiresies/lebites')
    expect(previewPath('projects', 'nikaia')).toBe('/erga/nikaia')
    expect(previewPath('pages', 'arxiki', { id: 7, homePageId: 7 })).toBe('/')
    expect(previewPath('pages', 'allh', { id: 8, homePageId: 7 })).toBe('/allh')
    // Νέο έγγραφο χωρίς slug: χωρίς προεπισκόπηση.
    expect(previewPath('services', '')).toBeNull()
    expect(previewPath('services', undefined)).toBeNull()
  })

  it('ο σύνδεσμος που ανοίγει την προεπισκόπηση', () => {
    expect(previewUrl('/ypiresies/lebites')).toBe('/preview?path=%2Fypiresies%2Flebites')
  })

  it('μόνο οι συλλογές με δική τους σελίδα και πρόχειρα', () => {
    expect(PREVIEW_COLLECTIONS).toEqual(['pages', 'services', 'projects'])
    expect(isPreviewCollection('pages')).toBe(true)
    expect(isPreviewCollection('media')).toBe(false)
    expect(isPreviewCollection(undefined)).toBe(false)
  })

  it('το "/preview" δεν μπορεί να γίνει slug σελίδας', () => {
    expect(RESERVED_PAGE_SLUGS).toContain('preview')
  })
})

describe('Ασφάλεια: μόνο διαδρομές του ίδιου site (safePreviewPath)', () => {
  it('δέχεται διαδρομές του site, και με παραμέτρους', () => {
    expect(safePreviewPath('/')).toBe('/')
    expect(safePreviewPath('/erga?ypiresia=lebites')).toBe('/erga?ypiresia=lebites')
  })

  it('απορρίπτει ξένα sites και περίεργες διευθύνσεις', () => {
    for (const bad of [
      null,
      '',
      'erga',
      'https://kakoboulo.gr',
      '//kakoboulo.gr',
      '/\\kakoboulo.gr',
      'javascript:alert(1)',
      '/erga\nSet-Cookie: x=1',
    ]) {
      expect(safePreviewPath(bad), String(bad)).toBeNull()
    }
  })
})

describe('Live Preview του admin (livePreviewUrl)', () => {
  // Ψεύτικο req: μόνο ό,τι χρειάζεται η συνάρτηση (οι Ρυθμίσεις site).
  const req = (homePage: number | null) =>
    ({ payload: { findGlobal: async () => ({ homePage }) } }) as never
  const call = (
    collection: string,
    data: Record<string, unknown>,
    homePage: number | null = null,
  ) =>
    livePreviewUrl({
      collectionConfig: { slug: collection } as never,
      data,
      req: req(homePage),
    } as never)

  it('η σελίδα του εγγράφου, μέσα από το /preview', async () => {
    expect(await call('services', { slug: 'lebites' })).toBe('/preview?path=%2Fypiresies%2Flebites')
    expect(await call('pages', { id: 3, slug: 'etaireia' }, 9)).toBe('/preview?path=%2Fetaireia')
    expect(await call('pages', { id: 9, slug: 'arxiki' }, 9)).toBe('/preview?path=%2F')
  })

  it('χωρίς slug ή σε άλλη συλλογή: χωρίς προεπισκόπηση', async () => {
    expect(await call('services', {})).toBeNull()
    expect(await call('media', { slug: 'x' })).toBeNull()
  })

  it('μεγέθη οθόνης: κινητό, tablet, desktop', () => {
    expect(LIVE_PREVIEW_BREAKPOINTS.map((b) => b.name)).toEqual(['mobile', 'tablet', 'desktop'])
  })
})
