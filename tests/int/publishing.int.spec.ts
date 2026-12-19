/**
 * Integration tests για τη δημοσίευση: πρόχειρα (drafts), ιστορικό εκδόσεων,
 * αυτόματα redirects όταν αλλάζει slug, συλλογή Redirects και πεδία SEO.
 */
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { SKIP_LAST_ADMIN_GUARD } from '@/hooks/userRoles'
import type { Service, ServiceCategory, User } from '@/payload-types'
import config from '@/payload.config'

let payload: Payload
let editor: User
let category: ServiceCategory
const createdServices: number[] = []
const createdCategories: number[] = []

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

/** Νέα υπηρεσία, δημοσιευμένη ή πρόχειρη. */
async function createService(title: string, status: 'published' | 'draft'): Promise<Service> {
  const doc = await payload.create({
    collection: 'services',
    data: { title, category: category.id, excerpt: 'Δοκιμή.', _status: status },
    draft: status === 'draft',
  })
  createdServices.push(doc.id)
  return doc
}

/** Τα redirects που ξεκινούν από μια διαδρομή. */
const redirectsFrom = (from: string) =>
  payload.find({ collection: 'redirects', where: { from: { equals: from } }, depth: 0 })

/** Τα ονόματα των υπηρεσιών που βλέπει ένας επισκέπτης (χωρίς σύνδεση). */
async function visibleToVisitors(): Promise<string[]> {
  const result = await payload.find({ collection: 'services', overrideAccess: false, limit: 200 })
  return result.docs.map((s) => s.title)
}

