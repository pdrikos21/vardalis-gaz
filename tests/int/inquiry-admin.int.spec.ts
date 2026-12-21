/**
 * Tests για τα αιτήματα στην καθημερινή δουλειά (κύμα 6.1):
 *  - CSV για το ελληνικό Excel (BOM, ";", εισαγωγικά, ώρα Ελλάδας) και
 *    προστασία από "τύπους" μέσα στα κελιά (CSV injection),
 *  - "πριν από 2 ώρες",
 *  - αυτόματη διαγραφή παλιών αιτημάτων (24 μήνες, spam 30 ημέρες),
 *  - η εξαγωγή μέσω API μόνο για συνδεδεμένους.
 */
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { exportInquiries } from '@/endpoints/export-inquiries'
import {
  csvCell,
  csvFilename,
  formatAthensDateTime,
  inquiriesToCsv,
  INQUIRY_RETENTION_MONTHS,
  purgeOldInquiries,
  retentionCutoffs,
  SPAM_RETENTION_DAYS,
  timeAgo,
} from '@/lib/inquiry-admin'
import config from '@/payload.config'

const row = {
  id: 42,
  createdAt: '2026-12-21T11:40:00.000Z',
  kind: 'repair' as const,
  status: 'new' as const,
  name: 'Μαρία Κ. E2E',
  phone: '690 123 4567',
  email: 'maria@vardalis.test',
  area: 'Νίκαια',
  service: 'Συντήρηση λέβητα',
  message: 'Ο λέβητας δεν ανάβει.\nΔείχνει "E10".',
  notes: null,
}

describe('CSV για το Excel', () => {
  it('BOM, επικεφαλίδες στα ελληνικά, ";" και αλλαγή γραμμής Windows', () => {
    const csv = inquiriesToCsv([row])
    expect(csv.startsWith('\uFEFF')).toBe(true)
    const [header, line, end] = csv.slice(1).split('\r\n')
    expect(header).toBe(
      '"Αρ.";"Ημερομηνία";"Είδος";"Κατάσταση";"Όνομα";"Τηλέφωνο";"Email";"Περιοχή";"Υπηρεσία";"Μήνυμα";"Σημειώσεις"',
    )
    expect(line).toContain('"42";"21/12/2026 13:40";"Βλάβη ή επισκευή";"Νέο";"Μαρία Κ. E2E"')
    // Εισαγωγικά διπλά, αλλαγή γραμμής μέσα στο κελί, κενό για ό,τι λείπει.
    expect(line).toContain('"Ο λέβητας δεν ανάβει.\nΔείχνει ""E10""."')
    expect(line.endsWith(';""')).toBe(true)
    expect(end).toBe('')
  })

  it('ασφάλεια: κελί που μοιάζει με τύπο του Excel δεν εκτελείται', () => {
    expect(csvCell('=HYPERLINK("http://kako.test")')).toBe('"\'=HYPERLINK(""http://kako.test"")"')
    for (const start of ['+', '-', '@', '\t']) {
      expect(csvCell(`${start}1`)).toBe(`"'${start}1"`)
    }
    expect(csvCell('690 123 4567')).toBe('"690 123 4567"')
  })

  it('ώρα Ελλάδας, και θερινή ώρα', () => {
    expect(formatAthensDateTime('2026-12-21T22:30:00.000Z')).toBe('22/12/2026 00:30')
    expect(formatAthensDateTime('2026-07-01T09:05:00.000Z')).toBe('01/07/2026 12:05')
  })

  it('όνομα αρχείου με την ημερομηνία', () => {
    expect(csvFilename(new Date('2026-12-21T23:30:00.000Z'))).toBe('aitimata-2026-12-22.csv')
  })
})

