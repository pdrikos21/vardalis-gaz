/**
 * Integration tests για τα globals: Ρυθμίσεις site, Επικοινωνία & ωράριο,
 * Μενού. Δικαιώματα και κανόνες εγκυρότητας, σε πραγματικό Payload.
 */
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { SKIP_LAST_ADMIN_GUARD } from '@/hooks/userRoles'
import type { Service, ServiceCategory, User } from '@/payload-types'
import config from '@/payload.config'

let payload: Payload
let admin: User
let editor: User
let category: ServiceCategory
let service: Service

const EMAILS = ['globals-admin@vardalis.test', 'globals-editor@vardalis.test']

/** Επιστρέφει όλα τα μηνύματα σφάλματος μιας ενέργειας που ΠΡΕΠΕΙ να αποτύχει. */
async function rejectionMessage(promise: Promise<unknown>): Promise<string> {
  try {
    await promise
  } catch (error) {
    const err = error as { message: string; data?: { errors?: { message: string }[] } }
    return [err.message, ...(err.data?.errors ?? []).map((e) => e.message)].join(' | ')
  }
  throw new Error('Αναμενόταν απόρριψη, αλλά η ενέργεια πέτυχε.')
}

/** Αλλαγή της Επικοινωνίας ως Διαχειριστής (με όλους τους ελέγχους). */
const updateContact = (data: Record<string, unknown>) =>
  payload.updateGlobal({ slug: 'contact', data, overrideAccess: false, user: admin })

const updateNavigation = (data: Record<string, unknown>) =>
  payload.updateGlobal({ slug: 'navigation', data, overrideAccess: false, user: admin })