describe('Δημοσίευση', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    await payload.delete({
      collection: 'users',
      where: { email: { equals: 'publishing-editor@vardalis.test' } },
      context: { [SKIP_LAST_ADMIN_GUARD]: true },
    })
    editor = await payload.create({
      collection: 'users',
      data: {
        email: 'publishing-editor@vardalis.test',
        password: 'Publishing-Test-2026!',
        role: 'editor',
      },
    })
    category = await payload.create({
      collection: 'service-categories',
      data: { title: 'Κατηγορία Δημοσίευσης' },
    })
    createdCategories.push(category.id)
  })

  // Κάθε test ξεκινά χωρίς redirects, ώστε να ελέγχει μόνο τα δικά του.
  beforeEach(async () => {
    await payload.delete({ collection: 'redirects', where: { id: { exists: true } } })
  })

  afterAll(async () => {
    await payload.delete({ collection: 'redirects', where: { id: { exists: true } } })
    for (const id of createdServices) {
      await payload.delete({ collection: 'services', id }).catch(() => undefined)
    }
    for (const id of createdCategories.reverse()) {
      await payload.delete({ collection: 'service-categories', id }).catch(() => undefined)
    }
    await payload.delete({
      collection: 'users',
      id: editor.id,
      context: { [SKIP_LAST_ADMIN_GUARD]: true },
    })
  })

  describe('Πρόχειρα (drafts)', () => {
    it('το πρόχειρο ΔΕΝ φαίνεται σε επισκέπτες, ο Συντάκτης το βλέπει', async () => {
      await createService('Πρόχειρη Υπηρεσία', 'draft')
      expect(await visibleToVisitors()).not.toContain('Πρόχειρη Υπηρεσία')

      const asEditor = await payload.find({
        collection: 'services',
        overrideAccess: false,
        user: editor,
        draft: true,
        limit: 200,
      })
      expect(asEditor.docs.map((s) => s.title)).toContain('Πρόχειρη Υπηρεσία')
    })

    it('μετά τη δημοσίευση φαίνεται σε όλους', async () => {
      const service = await createService('Υπηρεσία προς Δημοσίευση', 'draft')
      await payload.update({
        collection: 'services',
        id: service.id,
        data: { _status: 'published' },
      })
      expect(await visibleToVisitors()).toContain('Υπηρεσία προς Δημοσίευση')
    })

    it('αλλαγή σε πρόχειρο ΔΕΝ αλλάζει τη δημοσιευμένη σελίδα', async () => {
      const service = await createService('Σταθερή Υπηρεσία', 'published')
      await payload.update({
        collection: 'services',
        id: service.id,
        data: { excerpt: 'Νέο κείμενο σε πρόχειρο.' },
        draft: true,
      })
      const published = await payload.findByID({
        collection: 'services',
        id: service.id,
        overrideAccess: false,
      })
      expect(published.excerpt).toBe('Δοκιμή.')
    })

    it('κρατά ιστορικό εκδόσεων', async () => {
      const service = await createService('Υπηρεσία με Ιστορικό', 'published')
      await payload.update({
        collection: 'services',
        id: service.id,
        data: { excerpt: 'Δεύτερη έκδοση.' },
      })
      const versions = await payload.findVersions({
        collection: 'services',
        where: { parent: { equals: service.id } },
      })
      expect(versions.totalDocs).toBeGreaterThanOrEqual(2)
    })
  })

  describe('Αυτόματα redirects', () => {
    it('αλλαγή slug δημοσιευμένης υπηρεσίας -> 301 από το παλιό URL', async () => {
      const service = await createService('Λέβητες Αερίου', 'published')
      await payload.update({
        collection: 'services',
        id: service.id,
        data: { slug: 'lebites-neo' },
      })

      const { docs } = await redirectsFrom('/ypiresies/levites-aeriou')
      expect(docs).toHaveLength(1)
      expect(docs[0].type).toBe('301')
      expect(docs[0].automatic).toBe(true)
      expect(docs[0].to?.reference).toEqual({ relationTo: 'services', value: service.id })
    })

    it('slug που άλλαξε σε πρόχειρο: redirect ΜΟΝΟ μετά τη δημοσίευση', async () => {
      const service = await createService('Θερμοσίφωνες', 'published')
      await payload.update({
        collection: 'services',
        id: service.id,
        data: { slug: 'thermosifones-neo' },
        draft: true,
      })
      expect((await redirectsFrom('/ypiresies/thermosifones')).totalDocs).toBe(0)

      await payload.update({
        collection: 'services',
        id: service.id,
        data: { slug: 'thermosifones-neo', _status: 'published' },
      })
      expect((await redirectsFrom('/ypiresies/thermosifones')).totalDocs).toBe(1)
    })

    it('πρόχειρο που δεν δημοσιεύτηκε ποτέ: χωρίς redirect', async () => {
      const service = await createService('Ποτέ Δημοσιευμένη', 'draft')
      await payload.update({
        collection: 'services',
        id: service.id,
        data: { slug: 'pote-allo' },
        draft: true,
      })
      expect((await redirectsFrom('/ypiresies/pote-dimosievmeni')).totalDocs).toBe(0)
    })

    it('επιστροφή στο παλιό slug: χωρίς βρόχο', async () => {
      const service = await createService('Κλιματιστικά', 'published')
      await payload.update({ collection: 'services', id: service.id, data: { slug: 'klima' } })
      await payload.update({
        collection: 'services',
        id: service.id,
        data: { slug: 'klimatistika' },
      })

      // Η σελίδα είναι πάλι στο /ypiresies/klimatistika: κανένα redirect από εκεί.
      expect((await redirectsFrom('/ypiresies/klimatistika')).totalDocs).toBe(0)
      expect((await redirectsFrom('/ypiresies/klima')).totalDocs).toBe(1)
    })

    it('και για τις κατηγορίες (χωρίς drafts)', async () => {
      const cat = await payload.create({
        collection: 'service-categories',
        data: { title: 'Ψύξη Δοκιμής' },
      })
      createdCategories.push(cat.id)
      await payload.update({
        collection: 'service-categories',
        id: cat.id,
        data: { slug: 'psyxi-nea' },
      })
      expect((await redirectsFrom('/katigories/psyxi-dokimis')).totalDocs).toBe(1)
    })
  })

  describe('Συλλογή Redirects', () => {
    it('κρατά μόνο τη διαδρομή από επικολλημένο παλιό URL', async () => {
      const redirect = await payload.create({
        collection: 'redirects',
        data: {
          from: 'https://www.palio-site.gr/ypiresies.html/',
          to: { type: 'custom', url: '/ypiresies' },
          type: '301',
        },
        overrideAccess: false,
        user: editor,
      })
      expect(redirect.from).toBe('/ypiresies.html')
    })

    it('απορρίπτει redirect από το /admin', async () => {
      const message = await rejectionMessage(
        payload.create({
          collection: 'redirects',
          data: { from: '/admin', to: { type: 'custom', url: '/' }, type: '301' },
        }),
      )
      expect(message).toMatch(/ανήκουν στο σύστημα/)
    })

    it('απορρίπτει redirect προς τον εαυτό του', async () => {
      const message = await rejectionMessage(
        payload.create({
          collection: 'redirects',
          data: { from: '/kyklos', to: { type: 'custom', url: '/kyklos/' }, type: '301' },
        }),
      )
      expect(message).toMatch(/ατέρμονος βρόχος/)
    })

    it('απορρίπτει δεύτερο redirect από την ίδια διαδρομή', async () => {
      const data = {
        from: '/diplo',
        to: { type: 'custom' as const, url: '/' },
        type: '301' as const,
      }
      await payload.create({ collection: 'redirects', data })
      const message = await rejectionMessage(payload.create({ collection: 'redirects', data }))
      expect(message).toMatch(/from/i)
    })

    it('επισκέπτης ΔΕΝ φτιάχνει redirects', async () => {
      const message = await rejectionMessage(
        payload.create({
          collection: 'redirects',
          data: {
            from: '/kakovoulo',
            to: { type: 'custom', url: 'https://evil.example' },
            type: '302',
          },
          overrideAccess: false,
        }),
      )
      expect(message).toMatch(/not allowed/i)
    })
  })

  describe('SEO', () => {
    it('αποθηκεύει τίτλο και περιγραφή για τη Google', async () => {
      const service = await createService('Υπηρεσία με SEO', 'published')
      const updated = await payload.update({
        collection: 'services',
        id: service.id,
        data: {
          meta: {
            title: 'Λέβητες αερίου στη Νίκαια | Vardalis Gaz',
            description: 'Εγκατάσταση και συντήρηση λεβήτων φυσικού αερίου.',
          },
        },
      })
      expect(updated.meta?.title).toBe('Λέβητες αερίου στη Νίκαια | Vardalis Gaz')
    })
  })
})