describe('"Πριν από..."', () => {
  const now = new Date('2026-12-21T12:00:00.000Z')
  const ago = (ms: number) => timeAgo(new Date(now.getTime() - ms), now)

  it('λεπτά, ώρες, ημέρες', () => {
    expect(ago(20_000)).toBe('μόλις τώρα')
    expect(ago(5 * 60_000)).toBe('πριν από 5 λεπτά')
    expect(ago(2 * 3_600_000)).toBe('πριν από 2 ώρες')
    expect(ago(26 * 3_600_000)).toBe('χθες')
    expect(ago(3 * 86_400_000)).toBe('πριν από 3 ημέρες')
  })
})

describe('Όριο διατήρησης', () => {
  it('24 μήνες για όλα, 30 ημέρες για τα spam', () => {
    const { all, spam } = retentionCutoffs(new Date('2026-12-21T12:00:00.000Z'))
    expect(INQUIRY_RETENTION_MONTHS).toBe(24)
    expect(SPAM_RETENTION_DAYS).toBe(30)
    expect(all.toISOString()).toBe('2024-12-21T12:00:00.000Z')
    expect(spam.toISOString()).toBe('2026-11-21T12:00:00.000Z')
  })
})

describe('Διαγραφή και εξαγωγή (πραγματικό Payload)', () => {
  let payload: Payload
  const now = new Date()
  const daysAgo = (days: number) => new Date(now.getTime() - days * 86_400_000).toISOString()

  /** Ένα αίτημα δοκιμής με συγκεκριμένη ημερομηνία. */
  const create = (name: string, createdAt: string, status: 'new' | 'spam' = 'new') =>
    payload.create({
      collection: 'inquiries',
      data: {
        kind: 'quote',
        name,
        phone: '6901234567',
        message: 'Δοκιμαστικό αίτημα για τα tests.',
        status,
        createdAt,
      },
    })

  const exists = async (name: string) =>
    (await payload.count({ collection: 'inquiries', where: { name: { equals: name } } }))
      .totalDocs > 0

  beforeAll(async () => {
    payload = await getPayload({ config })
    await payload.delete({ collection: 'inquiries', where: { name: { like: 'Διατήρηση E2E' } } })
  })

  afterAll(async () => {
    await payload.delete({ collection: 'inquiries', where: { name: { like: 'Διατήρηση E2E' } } })
  })

  it('σβήνει ΜΟΝΟ ό,τι πέρασε το όριο', async () => {
    await create('Διατήρηση E2E παλιό', daysAgo(25 * 31))
    await create('Διατήρηση E2E πρόσφατο', daysAgo(300))
    await create('Διατήρηση E2E παλιό spam', daysAgo(40), 'spam')
    await create('Διατήρηση E2E νέο spam', daysAgo(5), 'spam')

    expect(await purgeOldInquiries(payload, now)).toBeGreaterThanOrEqual(2)
    expect(await exists('Διατήρηση E2E παλιό')).toBe(false)
    expect(await exists('Διατήρηση E2E παλιό spam')).toBe(false)
    expect(await exists('Διατήρηση E2E πρόσφατο')).toBe(true)
    expect(await exists('Διατήρηση E2E νέο spam')).toBe(true)
  })

  it('εξαγωγή: 401 χωρίς σύνδεση, CSV με το αίτημα για συνδεδεμένο', async () => {
    const request = (user: unknown, query = '') =>
      exportInquiries({
        payload,
        user,
        url: `http://localhost/api/inquiries/export${query}`,
      } as Parameters<typeof exportInquiries>[0])

    expect((await request(null)).status).toBe(401)

    const user = { id: 1, collection: 'users', role: 'admin', email: 'e2e@vardalis.test' }
    const response = await request(user, '?status=new')
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('text/csv; charset=utf-8')
    expect(response.headers.get('content-disposition')).toMatch(
      /^attachment; filename="aitimata-\d{4}-\d{2}-\d{2}\.csv"$/,
    )
    expect(response.headers.get('cache-control')).toBe('no-store')
    const csv = await response.text()
    expect(csv).toContain('"Διατήρηση E2E πρόσφατο"')
    // Μόνο τα "Νέα": το spam δεν μπαίνει.
    expect(csv).not.toContain('Διατήρηση E2E νέο spam')
  })
})
