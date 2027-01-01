/**
 * Τα κοινά στοιχεία κάθε σελίδας ("chrome" του site: header και footer),
 * από τα τρία globals του CMS: Ρυθμίσεις site, Επικοινωνία & ωράριο,
 * Μενού.
 *
 * Εδώ ΜΟΝΟ η μετατροπή των δεδομένων του CMS σε απλά, έτοιμα για εμφάνιση
 * δεδομένα (καθαρή συνάρτηση, ελέγχεται με unit tests). Η ανάγνωση από τη
 * βάση και η cache είναι στο get-site-chrome.ts.
 */
import type { Contact, Media, Navigation, SiteSetting } from '@/payload-types'

import { relationId } from './catalog'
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

export type SocialPlatform = 'facebook' | 'instagram' | 'youtube' | 'linkedin' | 'tiktok'

export interface Address {
  street: string | null
  city: string | null
  postalCode: string | null
  /** Link οδηγιών (Google Maps). */
  mapUrl: string | null
  latitude: number | null
  longitude: number | null
}

/** Προεπιλογές SEO από τις Ρυθμίσεις site (για σελίδες χωρίς δικές τους). */
export interface SiteSeo {
  /** Μπαίνει μετά τον τίτλο κάθε σελίδας, π.χ. " | Vardalis Gaz". */
  titleSuffix: string
  defaultDescription: string | null
  /** Εικόνα κοινοποίησης (Facebook, Viber κ.λπ.), 1200x630. */
  ogImage: LogoImage | null
}

export interface Company {
  legalName: string | null
  vatNumber: string | null
  taxOffice: string | null
  gemi: string | null
  licenses: string | null
  /** Έτος ίδρυσης και (προαιρετικά) ακριβής ημερομηνία (ISO), κύμα 9.14. */
  foundedYear: number | null
  foundedOn: string | null
  /** Σύνδεσμος "Αξιολογήστε μας" (Google Business Profile). */
  reviewUrl: string | null
}

export interface SiteChrome {
  siteName: string
  tagline: string | null
  logo: LogoImage | null
  /** Λογότυπο για σκούρο φόντο (footer). */
  logoOnDark: LogoImage | null
  announcement: { text: string; href: string | null } | null
  nav: NavItem[]
  cta: ResolvedLink | null
  /** Το κύριο τηλέφωνο (το πρώτο της λίστας): header, κλήση με ένα πάτημα. */
  phone: PhoneLink | null
  /** Όλα τα τηλέφωνα, με την περιγραφή τους (footer). */
  phones: Array<PhoneLink & { label: string | null }>
  emergency: PhoneLink | null
  emails: Array<{ label: string | null; email: string }>
  /** null = δεν έχει συμπληρωθεί διεύθυνση. */
  address: Address | null
  hours: OpeningHoursRow[]
  hoursNote: string | null
  social: Array<{ platform: SocialPlatform; label: string; url: string }>
  company: Company
  footerColumns: Array<{ title: string; links: ResolvedLink[] }>
  seo: SiteSeo
  /** Η σελίδα του Page Builder που είναι η αρχική (id), αν έχει οριστεί. */
  homePageId: number | null
}

/** Ό,τι δείχνει το site αν το CMS δεν απαντά (ή δεν έχει ακόμα ρυθμιστεί). */
export const DEFAULT_CHROME: SiteChrome = {
  siteName: 'Vardalis Gaz',
  tagline: null,
  logo: null,
  logoOnDark: null,
  announcement: null,
  nav: [],
  cta: null,
  phone: null,
  phones: [],
  emergency: null,
  emails: [],
  address: null,
  hours: [],
  hoursNote: null,
  social: [],
  company: {
    legalName: null,
    vatNumber: null,
    taxOffice: null,
    gemi: null,
    licenses: null,
    foundedYear: null,
    foundedOn: null,
    reviewUrl: null,
  },
  footerColumns: [],
  seo: { titleSuffix: ' | Vardalis Gaz', defaultDescription: null, ogImage: null },
  homePageId: null,
}

/** Τα ονόματα των πλατφορμών όπως εμφανίζονται στον επισκέπτη. */
const SOCIAL_LABELS: Record<SocialPlatform, string> = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  youtube: 'YouTube',
  linkedin: 'LinkedIn',
  tiktok: 'TikTok',
}

