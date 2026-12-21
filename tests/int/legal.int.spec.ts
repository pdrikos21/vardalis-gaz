/**
 * Tests για την "Πολιτική απορρήτου" και τους "Όρους χρήσης" (κύμα 6.3):
 *  - οι {θέσεις} συμπληρώνονται παντού στο κείμενο (και στα links),
 *  - το έτοιμο κείμενο χρησιμοποιεί ΜΟΝΟ γνωστές θέσεις (καμία
 *    ορθογραφική) και λέει τους πραγματικούς χρόνους διατήρησης,
 *  - χωρίς στοιχεία στο CMS, το κείμενο παραπέμπει στην "Επικοινωνία",
 *  - στο πραγματικό CMS: το έτοιμο κείμενο όσο δεν υπάρχει δικό τους, το
 *    δικό τους μόλις αποθηκευτεί,
 *  - οι σελίδες είναι δεσμευμένες διαδρομές και μπαίνουν στο sitemap.
 */
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { INQUIRY_RETENTION_MONTHS, SPAM_RETENTION_DAYS } from '@/lib/inquiry-admin'
import {
  fillPlaceholders,
  LEGAL_DEFAULT_UPDATED,
  LEGAL_PLACEHOLDERS,
  legalValues,
  lexical,
  placeholdersIn,
} from '@/lib/legal'
import { DEFAULT_PRIVACY, DEFAULT_TERMS } from '@/lib/legal-texts'
import { RESERVED_PAGE_SLUGS } from '@/lib/routes'
import { DEFAULT_CHROME, type SiteChrome } from '@/lib/site-chrome'
import { STATIC_PATHS } from '@/lib/sitemap'
import config from '@/payload.config'
import type { Legal } from '@/payload-types'

type LegalContent = NonNullable<Legal['privacy']>['content']

/** Όλο το κείμενο ενός εγγράφου του editor, σε μία γραμμή. */
function plain(node: unknown): string {
  if (Array.isArray(node)) return node.map(plain).join(' ')
  if (typeof node !== 'object' || node === null) return ''
  const { text, ...rest } = node as Record<string, unknown>
  return [typeof text === 'string' ? text : '', plain(Object.values(rest))].join(' ')
}

const chrome: SiteChrome = {
  ...DEFAULT_CHROME,
  siteName: 'Vardalis Gaz',
  company: { ...DEFAULT_CHROME.company, legalName: 'ΒΑΡΔΑΛΗΣ ΑΕ' },
  emails: [{ label: null, email: 'info@vardalis.test' }],
  phone: { href: 'tel:+302101234567', display: '210 123 4567' },
  address: {
    street: 'Λεωφ. Ειρήνης 10',
    city: 'Νίκαια',
    postalCode: '18450',
    mapUrl: null,
    latitude: null,
    longitude: null,
  },
}

describe('Θέσεις στο κείμενο', () => {
  it('συμπληρώνονται σε κάθε κόμβο, και τα άγνωστα μένουν όπως είναι', () => {
    const state = lexical.doc(
      lexical.h2('Επικοινωνία με {επωνυμία}'),
      lexical.p('Γράψτε στο ', { link: '/x', text: '{email}' }, ' για {άγνωστο}.'),
    )
    const filled = fillPlaceholders(state, legalValues(chrome))
    expect(plain(filled)).toContain('Επικοινωνία με ΒΑΡΔΑΛΗΣ ΑΕ')
    expect(plain(filled)).toContain('info@vardalis.test')
    expect(plain(filled)).toContain('{άγνωστο}')
    // Το αρχικό δεν αλλάζει.
    expect(plain(state)).toContain('{email}')
  })

  it('οι τιμές: στοιχεία από το CMS, χρόνοι από τον κώδικα', () => {
    expect(legalValues(chrome)).toEqual({
      επωνυμία: 'ΒΑΡΔΑΛΗΣ ΑΕ',
      διεύθυνση: 'Λεωφ. Ειρήνης 10, 18450 Νίκαια',
      email: 'info@vardalis.test',
      τηλέφωνο: '210 123 4567',
      διατήρηση: `${INQUIRY_RETENTION_MONTHS} μήνες`,
      'διατήρηση-spam': `${SPAM_RETENTION_DAYS} ημέρες`,
      'διατήρηση-μετρήσεων': '24 μήνες',
    })
  })

  it('χωρίς στοιχεία στο CMS: το όνομα του site και παραπομπή στην Επικοινωνία', () => {
    const values = legalValues(DEFAULT_CHROME)
    expect(values.επωνυμία).toBe(DEFAULT_CHROME.siteName)
    expect(values.email).toMatch(/Επικοινωνία/)
    expect(values.διεύθυνση).toMatch(/Επικοινωνία/)
  })
})

