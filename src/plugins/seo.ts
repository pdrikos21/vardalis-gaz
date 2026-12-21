/**
 * SEO ανά σελίδα (επίσημο plugin του Payload): τίτλος και περιγραφή για τη
 * Google, εικόνα κοινοποίησης, μετρητές χαρακτήρων και ζωντανή προεπισκόπηση
 * του αποτελέσματος αναζήτησης. Τα κουμπιά "Auto-generate" συμπληρώνουν τις
 * τιμές από το περιεχόμενο της σελίδας (συναρτήσεις παρακάτω).
 */
import { seoPlugin } from '@payloadcms/plugin-seo'
import type { PayloadRequest } from 'payload'

import { env } from '../lib/env'
import { absoluteUrl, isRoutedCollection, pathFor, ROUTED_COLLECTIONS } from '../lib/routes'

/** Η κατάληξη τίτλων από τις Ρυθμίσεις site, π.χ. " | Vardalis Gaz". */
async function titleSuffix(req: PayloadRequest): Promise<string> {
  const settings = await req.payload.findGlobal({ slug: 'site-settings', depth: 0, req })
  return settings?.seo?.titleSuffix ?? ' | Vardalis Gaz'
}

/** Το id μιας εικόνας, που μπορεί να έρθει ως id ή ως ολόκληρο έγγραφο. */
function imageId(value: unknown): number | string | undefined {
  if (value && typeof value === 'object' && 'id' in value) return (value as { id: number }).id
  return typeof value === 'number' || typeof value === 'string' ? value : undefined
}

export const seo = seoPlugin({
  collections: [...ROUTED_COLLECTIONS],
  uploadsCollection: 'media',
  generateTitle: async ({ doc, req }) => `${doc?.title ?? ''}${await titleSuffix(req)}`,
  // Σελίδες του Page Builder: το εισαγωγικό κείμενο του πρώτου Hero.
  generateDescription: ({ doc }) =>
    doc?.excerpt ??
    doc?.description ??
    doc?.layout?.find((block: { blockType?: string }) => block.blockType === 'hero')?.lead ??
    '',
  generateImage: ({ doc }) =>
    imageId(
      doc?.image ??
        doc?.coverImage ??
        doc?.layout?.find((block: { blockType?: string }) => block.blockType === 'hero')?.image,
    ) ?? '',
  generateURL: ({ doc, collectionSlug }) =>
    collectionSlug && isRoutedCollection(collectionSlug) && doc?.slug
      ? absoluteUrl(env.SITE_URL, pathFor(collectionSlug, doc.slug))
      : env.SITE_URL,
})
