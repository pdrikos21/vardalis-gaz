/**
 * Οι ρυθμίσεις του Live Preview για το admin (payload.config.ts): ποια
 * διεύθυνση δείχνει το παράθυρο προεπισκόπησης και σε ποια μεγέθη οθόνης.
 */
import type { LivePreviewConfig } from 'payload'

import { relationId } from './catalog'
import { isPreviewCollection, previewPath, previewUrl } from './preview'

/** Η μορφή "συνάρτηση" του url (το Payload δέχεται και σκέτο string). */
type LivePreviewUrlFunction = Extract<
  NonNullable<LivePreviewConfig['url']>,
  (...args: never[]) => unknown
>

/**
 * Η διεύθυνση του παραθύρου: /preview?path=<η σελίδα του εγγράφου>.
 * Σχετική διεύθυνση: το admin και το site τρέχουν στην ίδια εφαρμογή, άρα
 * δουλεύει ίδια σε ανάπτυξη και στο τελικό site. Χωρίς slug (νέο έγγραφο
 * που δεν έχει ακόμα τίτλο): χωρίς προεπισκόπηση.
 */
export const livePreviewUrl: LivePreviewUrlFunction = async ({ collectionConfig, data, req }) => {
  const collection = collectionConfig?.slug
  if (!isPreviewCollection(collection)) return null
  // Η σελίδα που είναι η αρχική προβάλλεται στο "/".
  const homePageId =
    collection === 'pages'
      ? relationId(
          (await req.payload.findGlobal({ slug: 'site-settings', depth: 0, req })).homePage,
        )
      : null
  const path = previewPath(collection, data?.slug, { id: data?.id, homePageId })
  return path ? previewUrl(path) : null
}

/** Τα μεγέθη οθόνης της εργαλειοθήκης του Live Preview. */
export const LIVE_PREVIEW_BREAKPOINTS: NonNullable<LivePreviewConfig['breakpoints']> = [
  { name: 'mobile', label: 'Κινητό', width: 390, height: 844 },
  { name: 'tablet', label: 'Tablet', width: 820, height: 1180 },
  { name: 'desktop', label: 'Desktop', width: 1440, height: 900 },
]
