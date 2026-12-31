/**
 * Περιεχόμενο δοκιμής για τις σελίδες του site (E2E): κατηγορία με
 * υποκατηγορία, υπηρεσίες (δημοσιευμένες και μία πρόχειρη), έργο με
 * φωτογραφίες, gallery και "πριν / μετά", και μια ανακατεύθυνση από παλιό
 * URL. Γράφεται απευθείας στη βάση δοκιμών.
 *
 * Το resetContent τα σβήνει ΟΛΑ (και τις εικόνες), ώστε να μη μένουν για
 * άλλα tests. Τρέχει και πριν από το seed, για καθαρή αρχή.
 */
import { getPayload, type Payload } from 'payload'
import sharp from 'sharp'

import config from '../../src/payload.config.js'

export const testContent = {
  category: { title: 'Θέρμανση E2E', slug: 'thermansi-e2e' },
  subcategory: { title: 'Λέβητες E2E', slug: 'lebites-e2e' },
  service: {
    title: 'Συντήρηση λέβητα E2E',
    slug: 'syntirisi-lebita-e2e',
    excerpt: 'Ετήσιος έλεγχος, καθαρισμός και ρύθμιση καύσης για λέβητες αερίου.',
  },
  sibling: { title: 'Εγκατάσταση λέβητα E2E', slug: 'egkatastasi-lebita-e2e' },
  draft: { title: 'Πρόχειρη υπηρεσία E2E', slug: 'proxeiri-ypiresia-e2e' },
  project: {
    title: 'Λεβητοστάσιο πολυκατοικίας E2E',
    slug: 'lebitostasio-polykatoikias-e2e',
    area: 'Νίκαια',
    completedAt: '2026-03-15T12:00:00.000Z',
    caption: 'Ο νέος λέβητας στο λεβητοστάσιο',
  },
  // Κύμα 9.12: τεχνικό σχέδιο και "Πώς δουλεύουμε" στην υπηρεσία δοκιμής.
  diagramAlt: 'Σχέδιο του λεβητοστασίου E2E',
  diagramCaption: 'Ενδεικτικό σχέδιο E2E',
  steps: [
    { title: 'Αυτοψία E2E', text: 'Βλέπουμε τον λέβητα και το λεβητοστάσιο.' },
    { title: 'Παράδοση E2E', text: '' },
  ],
  redirectFrom: '/palia-selida-e2e.html',
  // Όπως τα URL του παλιού site (κύμα 8.2): ελληνικά, χωρίς κατάληξη.
  greekRedirectFrom: '/παλια-υπηρεσια-e2e',
}

/** Όλα τα slugs δοκιμής περιέχουν "-e2e" (και όσα άλλαξαν σε test, π.χ. "-e2e-neo"). */
const TEST_SLUG = { slug: { like: '-e2e' } }

/** Κείμενο του editor (Lexical) με έναν τίτλο "H1" και μία παράγραφο. */
function richText(heading: string, paragraph: string) {
  const text = (value: string) => ({
    type: 'text',
    text: value,
    format: 0,
    detail: 0,
    mode: 'normal',
    style: '',
    version: 1,
  })
  const block = { direction: 'ltr' as const, format: '' as const, indent: 0, version: 1 }
  return {
    root: {
      type: 'root',
      ...block,
      children: [
        { type: 'heading', tag: 'h1', children: [text(heading)], ...block },
        { type: 'paragraph', textFormat: 0, children: [text(paragraph)], ...block },
      ],
    },
  }
}

/** Μια εικόνα δοκιμής (μονόχρωμη), ανεβασμένη στη βιβλιοθήκη πολυμέσων. */
export async function createImage(payload: Payload, name: string, color: string, alt: string) {
  const data = await sharp({ create: { width: 1200, height: 900, channels: 3, background: color } })
    .jpeg()
    .toBuffer()
  return payload.create({
    collection: 'media',
    data: { alt },
    file: { data, mimetype: 'image/jpeg', name, size: data.length },
  } as Parameters<Payload['create']>[0])
}

