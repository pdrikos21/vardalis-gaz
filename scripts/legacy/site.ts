/**
 * Μενού, footer και στοιχεία επικοινωνίας από το παλιό site (κύμα 8.3).
 * Τα φτιάχνει το "pnpm legacy:import", μετά το περιεχόμενο και τις
 * ανακατευθύνσεις.
 *
 * Ο κανόνας: ΜΟΝΟ ΠΡΟΣΘΗΚΕΣ. Ό,τι έχει ήδη γράψει κάποιος στο admin δεν
 * αλλάζει ποτέ:
 *  - Μενού: το "Υπηρεσίες" παίρνει υπομενού με τις κατηγορίες (αν δεν έχει
 *    ήδη), και μπαίνει το "Η εταιρεία" (Προφίλ, Συνεργάτες) πριν από το
 *    "Επικοινωνία" (αν λείπει).
 *  - Footer: δύο στήλες (Υπηρεσίες, Η εταιρεία), μόνο αν δεν υπάρχει καμία.
 *  - Κουμπί δράσης: "Ζητήστε προσφορά", μόνο αν δεν έχει κείμενο ή διεύθυνση.
 *  - Επικοινωνία: τηλέφωνο, email και διεύθυνση του παλιού site, μόνο στα
 *    πεδία που είναι κενά.
 *
 * Τα links δείχνουν σε ΕΓΓΡΑΦΑ (κατηγορίες, σελίδες): ακολουθούν αν αλλάξει
 * το slug, και ό,τι είναι ακόμη πρόχειρο δεν φαίνεται στο μενού μέχρι το
 * "Publish" (π.χ. το "Η εταιρεία" εμφανίζεται μόλις δημοσιευτεί το Προφίλ).
 *
 * Το σχέδιο (τι αλλάζει) είναι καθαρές συναρτήσεις, ελεγμένες με tests.
 */
import type { Payload } from 'payload'

import type { Contact, Navigation } from '../../src/payload-types'

/** Τα στοιχεία επικοινωνίας του παλιού site (footer του vardalisgaz.gr). */
export const LEGACY_CONTACT = {
  phone: { label: 'Γραφείο', number: '210 6469096' },
  email: { label: 'Γενικές πληροφορίες', email: 'info@vardalisgaz.gr' },
  address: { street: 'Πατριάρχου Ιερεμίου 50-52', city: 'Αθήνα', postalCode: '114 75' },
} as const

type Reference = {
  relationTo: 'service-categories' | 'pages'
  value: number
}
type MenuLink = {
  label: string
  type: 'reference' | 'custom'
  reference?: Reference
  url?: string
  newTab: boolean
}

const referenceLink = (label: string, reference: Reference): MenuLink => ({
  label,
  type: 'reference',
  reference,
  newTab: false,
})
const customLink = (label: string, url: string): MenuLink => ({
  label,
  type: 'custom',
  url,
  newTab: false,
})

/** Τα έγγραφα που χρειάζεται το μενού (όσα βρέθηκαν). */
export interface SiteDocs {
  categories: { title: string; id: number }[]
  profile?: number
  partners?: number
}

type Header = NonNullable<Navigation['header']>
type FooterColumns = NonNullable<Navigation['footerColumns']>
type Cta = NonNullable<Navigation['cta']>

/** Το κουμπί δράσης, αν δεν έχει οριστεί: ανοίγει τη φόρμα στο "Ζητώ προσφορά". */
export const DEFAULT_CTA = {
  enabled: true,
  ...customLink('Ζητήστε προσφορά', '/epikoinonia?eidos=prosfora'),
}

