/**
 * Tests για την cache του περιεχομένου (κύμα 7.1):
 *  - ποιες ετικέτες ακυρώνει μια αλλαγή σε κάθε συλλογή,
 *  - κάθε ανάγνωση του site δηλώνει σωστά από ποιες συλλογές εξαρτάται,
 *  - σε production οι αναγνώσεις περνούν από την cache, αλλού ΟΧΙ,
 *  - στο πραγματικό CMS: αποθήκευση, διαγραφή και Νομικά κείμενα ακυρώνουν
 *    τις σωστές ετικέτες, ενώ τα αιτήματα πελατών (όχι περιεχόμενο) καμία.
 *
 * Η cache του Next.js δεν υπάρχει εκτός Next: εδώ το next/cache
 * αντικαθίσταται με "κατασκόπους" που καταγράφουν τι ζητήθηκε.
 */
import { getPayload, type Payload } from 'payload'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

// Ό,τι ζητήθηκε από το next/cache (πριν φορτωθεί οποιοσδήποτε κώδικας).
const spy = vi.hoisted(() => ({
  reads: new Map<string, string[]>(),
  cachedCalls: [] as string[],
  expired: [] as string[],
}))

vi.mock('next/cache', () => ({
  unstable_cache: (
    fn: (...args: unknown[]) => Promise<unknown>,
    keyParts: string[],
    options: { tags: string[] },
  ) => {
    const name = keyParts.join(':')
    spy.reads.set(name, options.tags)
    return async (...args: unknown[]) => {
      spy.cachedCalls.push(name)
      return fn(...args)
    }
  },
  revalidateTag: (tag: string) => {
    spy.expired.push(tag)
  },
}))

// Εκτός αιτήματος του Next.js, το connection() δεν έχει νόημα.
vi.mock('next/server', async (original) => ({
  ...(await original<typeof import('next/server')>()),
  connection: async () => {},
}))

const { CONTENT_SOURCES, contentTag, tagsToExpire } = await import('@/lib/content-cache')
const { listCategories, listServices } = await import('@/lib/get-content')
const { SITE_CHROME_TAG } = await import('@/lib/site-chrome')
const { default: config } = await import('@/payload.config')

const VALID_TAGS = new Set(CONTENT_SOURCES.map(contentTag))

// Το Payload ξεκινά (και συγχρονίζει τη βάση δοκιμών) μία φορά, πριν από όλα.
let payload: Payload
beforeAll(async () => {
  payload = await getPayload({ config })
})

describe('Ετικέτες της cache', () => {
  it('κάθε συλλογή ακυρώνει τη δική της, και το μενού όπου χρειάζεται', () => {
    expect(tagsToExpire('services')).toEqual(['content:services', SITE_CHROME_TAG])
    expect(tagsToExpire('media')).toEqual(['content:media', SITE_CHROME_TAG])
    expect(tagsToExpire('testimonials')).toEqual(['content:testimonials'])
    expect(tagsToExpire('legal')).toEqual(['content:legal'])
    // Αιτήματα, μετρήσεις, χρήστες: δεν φαίνονται στο site.
    for (const slug of ['inquiries', 'visits', 'users']) expect(tagsToExpire(slug)).toEqual([])
  })

  it('κάθε ανάγνωση δηλώνει από ποιες συλλογές εξαρτάται', () => {
    const tags = (name: string) => spy.reads.get(`content:${name}`) ?? []
    expect(spy.reads.size).toBeGreaterThanOrEqual(15)
    for (const list of spy.reads.values()) {
      expect(list.length).toBeGreaterThan(0)
      for (const tag of list) expect(VALID_TAGS).toContain(tag)
    }
    expect(tags('listServices')).toEqual(['content:services'])
    expect(tags('getPage')).toEqual(expect.arrayContaining(['content:pages', 'content:media']))
    expect(tags('getService')).toEqual(
      expect.arrayContaining(['content:services', 'content:service-categories', 'content:media']),
    )
    expect(tags('listProjects')).toEqual(
      expect.arrayContaining(['content:projects', 'content:services', 'content:media']),
    )
    expect(tags('getLegalDocument')).toContain('content:legal')
    expect(tags('findRedirects')).toContain('content:redirects')
  })
})

describe('Πότε χρησιμοποιείται η cache', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    spy.cachedCalls.length = 0
  })

  it('σε production: μέσω cache', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    await listServices()
    await listCategories()
    expect(spy.cachedCalls).toEqual(['content:listServices', 'content:listCategories'])
  })

  it('σε ανάπτυξη και tests: απευθείας από τη βάση', async () => {
    await listServices()
    expect(spy.cachedCalls).toEqual([])
  })
})

describe('Ανανέωση από το CMS (πραγματικό Payload)', () => {
  const NAME = 'Cache E2E'

  beforeAll(async () => {
    await payload.delete({ collection: 'testimonials', where: { name: { equals: NAME } } })
  })

  afterAll(async () => {
    await payload.delete({ collection: 'testimonials', where: { name: { equals: NAME } } })
  })

  afterEach(() => {
    spy.expired.length = 0
  })

  it('αποθήκευση και διαγραφή: η ετικέτα της συλλογής', async () => {
    const doc = await payload.create({
      collection: 'testimonials',
      data: { name: NAME, quote: 'Άψογη δουλειά.', consent: true },
    })
    expect(spy.expired).toEqual(['content:testimonials'])

    spy.expired.length = 0
    await payload.delete({ collection: 'testimonials', id: doc.id })
    expect(spy.expired).toEqual(['content:testimonials'])
  })

  it('κατηγορία υπηρεσιών: και το μενού (header/footer)', async () => {
    const category = await payload.create({
      collection: 'service-categories',
      data: { title: 'Κατηγορία cache E2E' },
    })
    expect(spy.expired).toEqual(
      expect.arrayContaining(['content:service-categories', SITE_CHROME_TAG]),
    )
    await payload.delete({ collection: 'service-categories', id: category.id })
  })

  it('Νομικά κείμενα: η δική τους ετικέτα', async () => {
    await payload.updateGlobal({ slug: 'legal', data: { terms: { updatedOn: null } } })
    expect(spy.expired).toEqual(['content:legal'])
  })

  it('αιτήματα πελατών: καμία ετικέτα περιεχομένου', async () => {
    const inquiry = await payload.create({
      collection: 'inquiries',
      data: {
        kind: 'question',
        name: NAME,
        phone: '6900000000',
        message: 'Δοκιμή cache.',
        status: 'new',
      },
    })
    expect(spy.expired.filter((tag) => tag.startsWith('content:'))).toEqual([])
    await payload.delete({ collection: 'inquiries', id: inquiry.id })
  })
})
