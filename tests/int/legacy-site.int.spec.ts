/**
 * Tests για το μενού, το footer και τα στοιχεία επικοινωνίας από το παλιό
 * site (κύμα 8.3). Ο κανόνας: ΜΟΝΟ ΠΡΟΣΘΗΚΕΣ, ό,τι έχει γραφτεί στο admin
 * δεν αλλάζει ποτέ.
 */
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'

import {
  importLegacySite,
  LEGACY_CONTACT,
  planContact,
  planNavigation,
  type SiteDocs,
} from '../../scripts/legacy/site'

const DOCS: SiteDocs = {
  categories: [
    { id: 11, title: 'Φυσικό αέριο και υγραέριο' },
    { id: 12, title: 'Θέρμανση και ενέργεια' },
  ],
  profile: 21,
  partners: 22,
}
const custom = (label: string, url: string) => ({ label, type: 'custom' as const, url })
const CTA = { enabled: true, ...custom('Ζητήστε προσφορά', '/epikoinonia') }

describe('Το σχέδιο του μενού', () => {
  it('το "Υπηρεσίες" παίρνει υπομενού και το "Η εταιρεία" μπαίνει πριν από την Επικοινωνία', () => {
    const plan = planNavigation(
      {
        header: [
          custom('Υπηρεσίες', '/ypiresies'),
          custom('Έργα', '/erga'),
          custom('ΕΠΙΚΟΙΝΩΝΙΑ', '/epikoinonia'),
        ],
        cta: CTA,
      },
      DOCS,
    )
    expect(plan.header.map((item) => item.label)).toEqual([
      'Υπηρεσίες',
      'Έργα',
      'Η εταιρεία',
      'ΕΠΙΚΟΙΝΩΝΙΑ',
    ])
    expect(plan.header[0]!.children).toEqual([
      {
        label: 'Φυσικό αέριο και υγραέριο',
        type: 'reference',
        reference: { relationTo: 'service-categories', value: 11 },
        newTab: false,
      },
      {
        label: 'Θέρμανση και ενέργεια',
        type: 'reference',
        reference: { relationTo: 'service-categories', value: 12 },
        newTab: false,
      },
    ])
    const company = plan.header[2]!
    expect(company.reference).toEqual({ relationTo: 'pages', value: 21 })
    expect(company.children?.map((link) => link.label)).toEqual(['Προφίλ', 'Συνεργάτες'])
    expect(plan.footerColumns.map((column) => column.title)).toEqual(['Υπηρεσίες', 'Η εταιρεία'])
    expect(plan.changes).toHaveLength(3)
  })

  it('δεν αλλάζει ό,τι υπάρχει: υπομενού, "Η εταιρεία" και footer μένουν ως έχουν', () => {
    const current = {
      header: [
        { ...custom('Υπηρεσίες', '/ypiresies'), children: [custom('Λέβητες', '/katigories/x')] },
        custom('Η Εταιρεία', '/profil'),
      ],
      footerColumns: [{ title: 'Δική μου στήλη', links: [custom('Έργα', '/erga')] }],
      cta: { enabled: false, ...custom('Κλείστε ραντεβού', '/epikoinonia') },
    }
    const plan = planNavigation(current, DOCS)
    expect(plan.changes).toEqual([])
    expect(plan.header).toEqual(current.header)
    expect(plan.footerColumns).toEqual(current.footerColumns)
    expect(plan.cta).toEqual(current.cta)
  })

  it('κενό μενού: "Υπηρεσίες", "Η εταιρεία" και κουμπί δράσης, με όριο 7 επιλογές', () => {
    const empty = planNavigation({}, DOCS)
    expect(empty.header.map((item) => item.label)).toEqual(['Υπηρεσίες', 'Η εταιρεία'])
    expect(empty.cta).toMatchObject({
      enabled: true,
      label: 'Ζητήστε προσφορά',
      url: '/epikoinonia?eidos=prosfora',
    })
    const full = {
      header: Array.from({ length: 7 }, (_, index) => custom(`Επιλογή ${index}`, '/')),
    }
    expect(planNavigation(full, DOCS).header).toHaveLength(7)
  })
})