/** Ίδια ετικέτα, χωρίς πεζά/κεφαλαία και τόνους ("Υπηρεσίες" = "ΥΠΗΡΕΣΙΕΣ"). */
const same = (a: string | null | undefined, b: string) =>
  (a ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim() ===
  b.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Το μέγιστο του admin για το κύριο μενού (Navigation.ts). */
const MAX_HEADER = 7

/** Τι προστίθεται στο μενού και στο footer. Δεν αλλάζει ό,τι υπάρχει. */
export function planNavigation(
  current: { header?: Header | null; footerColumns?: FooterColumns | null; cta?: Cta | null },
  docs: SiteDocs,
): { header: Header; footerColumns: FooterColumns; cta: Cta; changes: string[] } {
  const header: Header = [...(current.header ?? [])]
  const footerColumns: FooterColumns = [...(current.footerColumns ?? [])]
  const changes: string[] = []
  const categoryLinks = docs.categories.map((category) =>
    referenceLink(category.title, { relationTo: 'service-categories', value: category.id }),
  )
  const companyLinks = [
    ...(docs.profile
      ? [referenceLink('Προφίλ', { relationTo: 'pages', value: docs.profile })]
      : []),
    ...(docs.partners
      ? [referenceLink('Συνεργάτες', { relationTo: 'pages', value: docs.partners })]
      : []),
  ]

  // 1. "Υπηρεσίες": υπομενού με τις κατηγορίες (αν δεν υπάρχει καν, μπαίνει πρώτο).
  const services = header.findIndex((item) => same(item.label, 'Υπηρεσίες'))
  if (services === -1 && header.length < MAX_HEADER && categoryLinks.length > 0) {
    header.unshift({ ...customLink('Υπηρεσίες', '/ypiresies'), children: categoryLinks })
    changes.push('Μενού: νέο "Υπηρεσίες" με υπομενού τις κατηγορίες')
  } else if (services !== -1 && !(header[services]!.children ?? []).length) {
    header[services] = { ...header[services]!, children: categoryLinks }
    changes.push(`Μενού: υπομενού στο "Υπηρεσίες" (${categoryLinks.length} κατηγορίες)`)
  }

  // 2. "Η εταιρεία": Προφίλ και Συνεργάτες, πριν από το "Επικοινωνία".
  const hasCompany = header.some((item) => same(item.label, 'Η εταιρεία'))
  if (!hasCompany && companyLinks.length > 0 && header.length < MAX_HEADER) {
    const company = {
      ...(docs.profile
        ? referenceLink('Η εταιρεία', { relationTo: 'pages', value: docs.profile })
        : customLink('Η εταιρεία', '/profil')),
      children: companyLinks,
    }
    const contact = header.findIndex((item) => same(item.label, 'Επικοινωνία'))
    header.splice(contact === -1 ? header.length : contact, 0, company)
    changes.push('Μενού: νέο "Η εταιρεία" (Προφίλ, Συνεργάτες)')
  }

  // 3. Footer: δύο στήλες, μόνο αν δεν έχει καμία.
  if (footerColumns.length === 0) {
    if (categoryLinks.length > 0) footerColumns.push({ title: 'Υπηρεσίες', links: categoryLinks })
    footerColumns.push({
      title: 'Η εταιρεία',
      links: [
        ...companyLinks,
        customLink('Έργα', '/erga'),
        customLink('Εξοικονόμηση', '/exoikonomisi'),
      ],
    })
    changes.push('Footer: στήλες "Υπηρεσίες" και "Η εταιρεία"')
  }

  // 4. Κουμπί δράσης: μόνο αν λείπει (το admin δεν σώζει το μενού χωρίς αυτό).
  const existing = current.cta
  const ctaLinked =
    existing?.type === 'reference' ? Boolean(existing.reference) : Boolean(existing?.url?.trim())
  let cta: Cta
  if (existing?.label?.trim() && ctaLinked) cta = existing
  else {
    cta = { ...DEFAULT_CTA }
    changes.push('Μενού: κουμπί "Ζητήστε προσφορά"')
  }

  return { header, footerColumns, cta, changes }
}

/** Τι συμπληρώνεται στα στοιχεία επικοινωνίας: ΜΟΝΟ τα κενά πεδία. */
export function planContact(current: Partial<Contact>): {
  data: Partial<Contact>
  changes: string[]
} {
  const data: Partial<Contact> = {}
  const changes: string[] = []
  if (!current.phones?.length) {
    data.phones = [{ ...LEGACY_CONTACT.phone }]
    changes.push(`Επικοινωνία: τηλέφωνο ${LEGACY_CONTACT.phone.number}`)
  }
  if (!current.emails?.length) {
    data.emails = [{ ...LEGACY_CONTACT.email }]
    changes.push(`Επικοινωνία: email ${LEGACY_CONTACT.email.email}`)
  }
  const address = current.address ?? {}
  const missing = (['street', 'city', 'postalCode'] as const).filter((key) => !address[key]?.trim())
  if (missing.length > 0) {
    data.address = {
      ...address,
      ...Object.fromEntries(missing.map((key) => [key, LEGACY_CONTACT.address[key]])),
    }
    changes.push(`Επικοινωνία: διεύθυνση (${missing.length} πεδία)`)
  }
  return { data, changes }
}

/** Εφαρμόζει τα σχέδια στη βάση. Επιστρέφει τι άλλαξε (κενό αν τίποτα). */
export async function importLegacySite({
  payload,
  categorySlugs,
  log = () => {},
}: {
  payload: Payload
  /** Οι κατηγορίες του υπομενού, με τη σειρά τους. */
  categorySlugs: readonly string[]
  log?: (line: string) => void
}): Promise<string[]> {
  const find = async (collection: 'service-categories' | 'pages', slug: string) =>
    (
      await payload.find({
        collection,
        where: { slug: { equals: slug } },
        limit: 1,
        draft: true,
        depth: 0,
        overrideAccess: true,
      })
    ).docs[0] as { id: number; title?: string } | undefined

  const categories: SiteDocs['categories'] = []
  for (const slug of categorySlugs) {
    const doc = await find('service-categories', slug)
    if (doc) categories.push({ id: doc.id, title: doc.title ?? slug })
  }
  const docs: SiteDocs = {
    categories,
    profile: (await find('pages', 'profil'))?.id,
    partners: (await find('pages', 'synergates'))?.id,
  }

  const navigation = await payload.findGlobal({
    slug: 'navigation',
    depth: 0,
    overrideAccess: true,
  })
  const nav = planNavigation(navigation, docs)
  if (nav.changes.length > 0) {
    await payload.updateGlobal({
      slug: 'navigation',
      data: { header: nav.header, footerColumns: nav.footerColumns, cta: nav.cta },
      depth: 0,
      overrideAccess: true,
    })
  }

  const contact = await payload.findGlobal({ slug: 'contact', depth: 0, overrideAccess: true })
  const plan = planContact(contact)
  if (plan.changes.length > 0) {
    await payload.updateGlobal({
      slug: 'contact',
      data: plan.data,
      depth: 0,
      overrideAccess: true,
    })
  }

  const changes = [...nav.changes, ...plan.changes]
  for (const change of changes) log(`[ΝΕΟ] ${change}`)
  return changes
}