describe('Globals', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    await payload.delete({
      collection: 'users',
      where: { email: { in: EMAILS } },
      context: { [SKIP_LAST_ADMIN_GUARD]: true },
    })
    const password = 'Globals-Test-2026!'
    admin = await payload.create({
      collection: 'users',
      data: { email: EMAILS[0], password, role: 'admin' },
    })
    editor = await payload.create({
      collection: 'users',
      data: { email: EMAILS[1], password, role: 'editor' },
    })
    category = await payload.create({
      collection: 'service-categories',
      data: { title: 'Κατηγορία Μενού Δοκιμής' },
    })
    service = await payload.create({
      collection: 'services',
      data: { title: 'Υπηρεσία Μενού Δοκιμής', category: category.id, excerpt: 'Δοκιμή.' },
    })
  })

  afterAll(async () => {
    // Τα globals επιστρέφουν άδεια, ώστε να μη μένουν δεδομένα για άλλα tests.
    await payload.updateGlobal({
      slug: 'contact',
      data: { phones: [], emails: [], openingHours: [], social: [] },
    })
    await payload.updateGlobal({
      slug: 'navigation',
      data: { header: [], footerColumns: [] },
    })
    await payload.delete({ collection: 'services', id: service.id })
    await payload.delete({ collection: 'service-categories', id: category.id })
    await payload.delete({
      collection: 'users',
      where: { email: { in: EMAILS } },
      context: { [SKIP_LAST_ADMIN_GUARD]: true },
    })
  })

  describe('Δικαιώματα', () => {
    it('ο επισκέπτης διαβάζει τις ρυθμίσεις (με τις προεπιλογές)', async () => {
      const settings = await payload.findGlobal({ slug: 'site-settings', overrideAccess: false })
      expect(settings.siteName).toBe('Vardalis Gaz')
    })

    it('ο Συντάκτης ΔΕΝ αλλάζει ρυθμίσεις', async () => {
      const message = await rejectionMessage(
        payload.updateGlobal({
          slug: 'site-settings',
          data: { siteName: 'Hacked' },
          overrideAccess: false,
          user: editor,
        }),
      )
      expect(message).toMatch(/not allowed/i)
    })

    it('ο Διαχειριστής αλλάζει ρυθμίσεις', async () => {
      const updated = await payload.updateGlobal({
        slug: 'site-settings',
        data: { tagline: 'Ενεργειακές λύσεις' },
        overrideAccess: false,
        user: admin,
      })
      expect(updated.tagline).toBe('Ενεργειακές λύσεις')
    })

    it('ανακοίνωση: όταν εμφανίζεται, χρειάζεται κείμενο', async () => {
      const message = await rejectionMessage(
        payload.updateGlobal({
          slug: 'site-settings',
          // text: '' ρητά: το test δεν εξαρτάται από κείμενο που άφησε άλλο test στη βάση.
          data: { announcement: { enabled: true, text: '' } },
          overrideAccess: false,
          user: admin,
        }),
      )
      expect(message).toMatch(/κείμενο της ανακοίνωσης/)
    })
  })

  describe('Επικοινωνία & ωράριο', () => {
    it('αποθηκεύει πλήρη στοιχεία επικοινωνίας', async () => {
      const contact = await updateContact({
        phones: [{ label: 'Γραφείο', number: '210 123 4567' }],
        emails: [{ label: 'Πληροφορίες', email: 'info@vardalis.test' }],
        address: { street: 'Οδός Δοκιμής 1', city: 'Νίκαια', postalCode: '184 50' },
        openingHours: [
          { days: ['mon', 'tue', 'wed', 'thu', 'fri'], open: '08:00', close: '17:00' },
          { days: ['sat', 'sun'], closed: true },
        ],
        social: [{ platform: 'facebook', url: 'https://www.facebook.com/example' }],
        company: { vatNumber: '090000045' },
      })
      expect(contact.phones?.[0]?.number).toBe('210 123 4567')
      expect(contact.openingHours).toHaveLength(2)
    })

    it('απορρίπτει μη έγκυρο τηλέφωνο', async () => {
      const message = await rejectionMessage(updateContact({ phones: [{ number: '12345' }] }))
      expect(message).toMatch(/Μη έγκυρο τηλέφωνο/)
    })

    it('απορρίπτει μη έγκυρο ΑΦΜ', async () => {
      const message = await rejectionMessage(updateContact({ company: { vatNumber: '090000046' } }))
      expect(message).toMatch(/Μη έγκυρος ΑΦΜ/)
    })

    it('απορρίπτει ώρα κλεισίματος πριν από το άνοιγμα', async () => {
      const message = await rejectionMessage(
        updateContact({ openingHours: [{ days: ['mon'], open: '17:00', close: '08:00' }] }),
      )
      expect(message).toMatch(/μετά την ώρα ανοίγματος/)
    })

    it('απορρίπτει την ίδια ημέρα σε δύο γραμμές', async () => {
      const message = await rejectionMessage(
        updateContact({
          openingHours: [
            { days: ['mon', 'tue'], open: '08:00', close: '17:00' },
            { days: ['tue'], open: '09:00', close: '13:00' },
          ],
        }),
      )
      expect(message).toMatch(/Τρίτη υπάρχει σε δύο γραμμές/)
    })

    it('απορρίπτει social link που δεν είναι https', async () => {
      const message = await rejectionMessage(
        updateContact({ social: [{ platform: 'instagram', url: 'javascript:alert(1)' }] }),
      )
      expect(message).toMatch(/https:\/\//)
    })
  })

  describe('Μενού', () => {
    it('αποθηκεύει μενού με υπομενού, link σε υπηρεσία και κουμπί δράσης', async () => {
      const nav = await updateNavigation({
        header: [
          {
            label: 'Υπηρεσίες',
            type: 'custom',
            url: '/ypiresies',
            children: [
              {
                label: 'Υπηρεσία δοκιμής',
                type: 'reference',
                reference: { relationTo: 'services', value: service.id },
              },
            ],
          },
          { label: 'Επικοινωνία', type: 'custom', url: '/epikoinonia' },
        ],
        cta: { enabled: true, label: 'Ζητήστε προσφορά', type: 'custom', url: '/prosfora' },
        footerColumns: [
          {
            title: 'Εταιρεία',
            links: [{ label: 'Κλήση', type: 'custom', url: 'tel:+302101234567' }],
          },
        ],
      })
      expect(nav.header).toHaveLength(2)
      expect(nav.header?.[0]?.children?.[0]?.reference).toBeTruthy()
    })

    it('απορρίπτει επικίνδυνο link (javascript:)', async () => {
      const message = await rejectionMessage(
        updateNavigation({
          header: [{ label: 'Κακό', type: 'custom', url: 'javascript:alert(1)' }],
        }),
      )
      expect(message).toMatch(/Μη έγκυρη διεύθυνση/)
    })

    it('απαιτεί σελίδα όταν ο προορισμός είναι "Σελίδα από το CMS"', async () => {
      const message = await rejectionMessage(
        updateNavigation({ header: [{ label: 'Χωρίς σελίδα', type: 'reference' }] }),
      )
      expect(message).toMatch(/Διάλεξε σελίδα/)
    })

    it('το κύριο μενού έχει έως 7 επιλογές', async () => {
      const header = Array.from({ length: 8 }, (_, i) => ({
        label: `Επιλογή ${i + 1}`,
        type: 'custom',
        url: `/selida-${i + 1}`,
      }))
      const message = await rejectionMessage(updateNavigation({ header }))
      expect(message).toMatch(/no more than 7/)
    })
  })
})
