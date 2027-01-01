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
  /** Κύμα 9.14: η θολή προεπισκόπηση (data URL), αν υπάρχει. */
  blurDataURL?: string
  /** Το "σημαντικό σημείο" της φωτογραφίας, για object-position (π.χ. "40% 60%"). */
  position?: string
}

/** Τα έτοιμα μεγέθη του Media (collections/Media.ts). */
export type MediaSize =
  'thumbnail' | 'card' | 'og' | 'small' | 'medium' | 'large' | 'hero' | 'fullscreen'

/** Τα πλάτη χωρίς κόψιμο, από το μικρότερο στο μεγαλύτερο (για srcset). */
const WIDTH_SIZES = ['small', 'medium', 'large', 'hero', 'fullscreen'] as const

/**
 * Τα διαθέσιμα πλάτη μιας εικόνας του CMS (κύμα 9.14), για srcset (π.χ. στο
 * lightbox): κάθε πλάτος με τη διεύθυνσή του, και στο τέλος το αρχικό.
 */
export function imageSources(
  value: unknown,
): Array<{ src: string; width: number; height: number }> {
  const media = value as Media | number | null | undefined
  if (!media || typeof media !== 'object' || !media.url || !media.width || !media.height) return []
  const list: Array<{ src: string; width: number; height: number }> = []
  for (const name of WIDTH_SIZES) {
    const sized = media.sizes?.[name]
    if (sized?.url && sized.width && sized.height && sized.width < media.width) {
      list.push({ src: sized.url, width: sized.width, height: sized.height })
    }
  }
  list.push({ src: media.url, width: media.width, height: media.height })
  return list
}

/**
 * Εικόνα του CMS -> δεδομένα για το <Image>.
 * Με size: το έτοιμο κομμένο μέγεθος (π.χ. "card", 4:3), αν υπάρχει,
 * αλλιώς το αρχικό αρχείο.
 */
export function toImage(value: unknown, size?: MediaSize): ImageData | null {
  const media = value as Media | number | null | undefined
  if (!media || typeof media !== 'object' || !media.url) return null
  const alt = media.alt?.trim() ?? ''
  const extra = {
    ...(media.blurDataURL ? { blurDataURL: media.blurDataURL } : {}),
    ...(typeof media.focalX === 'number' && typeof media.focalY === 'number'
      ? { position: `${Math.round(media.focalX)}% ${Math.round(media.focalY)}%` }
      : {}),
  }
  const sized = size ? media.sizes?.[size] : undefined
  if (sized?.url && sized.width && sized.height) {
    return { url: sized.url, width: sized.width, height: sized.height, alt, ...extra }
  }
  if (!media.width || !media.height) return null
  return { url: media.url, width: media.width, height: media.height, alt, ...extra }
}
