/**
 * Tests για τις μετρήσεις επισκεψιμότητας χωρίς cookies (κύμα 6.2):
 *  - έλεγχος κάθε μέτρησης που έρχεται από το Internet (τίποτα "πειραγμένο"),
 *  - προέλευση (google.com), ημέρα σε ώρα Ελλάδας, bots, όριο ανά σύνδεση,
 *  - εγγραφή με +1 στην ίδια γραμμή, σύνολα 30 ημερών, διαγραφή παλιών,
 *  - το endpoint: δεν μετρά bots και συνδεδεμένους, απορρίπτει σκουπίδια.
 *
 * Οι μετρήσεις της βάσης γράφονται σε ημέρες του 2031: δεν μπερδεύονται με
 * τις πραγματικές μετρήσεις των E2E tests και σβήνονται στο τέλος.
 */
import type { PostgresAdapter } from '@payloadcms/db-postgres'
import { eq, like, or } from '@payloadcms/db-postgres/drizzle'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { trackVisit } from '@/endpoints/track-visit'
import {
  athensDay,
  createRateLimiter,
  isBot,
  isLocalAddress,
  parseHit,
  referrerHost,
  shiftDay,
} from '@/lib/visits'
import { athensMidnight, getVisitsSummary, purgeOldVisits, recordHit } from '@/lib/visits-db'
import config from '@/payload.config'

const WIZARD = new Set(['syntirisi', 'epeigon'])

describe('Έλεγχος μέτρησης', () => {
  it('δέχεται ό,τι στέλνει το δικό μας script', () => {
    expect(parseHit({ type: 'pageview', path: '/', label: '' }, WIZARD)).toEqual({
      type: 'pageview',
      path: '/',
      label: '',
    })
    expect(
      parseHit({ type: 'pageview', path: '/ypiresies', label: 'google.com' }, WIZARD),
    ).not.toBe(null)
    expect(parseHit({ type: 'call', path: '/', label: '+302101234567' }, WIZARD)).not.toBe(null)
    expect(parseHit({ type: 'email', path: '/epikoinonia' }, WIZARD)).not.toBe(null)
    expect(
      parseHit({ type: 'wizard', path: '/ti-xreiazomai', label: 'syntirisi' }, WIZARD),
    ).not.toBe(null)
  })

  it('απορρίπτει ό,τι είναι πειραγμένο', () => {
    const bad = [
      null,
      'pageview',
      { type: 'click', path: '/', label: '' },
      { type: 'pageview', path: 'https://kako.test/', label: '' },
      { type: 'pageview', path: '/Ypiresies', label: '' },
      { type: 'pageview', path: '/?q=1', label: '' },
      { type: 'pageview', path: `/${'a'.repeat(200)}`, label: '' },
      { type: 'pageview', path: '/', label: '<script>' },
      { type: 'call', path: '/', label: 'όχι νούμερο' },
      { type: 'email', path: '/', label: 'x@y.gr' },
      { type: 'wizard', path: '/', label: 'den-yparxei' },
    ]
    for (const raw of bad) expect(parseHit(raw, WIZARD)).toBe(null)
  })

  it('προέλευση: μόνο το όνομα άλλου site, χωρίς "www."', () => {
    expect(referrerHost('https://www.google.com/search?q=lebitas', 'vardalisgaz.gr')).toBe(
      'google.com',
    )
    expect(referrerHost('https://www.vardalisgaz.gr/erga', 'vardalisgaz.gr')).toBe('')
    expect(referrerHost('', 'vardalisgaz.gr')).toBe('')
    expect(referrerHost('android-app://com.google.android.gm/', 'vardalisgaz.gr')).toBe(
      'com.google.android.gm',
    )
  })

  it('ημέρα σε ώρα Ελλάδας, και μεσάνυχτα με θερινή ώρα', () => {
    expect(athensDay(new Date('2026-12-21T22:30:00.000Z'))).toBe('2026-12-22')
    expect(athensDay(new Date('2026-07-01T20:59:00.000Z'))).toBe('2026-07-01')
    expect(shiftDay('2026-03-01', -1)).toBe('2026-02-28')
    expect(athensMidnight('2026-12-21').toISOString()).toBe('2026-12-20T22:00:00.000Z')
    expect(athensMidnight('2026-07-01').toISOString()).toBe('2026-06-30T21:00:00.000Z')
  })

  it('bots και εργαλεία δεν μετράνε', () => {
    expect(isBot('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)')).toBe(
      true,
    )
    expect(
      isBot('Mozilla/5.0 (Linux; Android 11) Chrome/120 Mobile Safari Chrome-Lighthouse'),
    ).toBe(true)
    expect(isBot('curl/8.4.0')).toBe(true)
    expect(isBot(null)).toBe(true)
    expect(
      isBot('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605 Safari/604.1'),
    ).toBe(false)
  })

  it('όριο ανά σύνδεση', () => {
    const allow = createRateLimiter(2, 1000)
    expect([allow('a', 0), allow('a', 10), allow('a', 20), allow('b', 20)]).toEqual([
      true,
      true,
      false,
      true,
    ])
    expect(allow('a', 1500)).toBe(true)
    // Ο ίδιος ο υπολογιστής (ανάπτυξη, tests) εξαιρείται.
    expect(['::1', '127.0.0.1', '::ffff:127.0.0.1'].every(isLocalAddress)).toBe(true)
    expect(['10.0.0.1', '85.72.1.2', 'unknown', '2a02:587::1'].some(isLocalAddress)).toBe(false)
  })
})