describe('Τα στοιχεία επικοινωνίας', () => {
  it('συμπληρώνονται μόνο τα κενά πεδία', () => {
    const empty = planContact({})
    expect(empty.data.phones).toEqual([LEGACY_CONTACT.phone])
    expect(empty.data.emails).toEqual([LEGACY_CONTACT.email])
    expect(empty.data.address).toEqual(LEGACY_CONTACT.address)

    const partial = planContact({
      phones: [{ number: '210 0000000' }],
      address: { street: 'Άλλη οδός 1', city: '', postalCode: null },
    })
    expect(partial.data.phones).toBeUndefined()
    expect(partial.data.emails).toEqual([LEGACY_CONTACT.email])
    expect(partial.data.address).toMatchObject({
      street: 'Άλλη οδός 1',
      city: 'Αθήνα',
      postalCode: '114 75',
    })
  })
})

describe('Στη βάση', () => {
  let payload: Payload
  let navigation: Awaited<ReturnType<Payload['findGlobal']>>
  let contact: Awaited<ReturnType<Payload['findGlobal']>>
  let categoryId: number

  beforeAll(async () => {
    payload = await getPayload({ config })
    // Τα globals μοιράζονται με άλλα tests: κρατάμε τα τωρινά για επαναφορά.
    navigation = await payload.findGlobal({ slug: 'navigation', depth: 0 })
    contact = await payload.findGlobal({ slug: 'contact', depth: 0 })
    await payload.updateGlobal({
      slug: 'navigation',
      data: { header: [custom('Υπηρεσίες', '/ypiresies')], footerColumns: [], cta: CTA },
    })
    await payload.updateGlobal({
      slug: 'contact',
      data: { phones: [], emails: [], address: { street: null, city: null, postalCode: null } },
    })
    const category = await payload.create({
      collection: 'service-categories',
      data: { title: 'Κατηγορία μενού', slug: 'legacy-site-test-katigoria' },
    })
    categoryId = category.id
  })

  afterAll(async () => {
    const { id: _n, ...nav } = navigation as { id?: unknown }
    const { id: _c, ...rest } = contact as { id?: unknown }
    // Αν τα αρχικά δεν περνούν τον έλεγχο του admin (π.χ. κενό κουμπί δράσης
    // σε καινούργια βάση δοκιμών), μένουν αυτά του test: δεν πειράζει κανένα.
    await payload.updateGlobal({ slug: 'navigation', data: nav as never }).catch(() => {})
    await payload.updateGlobal({ slug: 'contact', data: rest as never }).catch(() => {})
    await payload.delete({ collection: 'service-categories', id: categoryId })
  })

  it('προσθέτει μία φορά, και τη δεύτερη δεν αλλάζει τίποτα', async () => {
    const first = await importLegacySite({
      payload,
      categorySlugs: ['legacy-site-test-katigoria'],
    })
    expect(first).toContain('Μενού: υπομενού στο "Υπηρεσίες" (1 κατηγορίες)')
    expect(first).toContain(`Επικοινωνία: τηλέφωνο ${LEGACY_CONTACT.phone.number}`)

    const saved = await payload.findGlobal({ slug: 'navigation', depth: 0 })
    expect(saved.header?.[0]?.children?.[0]?.reference).toEqual({
      relationTo: 'service-categories',
      value: categoryId,
    })
    const savedContact = await payload.findGlobal({ slug: 'contact', depth: 0 })
    expect(savedContact.address?.street).toBe(LEGACY_CONTACT.address.street)

    expect(
      await importLegacySite({ payload, categorySlugs: ['legacy-site-test-katigoria'] }),
    ).toEqual([])
  })
})
