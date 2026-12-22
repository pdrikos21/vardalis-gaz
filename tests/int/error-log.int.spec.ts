/**
 * Tests για την κεντρική καταγραφή σφαλμάτων (κύμα 7.3):
 *  - καθάρισμα από προσωπικά στοιχεία (email, τηλέφωνα, ?παράμετροι),
 *  - έλεγχος των αναφορών του browser και του CSP (τίποτα "πειραγμένο"),
 *  - το ίδιο σφάλμα γράφεται μία φορά και μετρά τις επαναλήψεις, και
 *    ξανανοίγει αν είχε σημειωθεί "Διορθώθηκε",
 *  - σφάλμα του server από το onRequestError του Next.js,
 *  - τα endpoints: 204, 400 για σκουπίδια, όριο ανά σύνδεση,
 *  - διαγραφή όσων δεν ξανασυνέβησαν για 30 ημέρες.
 */
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { reportBrowserError, reportCspViolation } from '@/endpoints/report-error'
import { onRequestError } from '@/instrumentation'
import { errorFingerprint, purgeOldErrors, recordError } from '@/lib/error-log'
import { cleanPath, parseBrowserReport, parseCspReport, redact, toEntry } from '@/lib/error-report'
import config from '@/payload.config'

describe('Προσωπικά στοιχεία', () => {
  it('σβήνονται email, τηλέφωνα και ?παράμετροι', () => {
    expect(redact('Λάθος για maria.k@example.gr στο 690 123 4567')).toBe(
      'Λάθος για [email] στο [αριθμός]',
    )
    expect(redact('fetch https://vardalis.test/api/x?token=abc#y failed')).toBe(
      'fetch https://vardalis.test/api/x failed',
    )
    expect(redact('at page.js:12:345')).toBe('at page.js:12:345')
  })

  it('μόνο η σελίδα, χωρίς ?παραμέτρους', () => {
    expect(cleanPath('http://localhost:3000/epikoinonia?eidos=prosfora#form')).toBe('/epikoinonia')
    expect(cleanPath('/ti-xreiazomai?odigos=aerio')).toBe('/ti-xreiazomai')
    expect(cleanPath(null)).toBe('/')
  })

  it('μακριά μηνύματα κόβονται', () => {
    const entry = toEntry('browser', 'x'.repeat(1000), '/', 'y'.repeat(10_000))
    expect(entry.message).toHaveLength(300)
    expect(entry.detail).toHaveLength(3000)
  })
})

describe('Αναφορές από τον browser', () => {
  it('σφάλμα JavaScript', () => {
    expect(
      parseBrowserReport({ message: 'x is undefined', path: '/erga', detail: 'at a.js:1:2' }),
    ).toEqual({
      source: 'browser',
      message: 'x is undefined',
      path: '/erga',
      detail: 'at a.js:1:2',
    })
    for (const bad of [null, 'x', { message: '', path: '/' }, { message: 'x', path: 'erga' }]) {
      expect(parseBrowserReport(bad)).toBe(null)
    }
  })

  it('παραβίαση του CSP: μόνο το site που μπλοκαρίστηκε', () => {
    const entry = parseCspReport({
      'csp-report': {
        'document-uri': 'http://localhost:3000/erga?page=2',
        'violated-directive': 'frame-src https://www.youtube-nocookie.com',
        'effective-directive': 'frame-src',
        'blocked-uri': 'https://kako.test/path?secret=1',
        'source-file': 'http://localhost:3000/_next/static/chunks/app.js',
        'line-number': 12,
      },
    })
    expect(entry).toMatchObject({
      source: 'csp',
      message: 'frame-src: https://kako.test',
      path: '/erga',
    })
    expect(entry?.detail).toContain('/_next/static/chunks/app.js:12')
    expect(parseCspReport({ 'csp-report': {} })).toBe(null)
    expect(parseCspReport({ other: 1 })).toBe(null)
  })
})

