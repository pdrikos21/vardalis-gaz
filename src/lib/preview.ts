/**
 * Προεπισκόπηση (Live Preview): ο συντάκτης βλέπει στο admin, δίπλα στη
 * φόρμα, τη σελίδα όπως θα είναι, ΜΑΖΙ με τις αλλαγές που δεν έχει ακόμα
 * δημοσιεύσει. Εδώ οι καθαρές συναρτήσεις (διευθύνσεις, έλεγχοι
 * ασφαλείας): ελέγχονται με unit tests.
 */
import { pathFor } from './routes'

/** Οι συλλογές με προεπισκόπηση: όσες έχουν δική τους σελίδα και πρόχειρα. */
export const PREVIEW_COLLECTIONS = ['pages', 'services', 'projects'] as const
export type PreviewCollection = (typeof PREVIEW_COLLECTIONS)[number]

export function isPreviewCollection(slug: string | undefined): slug is PreviewCollection {
  return (PREVIEW_COLLECTIONS as readonly string[]).includes(slug ?? '')
}

/**
 * Η διεύθυνση της σελίδας ενός εγγράφου. Η σελίδα που είναι η αρχική
 * (Ρυθμίσεις site) είναι το "/". Χωρίς slug (νέο έγγραφο): null.
 */
export function previewPath(
  collection: PreviewCollection,
  slug: unknown,
  { id, homePageId }: { id?: unknown; homePageId?: number | null } = {},
): string | null {
  if (collection === 'pages' && homePageId != null && id === homePageId) return '/'
  return typeof slug === 'string' && slug ? pathFor(collection, slug) : null
}

/** Η διεύθυνση που "ανοίγει" την προεπισκόπηση για μια σελίδα. */
export function previewUrl(path: string): string {
  return `/preview?path=${encodeURIComponent(path)}`
}

/**
 * Μόνο διαδρομές ΤΟΥ ΙΔΙΟΥ site ("/ypiresies/lebites"): ποτέ πλήρης
 * διεύθυνση ή "//allo-site.gr", ώστε ο σύνδεσμος προεπισκόπησης να μη
 * μπορεί να στείλει κανέναν σε ξένο site (open redirect).
 */
export function safePreviewPath(value: unknown): string | null {
  if (typeof value !== 'string' || !value.startsWith('/') || /^\/[/\\]/.test(value)) return null
  // Χωρίς χαρακτήρες ελέγχου (π.χ. αλλαγές γραμμής μέσα στη διεύθυνση).
  for (const char of value) if (char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127) return null
  const base = 'http://site.invalid'
  const url = new URL(value, base)
  return url.origin === base ? `${url.pathname}${url.search}` : null
}