describe('Το έτοιμο κείμενο', () => {
  it('μόνο γνωστές θέσεις (καμία ορθογραφική)', () => {
    for (const state of [DEFAULT_PRIVACY, DEFAULT_TERMS]) {
      const used = placeholdersIn(plain(state))
      expect(used.length).toBeGreaterThan(0)
      for (const name of used) expect(Object.keys(LEGAL_PLACEHOLDERS)).toContain(name)
    }
  })

  it('λέει τους πραγματικούς χρόνους διατήρησης και τα δικαιώματα', () => {
    const privacy = plain(fillPlaceholders(DEFAULT_PRIVACY, legalValues(chrome)))
    expect(privacy).toContain('σβήνονται αυτόματα 24 μήνες μετά την αποστολή')
    expect(privacy).toContain('μετά από 30 ημέρες')
    expect(privacy).toContain('Αρχή Προστασίας Δεδομένων')
    expect(privacy).not.toMatch(/\{[^}]+\}/)
    const terms = plain(fillPlaceholders(DEFAULT_TERMS, legalValues(chrome)))
    expect(terms).toContain('112')
    expect(terms).not.toMatch(/\{[^}]+\}/)
  })
})

describe('Νομικά κείμενα στο CMS (πραγματικό Payload)', () => {
  let payload: Payload

  const reset = () =>
    payload.updateGlobal({
      slug: 'legal',
      data: {
        privacy: { content: null, updatedOn: null },
        terms: { content: null, updatedOn: null },
      },
    })

  beforeAll(async () => {
    payload = await getPayload({ config })
    await reset()
  })

  afterAll(async () => {
    await reset()
  })

  it('χωρίς δικό τους κείμενο: το έτοιμο, με την αρχική ημερομηνία', async () => {
    const legal = await payload.findGlobal({ slug: 'legal', overrideAccess: false })
    expect(legal.privacy?.content).toEqual(DEFAULT_PRIVACY)
    expect(legal.terms?.content).toEqual(DEFAULT_TERMS)
    expect(legal.privacy?.updatedOn).toBe(LEGAL_DEFAULT_UPDATED)
  })

  it('με δικό τους κείμενο: αυτό, και η δική τους ημερομηνία', async () => {
    const own = lexical.doc(lexical.p('Δικό μας κείμενο για {επωνυμία}.'))
    await payload.updateGlobal({
      slug: 'legal',
      data: {
        privacy: { content: own as LegalContent, updatedOn: '2027-01-15T10:00:00.000Z' },
      },
    })
    const legal = await payload.findGlobal({ slug: 'legal', overrideAccess: false })
    expect(plain(legal.privacy?.content)).toContain('Δικό μας κείμενο για {επωνυμία}.')
    expect(legal.privacy?.updatedOn).toBe('2027-01-15T10:00:00.000Z')
    // Οι Όροι μένουν στο έτοιμο κείμενο.
    expect(legal.terms?.content).toEqual(DEFAULT_TERMS)
  })

  it('μόνο ο Διαχειριστής αλλάζει τα νομικά κείμενα', async () => {
    await expect(
      payload.updateGlobal({
        slug: 'legal',
        data: { terms: { updatedOn: '2027-01-01T10:00:00.000Z' } },
        overrideAccess: false,
      }),
    ).rejects.toThrow()
  })
})

describe('Διαδρομές', () => {
  it('δεσμευμένες για τον Page Builder και μέσα στο sitemap', () => {
    for (const slug of ['politiki-aporritou', 'oroi-xrisis'] as const) {
      expect(RESERVED_PAGE_SLUGS).toContain(slug)
      expect(STATIC_PATHS).toContain(`/${slug}`)
    }
  })
})