describe('Καταγραφή στη βάση (πραγματικό Payload)', () => {
  let payload: Payload
  const MARK = 'E2E-SFALMA'

  const find = async (message: string) =>
    (
      await payload.find({
        collection: 'error-logs',
        where: { message: { like: message } },
        overrideAccess: true,
      })
    ).docs

  const cleanup = () =>
    payload.delete({ collection: 'error-logs', where: { message: { like: MARK } } })

  beforeAll(async () => {
    payload = await getPayload({ config })
    await cleanup()
  })

  afterAll(cleanup)

  it('το ίδιο σφάλμα: μία γραμμή, με "Πόσες φορές" και "Τελευταία φορά"', async () => {
    const entry = toEntry('browser', `${MARK} επανάληψη`, '/erga', 'at a.js:1:2')
    const first = new Date('2026-12-22T10:00:00.000Z')
    const later = new Date('2026-12-22T11:30:00.000Z')
    expect(await recordError(payload, entry, first)).toBe(true)
    await recordError(payload, entry, later)
    await recordError(payload, entry, later)

    const [doc, ...others] = await find(`${MARK} επανάληψη`)
    expect(others).toHaveLength(0)
    expect(doc).toMatchObject({ count: 3, source: 'browser', path: '/erga', resolved: false })
    expect(doc?.firstSeen).toBe(first.toISOString())
    expect(doc?.lastSeen).toBe(later.toISOString())
    expect(doc?.fingerprint).toBe(errorFingerprint(entry))
  })

  it('"Διορθώθηκε" ξανανοίγει αν το σφάλμα ξανασυμβεί', async () => {
    const entry = toEntry('browser', `${MARK} διορθώθηκε`, '/', '')
    await recordError(payload, entry)
    const [doc] = await find(`${MARK} διορθώθηκε`)
    await payload.update({ collection: 'error-logs', id: doc!.id, data: { resolved: true } })
    await recordError(payload, entry)
    const [again] = await find(`${MARK} διορθώθηκε`)
    expect(again).toMatchObject({ resolved: false, count: 2 })
  })

  it('σφάλμα του server από το Next.js (onRequestError)', async () => {
    // Όπως στον Node.js server του Next.js.
    vi.stubEnv('NEXT_RUNTIME', 'nodejs')
    const error = Object.assign(new Error(`${MARK} server για test@vardalis.test`), {
      digest: '4242',
    })
    await onRequestError(
      error,
      { path: '/ypiresies?x=1', method: 'GET', headers: {} },
      {
        routerKind: 'App Router',
        routePath: '/ypiresies',
        routeType: 'render',
        renderSource: 'react-server-components',
        revalidateReason: undefined,
      },
    )
    vi.unstubAllEnvs()
    const [doc] = await find(`${MARK} server`)
    expect(doc).toMatchObject({ source: 'server', path: '/ypiresies' })
    // Το email σβήστηκε, ο κωδικός (digest) κρατήθηκε για αναζήτηση.
    expect(doc?.message).toBe(`${MARK} server για [email]`)
    expect(doc?.detail).toContain('Κωδικός (digest): 4242')
    expect(doc?.detail).toContain('GET render /ypiresies')
  })

  it('endpoints: 204, 400 για σκουπίδια, και όριο ανά σύνδεση', async () => {
    const send = (handler: typeof reportBrowserError, body: string, ip = '10.0.0.5') =>
      handler({
        payload,
        headers: new Headers({ 'x-forwarded-for': ip }),
        text: async () => body,
      } as unknown as Parameters<typeof reportBrowserError>[0])

    const browser = JSON.stringify({ message: `${MARK} endpoint`, path: '/erga', detail: '' })
    expect((await send(reportBrowserError, browser)).status).toBe(204)
    expect((await find(`${MARK} endpoint`))[0]?.count).toBe(1)

    const csp = JSON.stringify({
      'csp-report': {
        'document-uri': 'http://localhost/epikoinonia',
        'effective-directive': 'script-src-elem',
        'violated-directive': 'script-src-elem',
        'blocked-uri': `https://${MARK.toLowerCase()}.test/x.js`,
      },
    })
    expect((await send(reportCspViolation, csp)).status).toBe(204)
    expect(await find('e2e-sfalma.test')).toHaveLength(1)

    expect((await send(reportBrowserError, 'όχι json')).status).toBe(400)
    expect((await send(reportBrowserError, '{}')).status).toBe(400)
    expect((await send(reportBrowserError, 'x'.repeat(10_000))).status).toBe(400)

    const statuses = []
    for (let index = 0; index < 31; index += 1) {
      statuses.push((await send(reportBrowserError, browser, '10.0.0.77')).status)
    }
    expect(statuses.slice(0, 30).every((status) => status === 204)).toBe(true)
    expect(statuses[30]).toBe(429)
  })

  it('σβήνονται όσα δεν ξανασυνέβησαν για 30 ημέρες', async () => {
    const now = new Date('2027-03-01T10:00:00.000Z')
    await recordError(
      payload,
      toEntry('server', `${MARK} παλιό`, '/', ''),
      new Date('2027-01-15T10:00:00.000Z'),
    )
    await recordError(
      payload,
      toEntry('server', `${MARK} πρόσφατο`, '/', ''),
      new Date('2027-02-20T10:00:00.000Z'),
    )
    await purgeOldErrors(payload, now)
    expect(await find(`${MARK} παλιό`)).toHaveLength(0)
    expect(await find(`${MARK} πρόσφατο`)).toHaveLength(1)
  })
})
