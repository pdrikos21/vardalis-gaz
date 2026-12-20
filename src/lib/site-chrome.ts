/**
 * Τα κοινά στοιχεία κάθε σελίδας ("chrome" του site: header, και αργότερα
 * footer), από τα τρία globals του CMS: Ρυθμίσεις site, Επικοινωνία & ωράριο,
 * Μενού.
 *
 * Εδώ ΜΟΝΟ η μετατροπή των δεδομένων του CMS σε απλά, έτοιμα για εμφάνιση
 * δεδομένα (καθαρή συνάρτηση, ελέγχεται με unit tests). Η ανάγνωση από τη
 * βάση και η cache είναι στο get-site-chrome.ts.
 */
import type { Contact, Media, Navigation, SiteSetting } from '@/payload-types'

import { resolveLink, type CmsLink, type ResolvedLink } from './links'
import type { OpeningHoursRow } from './openingHours'
import { toTelHref } from './validators'

/** Tag της cache: όταν αλλάζει ένα από τα τρία globals, η cache ακυρώνεται. */
export const SITE_CHROME_TAG = 'site-chrome'

/** Επιλογή μενού, με (προαιρετικό) υπομενού. */
export interface NavItem {
  label: string
  /** null = μόνο τίτλος υπομενού (η δική του σελίδα δεν είναι διαθέσιμη). */
  href: string | null
  newTab: boolean
  children: ResolvedLink[]
}

export interface PhoneLink {
  /** Όπως γράφτηκε στο CMS, π.χ. "210 123 4567". */
  display: string
  /** Για κλήση με ένα πάτημα, π.χ. "tel:+302101234567". */
  href: string
}

export interface LogoImage {
  url: string
  width: number
  height: number
  alt: string
}

export interface SiteChrome {
  siteName: string
  logo: LogoImage | null
  announcement: { text: string; href: string | null } | null
  nav: NavItem[]
  cta: ResolvedLink | null
  phone: PhoneLink | null
  emergency: PhoneLink | null
  hours: OpeningHoursRow[]
}

/** Ό,τι δείχνει το site αν το CMS δεν απαντά (ή δεν έχει ακόμα ρυθμιστεί). */
export const DEFAULT_CHROME: SiteChrome = {
  siteName: 'Vardalis Gaz',
  logo: null,
  announcement: null,
  nav: [],
  cta: null,
  phone: null,
  emergency: null,
  hours: [],
}

function toPhone(value: string | null | undefined): PhoneLink | null {
  const display = value?.trim()
  return display ? { display, href: toTelHref(display) } : null
}

function toLogo(value: SiteSetting['logo']): LogoImage | null {
  // Με depth 1 το λογότυπο είναι ολόκληρο το έγγραφο Media. Σκέτο id σημαίνει
  // ότι δεν φορτώθηκε, οπότε δείχνουμε το όνομα του site ως κείμενο.
  const media = value as Media | number | null | undefined
  if (!media || typeof media !== 'object' || !media.url) return null
  return {
    url: media.url,
    width: media.width ?? 160,
    height: media.height ?? 48,
    alt: media.alt || 'Vardalis Gaz',
  }
}

function toNav(items: Navigation['header']): NavItem[] {
  return (items ?? []).flatMap((item) => {
    const children = (item.children ?? [])
      .map((child) => resolveLink(child as CmsLink))
      .filter((link): link is ResolvedLink => link !== null)
    const own = resolveLink(item as CmsLink)
    // Χωρίς δική του σελίδα ΚΑΙ χωρίς υπομενού: δεν έχει τίποτα να δείξει.
    if (!own && children.length === 0) return []
    const label = own?.label ?? item.label?.trim()
    if (!label) return []
    return [{ label, href: own?.href ?? null, newTab: own?.newTab ?? false, children }]
  })
}

/** Τα τρία globals του CMS -> τα έτοιμα δεδομένα του header. */
export function toSiteChrome({
  settings,
  contact,
  navigation,
}: {
  settings?: Partial<SiteSetting> | null
  contact?: Partial<Contact> | null
  navigation?: Partial<Navigation> | null
}): SiteChrome {
  const announcement = settings?.announcement
  const announcementText = announcement?.enabled ? announcement.text?.trim() : undefined
  const cta = navigation?.cta?.enabled === false ? null : resolveLink(navigation?.cta as CmsLink)

  return {
    siteName: settings?.siteName?.trim() || DEFAULT_CHROME.siteName,
    logo: toLogo(settings?.logo),
    announcement: announcementText
      ? { text: announcementText, href: announcement?.url?.trim() || null }
      : null,
    nav: toNav(navigation?.header),
    cta,
    phone: toPhone(contact?.phones?.[0]?.number),
    emergency: toPhone(contact?.emergencyPhone),
    hours: (contact?.openingHours ?? []).map(({ days, closed, open, close }) => ({
      days,
      closed,
      open,
      close,
    })),
  }
}
