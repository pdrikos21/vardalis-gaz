/**
 * Δομημένα δεδομένα (schema.org, JSON-LD) για τη Google.
 *
 * Λένε στις μηχανές αναζήτησης, σε μορφή που καταλαβαίνουν χωρίς να
 * "μαντεύουν", τι είναι η επιχείρηση: όνομα, τηλέφωνο, διεύθυνση, ωράριο,
 * social. Έτσι η Google μπορεί να τα δείξει σωστά στα αποτελέσματα και
 * στους Χάρτες (Knowledge Panel, ωράριο, κλήση).
 *
 * Τύπος: HVACBusiness (θέρμανση, κλιματισμός) και Plumber (υδραυλικός),
 * οι πιο ακριβείς κατηγορίες του schema.org για την Vardalis Gaz.
 * Καθαρή συνάρτηση: ελέγχεται με unit tests.
 */
import type { Day } from './openingHours'
import { absoluteUrl } from './routes'
import type { SiteChrome } from './site-chrome'

const SCHEMA_DAYS: Record<Day, string> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
}

/** "tel:+302101234567" -> "+302101234567" (διεθνής μορφή, όπως τη θέλει η Google). */
const telephone = (href: string) => href.replace(/^tel:/, '')

/** Πλήρης διεύθυνση για αρχεία (λογότυπο): οι σχετικές γίνονται απόλυτες. */
const absolute = (siteUrl: string, url: string) =>
  /^https?:\/\//.test(url) ? url : absoluteUrl(siteUrl, url)

export function localBusinessJsonLd(chrome: SiteChrome, siteUrl: string): Record<string, unknown> {
  const { address, company } = chrome
  const data: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': ['HVACBusiness', 'Plumber'],
    '@id': absoluteUrl(siteUrl, '/#business'),
    name: chrome.siteName,
    url: absoluteUrl(siteUrl, '/'),
  }

  if (company.legalName) data.legalName = company.legalName
  // ΑΦΜ στη μορφή ΦΠΑ της ΕΕ: "EL" + 9 ψηφία.
  if (company.vatNumber) data.vatID = `EL${company.vatNumber.replace(/\D/g, '')}`
  if (chrome.tagline) data.slogan = chrome.tagline
  if (chrome.logo) {
    data.logo = absolute(siteUrl, chrome.logo.url)
    data.image = data.logo
  }
  if (chrome.phone) data.telephone = telephone(chrome.phone.href)
  if (chrome.emails[0]) data.email = chrome.emails[0].email

  if (address) {
    data.address = {
      '@type': 'PostalAddress',
      ...(address.street ? { streetAddress: address.street } : {}),
      ...(address.city ? { addressLocality: address.city } : {}),
      ...(address.postalCode ? { postalCode: address.postalCode.replace(/\s/g, '') } : {}),
      addressCountry: 'GR',
    }
    if (address.latitude !== null && address.longitude !== null) {
      data.geo = {
        '@type': 'GeoCoordinates',
        latitude: address.latitude,
        longitude: address.longitude,
      }
    }
    if (address.mapUrl) data.hasMap = address.mapUrl
  }

  // Ωράριο: μόνο οι ανοιχτές ημέρες (οι κλειστές απλώς λείπουν).
  const hours = chrome.hours
    .filter((row) => !row.closed && row.open && row.close && row.days?.length)
    .map((row) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: (row.days ?? []).map((day) => SCHEMA_DAYS[day]),
      opens: row.open,
      closes: row.close,
    }))
  if (hours.length > 0) data.openingHoursSpecification = hours

  // Γραμμή βλαβών: ξεχωριστό σημείο επικοινωνίας, διαθέσιμο όλο το 24ωρο.
  if (chrome.emergency) {
    data.contactPoint = {
      '@type': 'ContactPoint',
      contactType: 'emergency',
      telephone: telephone(chrome.emergency.href),
      availableLanguage: ['el'],
      hoursAvailable: {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: Object.values(SCHEMA_DAYS),
        opens: '00:00',
        closes: '23:59',
      },
    }
  }

  if (chrome.social.length > 0) data.sameAs = chrome.social.map((entry) => entry.url)
  return data
}

/** Ένα βήμα της διαδρομής πλοήγησης (breadcrumbs), π.χ. "Υπηρεσίες" -> "/ypiresies". */
export interface Crumb {
  label: string
  href: string
}

/**
 * Η διαδρομή πλοήγησης για τη Google (BreadcrumbList): στα αποτελέσματα
 * εμφανίζεται "vardalisgaz.gr > Υπηρεσίες > Θέρμανση" αντί για σκέτο URL.
 */
export function breadcrumbJsonLd(crumbs: Crumb[], siteUrl: string): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.label,
      item: absoluteUrl(siteUrl, crumb.href),
    })),
  }
}

/**
 * Μια υπηρεσία για τη Google (Service), συνδεδεμένη με την επιχείρηση
 * (provider -> το @id του localBusinessJsonLd): η Google ξέρει ότι την
 * υπηρεσία την προσφέρει η Vardalis Gaz.
 */
export function serviceJsonLd(
  service: {
    title: string
    path: string
    description?: string | null
    category?: string | null
    image?: string | null
  },
  siteUrl: string,
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: service.title,
    url: absoluteUrl(siteUrl, service.path),
    ...(service.description ? { description: service.description } : {}),
    ...(service.category ? { serviceType: service.category } : {}),
    ...(service.image ? { image: absolute(siteUrl, service.image) } : {}),
    provider: { '@id': absoluteUrl(siteUrl, '/#business') },
    areaServed: { '@type': 'Country', name: 'Ελλάδα' },
  }
}

/**
 * Συχνές ερωτήσεις για τη Google (FAQPage): ερώτηση και απάντηση, σε απλό
 * κείμενο. Ένα ανά σελίδα, με όλες τις ερωτήσεις της.
 */
export function faqJsonLd(
  items: Array<{ question: string; answer: string }>,
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  }
}

/**
 * Το JSON για μέσα σε <script type="application/ld+json">. Το "<" γίνεται
 * \u003c, ώστε κείμενο από το CMS να μην μπορεί ποτέ να κλείσει το script
 * (π.χ. "</script>") και να εκτελέσει κώδικα στη σελίδα.
 */
export function jsonLdScript(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}