/** Κείμενο του CMS: χωρίς κενά στις άκρες, και null αν είναι άδειο. */
function text(value: string | null | undefined): string | null {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

function toPhone(value: string | null | undefined): PhoneLink | null {
  const display = value?.trim()
  return display ? { display, href: toTelHref(display) } : null
}

function toLogo(value: SiteSetting['logo'] | SiteSetting['logoOnDark']): LogoImage | null {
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

/**
 * Η εικόνα κοινοποίησης: το έτοιμο μέγεθος "og" (1200x630, JPEG) της
 * βιβλιοθήκης πολυμέσων, αλλιώς το αρχικό αρχείο.
 */
export function toOgImage(value: unknown): LogoImage | null {
  const media = value as Media | number | null | undefined
  if (!media || typeof media !== 'object' || !media.url) return null
  const og = media.sizes?.og
  if (og?.url && og.width && og.height) {
    return { url: og.url, width: og.width, height: og.height, alt: media.alt || '' }
  }
  return {
    url: media.url,
    width: media.width ?? 1200,
    height: media.height ?? 630,
    alt: media.alt || '',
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

function toAddress(address: Contact['address']): Address | null {
  const street = text(address?.street)
  const city = text(address?.city)
  if (!street && !city) return null
  return {
    street,
    city,
    postalCode: text(address?.postalCode),
    mapUrl: text(address?.mapUrl),
    latitude: address?.latitude ?? null,
    longitude: address?.longitude ?? null,
  }
}

function toFooterColumns(columns: Navigation['footerColumns']): SiteChrome['footerColumns'] {
  return (columns ?? []).flatMap((column) => {
    const title = text(column.title)
    const links = (column.links ?? [])
      .map((link) => resolveLink(link as CmsLink))
      .filter((link): link is ResolvedLink => link !== null)
    // Στήλη χωρίς τίτλο ή χωρίς έστω έναν σύνδεσμο δεν εμφανίζεται.
    return title && links.length > 0 ? [{ title, links }] : []
  })
}

/** Τα τρία globals του CMS -> τα έτοιμα δεδομένα του header και του footer. */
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

  const company = contact?.company

  return {
    siteName: settings?.siteName?.trim() || DEFAULT_CHROME.siteName,
    tagline: text(settings?.tagline),
    logo: toLogo(settings?.logo),
    logoOnDark: toLogo(settings?.logoOnDark),
    announcement: announcementText
      ? { text: announcementText, href: announcement?.url?.trim() || null }
      : null,
    nav: toNav(navigation?.header),
    cta,
    phone: toPhone(contact?.phones?.[0]?.number),
    phones: (contact?.phones ?? []).flatMap((entry) => {
      const phone = toPhone(entry.number)
      return phone ? [{ ...phone, label: text(entry.label) }] : []
    }),
    emergency: toPhone(contact?.emergencyPhone),
    emails: (contact?.emails ?? []).flatMap((entry) => {
      const email = text(entry.email)
      return email ? [{ label: text(entry.label), email }] : []
    }),
    address: toAddress(contact?.address),
    hours: (contact?.openingHours ?? []).map(({ days, closed, open, close }) => ({
      days,
      closed,
      open,
      close,
    })),
    hoursNote: text(contact?.hoursNote),
    social: (contact?.social ?? []).flatMap((entry) => {
      const url = text(entry.url)
      return url && entry.platform in SOCIAL_LABELS
        ? [{ platform: entry.platform, label: SOCIAL_LABELS[entry.platform], url }]
        : []
    }),
    company: {
      legalName: text(company?.legalName),
      vatNumber: text(company?.vatNumber),
      taxOffice: text(company?.taxOffice),
      gemi: text(company?.gemi),
      licenses: text(company?.licenses),
      foundedYear: typeof company?.foundedYear === 'number' ? company.foundedYear : null,
      foundedOn: text(company?.foundedOn),
      reviewUrl: text(company?.reviewUrl),
    },
    footerColumns: toFooterColumns(navigation?.footerColumns),
    seo: {
      // Η κατάληξη ΜΠΟΡΕΙ να είναι κενή (χωρίς όνομα στους τίτλους), όχι όμως null.
      titleSuffix: settings?.seo?.titleSuffix ?? DEFAULT_CHROME.seo.titleSuffix,
      defaultDescription: text(settings?.seo?.defaultDescription),
      ogImage: toOgImage(settings?.seo?.ogImage),
    },
    homePageId: relationId(settings?.homePage),
  }
}
