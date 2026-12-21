/**
 * Δεδομένα δοκιμής για τον οδηγό "Τι χρειάζομαι;" (integration και E2E):
 * μια δημοσιευμένη υπηρεσία που ταιριάζει στο αποτέλεσμα "Φυσικό αέριο σε
 * μονοκατοικία", και μια σελίδα με τα blocks "Οδηγός" και "Φόρμα
 * επικοινωνίας". Όλα με "-e2e" στο slug, ώστε το reset να σβήνει μόνο αυτά.
 */
import { getPayload } from 'payload'

import config from '../../src/payload.config.js'

export const testWizard = {
  category: { title: 'Οδηγός E2E', slug: 'odigos-kategoria-e2e' },
  service: {
    title: 'Φυσικό αέριο σε μονοκατοικία E2E',
    slug: 'aerio-monokatoikia-e2e',
    excerpt: 'Μελέτη, σύνδεση με το δίκτυο και εγκατάσταση σε μονοκατοικίες.',
  },
  /** Το αποτέλεσμα του οδηγού στο οποίο ταιριάζει η υπηρεσία. */
  result: 'aerio-monokatoikia' as const,
  page: { title: 'Οδηγός E2E', slug: 'odigos-e2e' },
  blockTitle: 'Βρείτε τι χρειάζεστε E2E',
  formTitle: 'Ζητήστε προσφορά E2E',
}

export async function resetWizard(): Promise<void> {
  const payload = await getPayload({ config })
  await payload.delete({ collection: 'pages', where: { slug: { equals: testWizard.page.slug } } })
  await payload.delete({
    collection: 'services',
    where: { slug: { equals: testWizard.service.slug } },
  })
  await payload.delete({
    collection: 'service-categories',
    where: { slug: { equals: testWizard.category.slug } },
  })
}

/** Καθαρή αρχή, η υπηρεσία του αποτελέσματος και η σελίδα με τα δύο blocks. */
export async function seedWizard(): Promise<{ serviceId: number }> {
  await resetWizard()
  const payload = await getPayload({ config })
  const category = await payload.create({
    collection: 'service-categories',
    data: testWizard.category,
  })
  const service = await payload.create({
    collection: 'services',
    data: {
      ...testWizard.service,
      _status: 'published',
      category: category.id,
      wizardResults: [testWizard.result],
    },
  })
  await payload.create({
    collection: 'pages',
    data: {
      ...testWizard.page,
      _status: 'published',
      layout: [
        { blockType: 'wizard', title: testWizard.blockTitle, tone: 'white' },
        { blockType: 'contactForm', title: testWizard.formTitle, kind: 'repair', tone: 'paper' },
      ],
    },
  })
  return { serviceId: service.id }
}
