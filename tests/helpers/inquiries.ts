/**
 * Δεδομένα δοκιμής για τη φόρμα επικοινωνίας (integration και E2E): μια
 * δημοσιευμένη υπηρεσία (για την προσυμπλήρωση) και τα στοιχεία ενός
 * "πελάτη". Όλα τα αιτήματα δοκιμής έχουν "E2E" στο όνομα, ώστε το
 * resetInquiries να σβήνει ΜΟΝΟ αυτά.
 */
import { getPayload } from 'payload'

import config from '../../src/payload.config.js'

export const testInquiry = {
  category: { title: 'Φόρμα E2E', slug: 'forma-e2e' },
  service: {
    title: 'Εγκατάσταση φυσικού αερίου E2E',
    slug: 'fysiko-aerio-forma-e2e',
    excerpt: 'Μελέτη, αδειοδότηση και εγκατάσταση φυσικού αερίου σε κατοικίες.',
  },
  name: 'Γιώργος Παπαδόπουλος E2E',
  phone: '690 123 4567',
  email: 'pelatis@vardalis.test',
  area: 'Κορυδαλλός',
  message: 'Θέλουμε φυσικό αέριο σε διαμέρισμα 85 τ.μ., στον 2ο όροφο πολυκατοικίας.',
  /** Το email της εταιρείας στο CMS (ο παραλήπτης των ειδοποιήσεων). */
  companyEmail: 'info@vardalis.test',
}

/** Σβήνει τα αιτήματα δοκιμής, την υπηρεσία και την κατηγορία της. */
export async function resetInquiries(): Promise<void> {
  const payload = await getPayload({ config })
  await payload.delete({ collection: 'inquiries', where: { name: { like: 'E2E' } } })
  await payload.delete({
    collection: 'services',
    where: { slug: { equals: testInquiry.service.slug } },
  })
  await payload.delete({
    collection: 'service-categories',
    where: { slug: { equals: testInquiry.category.slug } },
  })
}

/** Καθαρή αρχή και μια δημοσιευμένη υπηρεσία. Επιστρέφει το id της. */
export async function seedInquiries(): Promise<number> {
  await resetInquiries()
  const payload = await getPayload({ config })
  const category = await payload.create({
    collection: 'service-categories',
    data: testInquiry.category,
  })
  const service = await payload.create({
    collection: 'services',
    data: { ...testInquiry.service, _status: 'published', category: category.id },
  })
  return service.id
}

/** Τα αιτήματα με αυτό το όνομα, τα νεότερα πρώτα. */
export async function findInquiries(name: string) {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'inquiries',
    where: { name: { equals: name } },
    sort: '-createdAt',
    depth: 0,
  })
  return docs
}
