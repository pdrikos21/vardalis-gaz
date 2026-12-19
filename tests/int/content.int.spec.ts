/**
 * Integration tests για τις συλλογές περιεχομένου: Κατηγορίες υπηρεσιών,
 * Υπηρεσίες, Έργα, Προμηθευτές. Πραγματικό Payload στη βάση δοκιμών.
 */
import { getPayload, type Payload } from 'payload'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { SKIP_LAST_ADMIN_GUARD } from '@/hooks/userRoles'
import type { Media, ServiceCategory, User } from '@/payload-types'
import config from '@/payload.config'

let payload: Payload
let editor: User
let image: Media

/** Ό,τι φτιάχνουμε, για καθαρισμό στο τέλος (με σωστή σειρά εξαρτήσεων). */
const cleanup: {
  collection: 'projects' | 'suppliers' | 'services' | 'service-categories'
  id: number
}[] = []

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

async function createCategory(title: string, parent?: number): Promise<ServiceCategory> {
  const doc = await payload.create({ collection: 'service-categories', data: { title, parent } })
  cleanup.push({ collection: 'service-categories', id: doc.id })
  return doc
}

describe('Συλλογές περιεχομένου', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })

    // Ένας Συντάκτης: το περιεχόμενο το διαχειρίζονται και οι Συντάκτες.
    await payload.delete({
      collection: 'users',
      where: { email: { equals: 'content-editor@vardalis.test' } },
      context: { [SKIP_LAST_ADMIN_GUARD]: true },
    })
    editor = await payload.create({
      collection: 'users',
      data: {
        email: 'content-editor@vardalis.test',
        password: 'Content-Test-2026!',
        role: 'editor',
      },
    })

    // Μία εικόνα για λογότυπα και φωτογραφίες έργων.
    const data = await sharp({
      create: { width: 600, height: 400, channels: 3, background: '#103d77' },
    })
      .png()
      .toBuffer()
    image = (await payload.create({
      collection: 'media',
      data: { alt: 'Εικόνα δοκιμής περιεχομένου' },
      file: { data, mimetype: 'image/png', name: 'content-test.png', size: data.length },
    } as Parameters<Payload['create']>[0])) as Media
  })

  afterAll(async () => {
    // Αντίστροφη σειρά: πρώτα όσα εξαρτώνται από άλλα.
    for (const item of [...cleanup].reverse()) {
      await payload.delete({ collection: item.collection, id: item.id }).catch(() => undefined)
    }
    await payload.delete({ collection: 'media', id: image.id }).catch(() => undefined)
    await payload.delete({
      collection: 'users',
      id: editor.id,
      context: { [SKIP_LAST_ADMIN_GUARD]: true },
    })
  })

  describe('Κατηγορίες υπηρεσιών', () => {
    it('φτιάχνει αυτόματα slug σε greeklish από τον τίτλο', async () => {
      const category = await createCategory('Θέρμανση Δοκιμής')
      expect(category.slug).toBe('thermansi-dokimis')
    })

    it('δέχεται υποκατηγορία (γονική κατηγορία)', async () => {
      const parent = await createCategory('Γονική Δοκιμής')
      const child = await createCategory('Παιδί Δοκιμής', parent.id)
      expect(child.parent).toBeTruthy()
    })

    it('ΔΕΝ δέχεται κατηγορία ως γονέα του εαυτού της', async () => {
      const category = await createCategory('Αυτοαναφορά Δοκιμής')
      const message = await rejectionMessage(
        payload.update({
          collection: 'service-categories',
          id: category.id,
          data: { parent: category.id },
        }),
      )
      expect(message).toMatch(/εαυτού της/)
    })

    it('ΔΕΝ δέχεται κύκλο (Α -> Β -> Α)', async () => {
      const a = await createCategory('Κύκλος Α')
      const b = await createCategory('Κύκλος Β', a.id)
      const message = await rejectionMessage(
        payload.update({ collection: 'service-categories', id: a.id, data: { parent: b.id } }),
      )
      expect(message).toMatch(/υποκατηγοριών της/)
    })

    it('ΔΕΝ δέχεται τίτλο από τον οποίο δεν βγαίνει slug', async () => {
      const message = await rejectionMessage(createCategory('!!!'))
      expect(message).toMatch(/slug δεν μπορεί να είναι κενό/)
    })

    it('ΔΕΝ δέχεται δεύτερη κατηγορία με το ίδιο slug', async () => {
      await createCategory('Μοναδικό Slug')
      const message = await rejectionMessage(createCategory('Μοναδικό Slug'))
      expect(message).toMatch(/slug/i)
    })
  })

  describe('Υπηρεσίες', () => {
    it('ο Συντάκτης φτιάχνει υπηρεσία σε κατηγορία', async () => {
      const category = await createCategory('Υδραυλικά Δοκιμής')
      const service = await payload.create({
        collection: 'services',
        data: {
          title: 'Επισκευή Διαρροών',
          category: category.id,
          excerpt: 'Εντοπισμός και επισκευή διαρροών νερού.',
        },
        overrideAccess: false,
        user: editor,
      })
      cleanup.push({ collection: 'services', id: service.id })
      expect(service.slug).toBe('episkevi-diarroon')
    })

    it('ΔΕΝ διαγράφεται κατηγορία που έχει υπηρεσίες', async () => {
      const category = await createCategory('Κατηγορία σε Χρήση')
      const service = await payload.create({
        collection: 'services',
        data: { title: 'Υπηρεσία σε Χρήση', category: category.id, excerpt: 'Δοκιμή.' },
      })
      cleanup.push({ collection: 'services', id: service.id })

      const message = await rejectionMessage(
        payload.delete({ collection: 'service-categories', id: category.id }),
      )
      expect(message).toMatch(/χρησιμοποιείται από 1 υπηρεσίες/)
    })

    it('επισκέπτης ΔΕΝ φτιάχνει υπηρεσίες', async () => {
      const category = await createCategory('Κατηγορία Επισκέπτη')
      const message = await rejectionMessage(
        payload.create({
          collection: 'services',
          data: { title: 'Κακόβουλη', category: category.id, excerpt: 'x' },
          overrideAccess: false,
        }),
      )
      expect(message).toMatch(/not allowed/i)
    })
  })

  describe('Προμηθευτές', () => {
    it('ο επισκέπτης βλέπει ΜΟΝΟ τους ορατούς, ο συνδεδεμένος όλους', async () => {
      const visible = await payload.create({
        collection: 'suppliers',
        data: { name: 'Ορατός Προμηθευτής', logo: image.id, visible: true },
      })
      const hidden = await payload.create({
        collection: 'suppliers',
        data: { name: 'Κρυφός Προμηθευτής', logo: image.id, visible: false },
      })
      cleanup.push(
        { collection: 'suppliers', id: visible.id },
        { collection: 'suppliers', id: hidden.id },
      )

      const asVisitor = await payload.find({
        collection: 'suppliers',
        overrideAccess: false,
        limit: 100,
      })
      const visitorNames = asVisitor.docs.map((s) => s.name)
      expect(visitorNames).toContain('Ορατός Προμηθευτής')
      expect(visitorNames).not.toContain('Κρυφός Προμηθευτής')

      const asEditor = await payload.find({
        collection: 'suppliers',
        overrideAccess: false,
        user: editor,
        limit: 100,
      })
      expect(asEditor.docs.map((s) => s.name)).toContain('Κρυφός Προμηθευτής')
    })

    it('απορρίπτει website που δεν είναι http(s)', async () => {
      const message = await rejectionMessage(
        payload.create({
          collection: 'suppliers',
          data: { name: 'Κακό Link', logo: image.id, website: 'javascript:alert(1)' },
        }),
      )
      expect(message).toMatch(/https:\/\//)
    })
  })

  describe('Έργα', () => {
    it('φτιάχνει έργο με gallery και πριν/μετά', async () => {
      const project = await payload.create({
        collection: 'projects',
        data: {
          title: 'Εγκατάσταση Λέβητα στη Νίκαια',
          area: 'Νίκαια',
          coverImage: image.id,
          gallery: [{ image: image.id, caption: 'Λεβητοστάσιο' }],
          beforeAfter: { before: image.id, after: image.id },
        },
      })
      cleanup.push({ collection: 'projects', id: project.id })
      expect(project.slug).toBe('egkatastasi-levita-sti-nikaia')
      expect(project.gallery).toHaveLength(1)
    })

    it('απαιτεί ΚΑΙ τις δύο φωτογραφίες στο πριν/μετά', async () => {
      const message = await rejectionMessage(
        payload.create({
          collection: 'projects',
          data: {
            title: 'Έργο μόνο με Πριν',
            coverImage: image.id,
            beforeAfter: { before: image.id },
          },
        }),
      )
      expect(message).toMatch(/Μετά/)
    })
  })
})