describe('Μετρήσεις στη βάση (πραγματικό Payload)', () => {
  let payload: Payload
  const now = new Date('2031-03-10T10:00:00.000Z')

  // Καθάρισμα με ένα ερώτημα στη βάση (ό,τι έγραψαν αυτά τα tests).
  const cleanup = async () => {
    const db = payload.db as unknown as PostgresAdapter
    const table = db.tables.visits!
    await db.drizzle
      .delete(table)
      .where(
        or(
          like(table.day, '2031-%'),
          eq(table.day, '2028-01-01'),
          eq(table.path, '/e2e-metriseis'),
        ),
      )
  }

  const rowsOf = (path: string) =>
    payload.find({
      collection: 'visits',
      where: { path: { equals: path } },
      overrideAccess: true,
    })

  beforeAll(async () => {
    payload = await getPayload({ config })
    await cleanup()
  })

  afterAll(async () => {
    await cleanup()
  })

  it('ίδια ημέρα και σελίδα: +1 στην ίδια γραμμή, όχι νέα', async () => {
    const hit = { type: 'pageview' as const, path: '/e2e-metriseis-2031', label: '' }
    await recordHit(payload, hit, now)
    await Promise.all([recordHit(payload, hit, now), recordHit(payload, hit, now)])
    const { docs } = await rowsOf('/e2e-metriseis-2031')
    expect(docs).toHaveLength(1)
    expect(docs[0]).toMatchObject({ day: '2031-03-10', type: 'pageview', count: 3 })
  })

  it('σύνολα 30 ημερών, με σύγκριση και κατάταξη', async () => {
    const at = (iso: string) => new Date(iso)
    await recordHit(
      payload,
      { type: 'pageview', path: '/', label: 'google.com' },
      at('2031-03-09T08:00:00Z'),
    )
    await recordHit(payload, { type: 'pageview', path: '/', label: '' }, at('2031-02-09T08:00:00Z'))
    await recordHit(
      payload,
      { type: 'pageview', path: '/erga', label: '' },
      at('2031-02-01T08:00:00Z'),
    )
    await recordHit(payload, { type: 'call', path: '/', label: '+302101234567' }, now)
    await recordHit(payload, { type: 'call', path: '/erga', label: '+302101234567' }, now)
    await recordHit(payload, { type: 'wizard', path: '/ti-xreiazomai', label: 'syntirisi' }, now)

    const summary = await getVisitsSummary(payload, now)
    expect(summary.from).toBe('2031-02-09')
    expect(summary.to).toBe('2031-03-10')
    expect(summary.daily).toHaveLength(30)
    expect(summary.daily[0]).toEqual({ day: '2031-02-09', views: 1 })
    expect(summary.daily.at(-1)).toEqual({ day: '2031-03-10', views: 3 })
    // 3 (/e2e-metriseis-2031) + 1 (google) + 1 (09/02). Η 01/02 είναι στις "πριν".
    expect(summary.views).toBe(5)
    expect(summary.previousViews).toBe(1)
    expect(summary.calls).toBe(2)
    expect(summary.wizard).toBe(1)
    expect(summary.topPages[0]).toMatchObject({ key: '/e2e-metriseis-2031', count: 3 })
    expect(summary.topPages[1]).toMatchObject({ key: '/', count: 2 })
    expect(summary.sources).toEqual([{ key: 'google.com', label: 'google.com', count: 1 }])
    expect(summary.phones).toEqual([{ key: '+302101234567', label: '+302101234567', count: 2 }])
    expect(summary.wizardResults[0]).toMatchObject({ key: 'syntirisi', count: 1 })
    expect(summary.wizardResults[0]?.label).not.toBe('syntirisi')
  })

  it('σβήνει ΜΟΝΟ τα σύνολα πάνω από 24 μήνες', async () => {
    await recordHit(
      payload,
      { type: 'pageview', path: '/', label: '' },
      new Date('2028-01-01T10:00:00Z'),
    )
    await purgeOldVisits(payload, now)
    const old = await payload.count({
      collection: 'visits',
      where: { day: { equals: '2028-01-01' } },
    })
    expect(old.totalDocs).toBe(0)
    expect((await rowsOf('/e2e-metriseis-2031')).totalDocs).toBe(1)
  })

  it('endpoint: μετρά επισκέπτες, όχι bots, συνδεδεμένους ή σκουπίδια', async () => {
    const browser =
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36'
    const send = (
      body: string,
      { user = null as unknown, agent = browser, ip = '10.0.0.1' } = {},
    ) =>
      trackVisit({
        payload,
        user,
        headers: new Headers({ 'user-agent': agent, 'x-forwarded-for': ip }),
        text: async () => body,
      } as unknown as Parameters<typeof trackVisit>[0])
    const hit = JSON.stringify({ type: 'pageview', path: '/e2e-metriseis', label: '' })
    const count = async () =>
      (await rowsOf('/e2e-metriseis')).docs.reduce((sum, doc) => sum + doc.count, 0)

    expect((await send(hit)).status).toBe(204)
    expect(await count()).toBe(1)

    expect((await send(hit, { agent: 'Googlebot/2.1' })).status).toBe(204)
    expect((await send(hit, { user: { id: 1, collection: 'users' } })).status).toBe(204)
    expect(await count()).toBe(1)

    expect((await send('όχι json')).status).toBe(400)
    expect((await send(JSON.stringify({ type: 'pageview', path: 'x' }))).status).toBe(400)
    expect((await send('x'.repeat(5000))).status).toBe(400)

    // 60 ανά λεπτό από την ίδια σύνδεση: μετά, 429 και καμία εγγραφή.
    const ip = '10.0.0.99'
    const statuses = []
    for (let index = 0; index < 61; index += 1) statuses.push((await send(hit, { ip })).status)
    expect(statuses.slice(0, 60).every((status) => status === 204)).toBe(true)
    expect(statuses[60]).toBe(429)
    expect(await count()).toBe(61)
  })
})
