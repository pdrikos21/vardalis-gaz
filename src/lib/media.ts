/**
 * Εικόνες της βιβλιοθήκης πολυμέσων (Media) για το frontend.
 *
 * Το CMS δίνει μια εικόνα είτε ως ολόκληρο έγγραφο (όταν φορτώθηκε, με
 * depth >= 1) είτε ως σκέτο id (όταν δεν φορτώθηκε ή δεν επιτρέπεται).
 * Εδώ μετατρέπεται σε απλό αντικείμενο {url, width, height, alt}, έτοιμο για
 * το <Image> του Next.js, ή σε null αν δεν υπάρχει τίποτα να δειχτεί.
 * Καθαρή συνάρτηση: ελέγχεται με unit tests.
 */
import type { Media } from '@/payload-types'

export interface ImageData {
  url: string
  width: number
  height: number
  alt: string
}

/** Τα έτοιμα κομμένα μεγέθη του Media (collections/Media.ts). */
export type MediaSize = 'thumbnail' | 'card' | 'og'

/**
 * Εικόνα του CMS -> δεδομένα για το <Image>.
 * Με size: το έτοιμο κομμένο μέγεθος (π.χ. "card", 4:3), αν υπάρχει,
 * αλλιώς το αρχικό αρχείο.
 */
export function toImage(value: unknown, size?: MediaSize): ImageData | null {
  const media = value as Media | number | null | undefined
  if (!media || typeof media !== 'object' || !media.url) return null
  const alt = media.alt?.trim() ?? ''
  const sized = size ? media.sizes?.[size] : undefined
  if (sized?.url && sized.width && sized.height) {
    return { url: sized.url, width: sized.width, height: sized.height, alt }
  }
  if (!media.width || !media.height) return null
  return { url: media.url, width: media.width, height: media.height, alt }
}