export async function resetContent(): Promise<void> {
  const payload = await getPayload({ config })
  await payload.delete({
    collection: 'redirects',
    where: {
      or: [{ from: { equals: testContent.redirectFrom } }, { from: { like: '-e2e' } }],
    },
  })
  await payload.delete({ collection: 'projects', where: TEST_SLUG })
  await payload.delete({ collection: 'services', where: TEST_SLUG })
  // Πρώτα οι υποκατηγορίες, μετά οι γονικές τους.
  await payload.delete({
    collection: 'service-categories',
    where: { and: [TEST_SLUG, { parent: { exists: true } }] },
  })
  await payload.delete({ collection: 'service-categories', where: TEST_SLUG })
  await payload.delete({ collection: 'media', where: { filename: { like: 'pages-e2e' } } })
}

export async function seedContent(): Promise<void> {
  await resetContent()
  const payload = await getPayload({ config })
  const published = { _status: 'published' as const }

  const [cover, before, after, photo, diagram] = await Promise.all([
    createImage(payload, 'pages-e2e-cover.jpg', '#103d77', 'Λεβητοστάσιο μετά την εγκατάσταση'),
    createImage(payload, 'pages-e2e-before.jpg', '#56677d', 'Το λεβητοστάσιο πριν'),
    createImage(payload, 'pages-e2e-after.jpg', '#80b62e', 'Το λεβητοστάσιο μετά'),
    createImage(payload, 'pages-e2e-photo.jpg', '#0c192c', 'Ο νέος λέβητας'),
    createImage(payload, 'pages-e2e-diagram.jpg', '#ffffff', testContent.diagramAlt),
  ])

  const category = await payload.create({
    collection: 'service-categories',
    data: {
      ...testContent.category,
      description: 'Λέβητες, θερμοσίφωνες και καλοριφέρ, από την εγκατάσταση ως τη συντήρηση.',
    },
  })
  const subcategory = await payload.create({
    collection: 'service-categories',
    data: { ...testContent.subcategory, parent: category.id },
  })

  const service = await payload.create({
    collection: 'services',
    data: {
      ...testContent.service,
      ...published,
      category: subcategory.id,
      image: cover.id,
      technicalDiagram: diagram.id,
      diagramCaption: testContent.diagramCaption,
      steps: testContent.steps,
      content: richText('Τι περιλαμβάνει', 'Έλεγχο στεγανότητας, καθαρισμό και μέτρηση καύσης.'),
    },
  })
  const sibling = await payload.create({
    collection: 'services',
    data: {
      ...testContent.sibling,
      ...published,
      category: subcategory.id,
      excerpt: 'Νέος λέβητας συμπύκνωσης, με μελέτη και αδειοδότηση.',
    },
  })
  await payload.create({
    collection: 'services',
    data: {
      ...testContent.draft,
      _status: 'draft',
      category: category.id,
      excerpt: 'Δεν πρέπει να φαίνεται στο site.',
    },
    draft: true,
  })

  await payload.create({
    collection: 'projects',
    data: {
      title: testContent.project.title,
      slug: testContent.project.slug,
      area: testContent.project.area,
      completedAt: testContent.project.completedAt,
      ...published,
      excerpt: 'Αντικατάσταση παλιού λέβητα πετρελαίου με λέβητα αερίου συμπύκνωσης.',
      coverImage: cover.id,
      services: [service.id, sibling.id],
      content: richText('Η εγκατάσταση', 'Νέες σωληνώσεις, καπνοδόχος και αυτοματισμοί.'),
      gallery: [{ image: photo.id, caption: testContent.project.caption }],
      beforeAfter: { before: before.id, after: after.id },
    },
  })

  for (const from of [testContent.redirectFrom, testContent.greekRedirectFrom]) {
    await payload.create({
      collection: 'redirects',
      data: {
        from,
        to: { type: 'reference', reference: { relationTo: 'services', value: service.id } },
        type: '301',
      },
    })
  }
}

/** Αλλάζει (και δημοσιεύει) το slug της υπηρεσίας δοκιμής. */
export async function renameService(from: string, to: string): Promise<void> {
  const payload = await getPayload({ config })
  await payload.update({
    collection: 'services',
    where: { slug: { equals: from } },
    data: { slug: to, _status: 'published' },
  })
}
