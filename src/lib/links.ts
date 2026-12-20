/**
 * Μετατροπή των links του CMS (μενού, κουμπιά) σε έτοιμους συνδέσμους για
 * το frontend. Καθαρές συναρτήσεις, χωρίς Payload: ελέγχονται με unit tests.
 *
 * Ένα link του CMS είναι είτε διεύθυνση γραμμένη με το χέρι (custom) είτε
 * αναφορά σε έγγραφο (reference). Για την αναφορά, η διαδρομή βγαίνει από
 * το slug του εγγράφου (lib/routes.ts): αν αλλάξει το slug, το μενού
 * ακολουθεί μόνο του.
 */
import { isRoutedCollection, pathFor } from './routes'

/** Ένα link όπως το αποθηκεύει το CMS (fields/link.ts). */
export interface CmsLink {
  label?: string | null
  type?: 'custom' | 'reference' | null
  url?: string | null
  reference?: {
    relationTo: string
    // Με depth >= 1 είναι το έγγραφο. Αν μείνει σκέτο id, το έγγραφο δεν
    // είναι διαθέσιμο στον επισκέπτη (π.χ. πρόχειρο) και το link κρύβεται.
    value: number | { slug?: string | null }
  } | null
  newTab?: boolean | null
}

/** Έτοιμος σύνδεσμος για το frontend. */
export interface ResolvedLink {
  label: string
  href: string
  newTab: boolean
}

/** Η διεύθυνση ενός link, ή null αν δεν μπορεί να βγει (π.χ. μη δημοσιευμένη σελίδα). */
export function linkHref(link: CmsLink): string | null {
  if (link.type === 'reference') {
    const ref = link.reference
    if (!ref || typeof ref.value !== 'object' || !ref.value.slug) return null
    if (!isRoutedCollection(ref.relationTo)) return null
    return pathFor(ref.relationTo, ref.value.slug)
  }
  const url = link.url?.trim()
  return url ? url : null
}

/** Link του CMS -> σύνδεσμος του frontend (null = δεν εμφανίζεται). */
export function resolveLink(link: CmsLink | null | undefined): ResolvedLink | null {
  if (!link?.label?.trim()) return null
  const href = linkHref(link)
  if (!href) return null
  return { label: link.label.trim(), href, newTab: Boolean(link.newTab) }
}

/** Εσωτερικός σύνδεσμος του site (για <Link> του Next.js και για "τρέχουσα σελίδα"). */
export function isInternalHref(href: string): boolean {
  return href.startsWith('/') && !href.startsWith('//')
}

/**
 * Είναι ο σύνδεσμος η τρέχουσα σελίδα (ή "γονέας" της); Π.χ. το "/ypiresies"
 * είναι τρέχον και στο "/ypiresies/lebites". Η αρχική "/" μόνο στην αρχική.
 */
export function isCurrentPath(pathname: string, href: string): boolean {
  if (!isInternalHref(href)) return false
  const path = href.split(/[?#]/)[0] || '/'
  if (path === '/') return pathname === '/'
  return pathname === path || pathname.startsWith(`${path}/`)
}
