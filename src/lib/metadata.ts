/**
 * Τα metadata (SEO) κάθε σελίδας για το Next.js: τίτλος, περιγραφή,
 * κανονική διεύθυνση (canonical), εικόνα κοινοποίησης (Open Graph).
 *
 * Σειρά προτεραιότητας για κάθε τιμή:
 *  1. Η καρτέλα SEO του εγγράφου στο CMS (ό,τι έγραψε ο συντάκτης).
 *  2. Το ίδιο το περιεχόμενο (τίτλος, σύντομη περιγραφή, φωτογραφία).
 *  3. Οι προεπιλογές των Ρυθμίσεων site.
 * Καθαρή συνάρτηση: ελέγχεται με unit tests.
 */
import type { Metadata } from 'next'

import type { SiteChrome } from './site-chrome'
import { toOgImage } from './site-chrome'

/** Τα πεδία της καρτέλας SEO (plugin-seo). */
export interface SeoFields {
  title?: string | null
  description?: string | null
  image?: unknown
}

export interface PageSeoInput {
  /** Ο τίτλος της σελίδας, χωρίς την κατάληξη (π.χ. "Συντήρηση λέβητα"). */
  title: string
  /** Η διαδρομή της σελίδας, π.χ. "/ypiresies/syntirisi-lebita". */
  path: string
  /** Η καρτέλα SEO του εγγράφου, αν έχει. */
  meta?: SeoFields | null
  /** Περιγραφή από το περιεχόμενο (σύντομη περιγραφή κ.λπ.). */
  description?: string | null
  /** Φωτογραφία του περιεχομένου, για κοινοποίηση αν δεν ορίστηκε στο SEO. */
  image?: unknown
  chrome: SiteChrome
  /** Σελίδα που δεν πρέπει να εμφανίζεται στη Google (π.χ. φιλτραρισμένη λίστα). */
  noindex?: boolean
  /**
   * Πλήρης τίτλος αν η καρτέλα SEO είναι κενή, αντί για "τίτλος + κατάληξη"
   * (π.χ. η αρχική: "Vardalis Gaz | Energy solutions").
   */
  fullTitle?: string
}

function clean(value: string | null | undefined): string | null {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

export function pageMetadata(input: PageSeoInput): Metadata {
  const { chrome } = input
  // Ο τίτλος του SEO είναι ήδη πλήρης (με την κατάληξη, από το "Auto-generate").
  const title =
    clean(input.meta?.title) ?? input.fullTitle ?? `${input.title}${chrome.seo.titleSuffix}`
  const description =
    clean(input.meta?.description) ?? clean(input.description) ?? chrome.seo.defaultDescription
  const image = toOgImage(input.meta?.image) ?? toOgImage(input.image) ?? chrome.seo.ogImage
  const images = image
    ? [{ url: image.url, width: image.width, height: image.height, alt: image.alt }]
    : undefined

  return {
    // absolute: ο τίτλος είναι ήδη πλήρης, χωρίς το template του layout.
    title: { absolute: title },
    description,
    // Η "επίσημη" διεύθυνση: ίδια σελίδα με παραμέτρους (?utm=...) δεν
    // μετρά στη Google ως διπλό περιεχόμενο.
    alternates: { canonical: input.path },
    openGraph: {
      type: 'website',
      locale: 'el_GR',
      siteName: chrome.siteName,
      url: input.path,
      title,
      ...(description ? { description } : {}),
      ...(images ? { images } : {}),
    },
    twitter: {
      card: images ? 'summary_large_image' : 'summary',
      title,
      ...(description ? { description } : {}),
      ...(images ? { images } : {}),
    },
    ...(input.noindex ? { robots: { index: false, follow: true } } : {}),
  }
}
