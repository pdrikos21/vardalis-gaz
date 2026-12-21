/**
 * Ανάγνωση του περιεχομένου (κατηγορίες, υπηρεσίες, έργα, ανακατευθύνσεις)
 * από το CMS για τις σελίδες του site.
 *
 * - ΠΑΝΤΑ με τα δικαιώματα ΕΠΙΣΚΕΠΤΗ (overrideAccess: false) και χωρίς
 *   πρόχειρα (draft: false): ένα πρόχειρο δεν φτάνει ποτέ στο δημόσιο site,
 *   ούτε μέσα από ένα link ή μια σχέση.
 * - Το cache() του React: αν η ίδια ανάγνωση χρειαστεί δύο φορές στο ίδιο
 *   αίτημα (π.χ. για τα metadata ΚΑΙ για τη σελίδα), η βάση ρωτιέται μία.
 * - Οι σελίδες αποδίδονται σε κάθε αίτημα (connection()), όχι στο build.
 */
import config from '@payload-config'
import { notFound, permanentRedirect, redirect } from 'next/navigation'
import { connection } from 'next/server'
import { getPayload, type Where } from 'payload'
import { cache } from 'react'

import type { Page, Project, Service, ServiceCategory } from '@/payload-types'

import { relationId, type CategoryItem, type ServiceItem } from './catalog'
import { getPreviewUser } from './draft'
import { toImage, type ImageData } from './media'
import { redirectCandidates, redirectTarget, type RedirectDoc } from './redirects'
import type { SitemapDoc } from './sitemap'

/** Ό,τι βλέπει ένας ανώνυμος επισκέπτης. */
const PUBLIC = { overrideAccess: false, draft: false } as const

/** Όριο ασφαλείας για τις λίστες (ένα site εταιρείας έχει δεκάδες, όχι χιλιάδες). */
const MAX_ITEMS = 500

/**
 * Για τη σελίδα ενός εγγράφου (σελίδα, υπηρεσία, έργο): σε προεπισκόπηση,
 * ο συνδεδεμένος χρήστης βλέπει και το πρόχειρο. Αλλιώς ό,τι ο επισκέπτης.
 * Οι λίστες (κάρτες, μενού, sitemap) μένουν ΠΑΝΤΑ με τα δημοσιευμένα.
 */
async function readDocument() {
  const user = await getPreviewUser()
  return user ? ({ overrideAccess: false, draft: true, user } as const) : PUBLIC
}

const payloadInstance = async () => {
  await connection()
  return getPayload({ config })
}

export function toCategoryItem(doc: ServiceCategory): CategoryItem {
  return {
    id: doc.id,
    title: doc.title,
    slug: doc.slug ?? '',
    parent: relationId(doc.parent),
    description: doc.description?.trim() || null,
  }
}

function toServiceItem(doc: Pick<Service, 'id' | 'title' | 'slug' | 'excerpt' | 'category'>) {
  return {
    id: doc.id,
    title: doc.title,
    slug: doc.slug ?? '',
    excerpt: doc.excerpt?.trim() || null,
    category: relationId(doc.category),
  } satisfies ServiceItem
}

/** Όλες οι κατηγορίες, με τη σειρά του CMS (drag-and-drop). */
export const listCategories = cache(async (): Promise<CategoryItem[]> => {
  const payload = await payloadInstance()
  const { docs } = await payload.find({
    collection: 'service-categories',
    depth: 0,
    limit: MAX_ITEMS,
    pagination: false,
    sort: '_order',
    ...PUBLIC,
  })
  return docs.filter((doc) => doc.slug).map(toCategoryItem)
})

/** Όλες οι δημοσιευμένες υπηρεσίες, με τη σειρά του CMS. */
export const listServices = cache(async (): Promise<ServiceItem[]> => {
  const payload = await payloadInstance()
  const { docs } = await payload.find({
    collection: 'services',
    depth: 0,
    limit: MAX_ITEMS,
    pagination: false,
    sort: '_order',
    select: { title: true, slug: true, excerpt: true, category: true },
    ...PUBLIC,
  })
  return docs.filter((doc) => doc.slug).map(toServiceItem)
})

/** Μία σελίδα του Page Builder από το slug της (depth 1: εικόνες, links). */
export const getPage = cache(async (slug: string): Promise<Page | null> => {
  const payload = await payloadInstance()
  const { docs } = await payload.find({
    collection: 'pages',
    where: { slug: { equals: slug } },
    depth: 1,
    limit: 1,
    // Σε προεπισκόπηση: και το πρόχειρο της σελίδας.
    ...(await readDocument()),
  })
  return docs[0] ?? null
})

/** Η σελίδα με αυτό το id (η αρχική, από τις Ρυθμίσεις site), αν είναι δημοσιευμένη. */
export const getPageById = cache(async (id: number): Promise<Page | null> => {
  const payload = await payloadInstance()
  const { docs } = await payload.find({
    collection: 'pages',
    where: { id: { equals: id } },
    depth: 1,
    limit: 1,
    // Σε προεπισκόπηση: και το πρόχειρο της αρχικής σελίδας.
    ...(await readDocument()),
  })
  return docs[0] ?? null
})

/** Μία υπηρεσία από το slug της (depth 2: κατηγορία και η γονική της, εικόνες). */
export const getService = cache(async (slug: string): Promise<Service | null> => {
  const payload = await payloadInstance()
  const { docs } = await payload.find({
    collection: 'services',
    where: { slug: { equals: slug } },
    depth: 2,
    limit: 1,
    // Σε προεπισκόπηση: και το πρόχειρο της υπηρεσίας.
    ...(await readDocument()),
  })
  return docs[0] ?? null
})

/** Μία κατηγορία από το slug της (depth 1: η εικόνα της καρτέλας SEO). */
export const getCategory = cache(async (slug: string): Promise<ServiceCategory | null> => {
  const payload = await payloadInstance()
  const { docs } = await payload.find({
    collection: 'service-categories',
    where: { slug: { equals: slug } },
    depth: 1,
    limit: 1,
    ...PUBLIC,
  })
  return docs[0] ?? null
})

/** Ένα έργο από το slug του (depth 1: φωτογραφίες και υπηρεσίες). */
export const getProject = cache(async (slug: string): Promise<Project | null> => {
  const payload = await payloadInstance()
  const { docs } = await payload.find({
    collection: 'projects',
    where: { slug: { equals: slug } },
    depth: 1,
    limit: 1,
    // Σε προεπισκόπηση: και το πρόχειρο του έργου.
    ...(await readDocument()),
  })
  return docs[0] ?? null
})

/** Ένα έργο από το id του (block "Πριν και μετά"), αν είναι δημοσιευμένο. */
export const getProjectById = cache(async (id: number): Promise<Project | null> => {
  const payload = await payloadInstance()
  const { docs } = await payload.find({
    collection: 'projects',
    where: { id: { equals: id } },
    depth: 1,
    limit: 1,
    ...PUBLIC,
  })
  return docs[0] ?? null
})

/** Τα στοιχεία ενός έργου για τις κάρτες. */
export type ProjectCardData = Pick<
  Project,
  'id' | 'title' | 'slug' | 'area' | 'completedAt' | 'excerpt' | 'coverImage' | 'services'
>

const PROJECT_CARD_SELECT = {
  title: true,
  slug: true,
  area: true,
  completedAt: true,
  excerpt: true,
  coverImage: true,
  services: true,
} as const

/**
 * Έργα για τις λίστες, νεότερα πρώτα. Με serviceId: μόνο όσα έγιναν με αυτή
 * την υπηρεσία. Με exclude: χωρίς ένα έργο (το τρέχον, στα "σχετικά").
 * Με featured: μόνο όσα έχουν "Προβολή στην αρχική". Με ids: μόνο αυτά
 * (η σειρά του συντάκτη εφαρμόζεται μετά, με το orderByIds).
 */
export async function listProjects({
  serviceId,
  exclude,
  featured,
  ids,
  page = 1,
  limit = 12,
}: {
  serviceId?: number
  exclude?: number
  featured?: boolean
  ids?: number[]
  page?: number
  limit?: number
} = {}) {
  const payload = await payloadInstance()
  const conditions: Where[] = [
    ...(serviceId ? [{ services: { contains: serviceId } }] : []),
    ...(exclude ? [{ id: { not_equals: exclude } }] : []),
    ...(featured ? [{ featured: { equals: true } }] : []),
    ...(ids ? [{ id: { in: ids } }] : []),
  ]
  return payload.find({
    collection: 'projects',
    where: conditions.length > 0 ? { and: conditions } : undefined,
    depth: 1,
    page,
    limit,
    sort: ['-completedAt', '-createdAt'],
    select: PROJECT_CARD_SELECT,
    ...PUBLIC,
  })
}

/** Οι υπηρεσίες που έχουν τουλάχιστον ένα δημοσιευμένο έργο (για τα φίλτρα). */
export const listServicesWithProjects = cache(async (): Promise<ServiceItem[]> => {
  const payload = await payloadInstance()
  const [services, projects] = await Promise.all([
    listServices(),
    payload.find({
      collection: 'projects',
      depth: 0,
      limit: MAX_ITEMS,
      pagination: false,
      select: { services: true },
      ...PUBLIC,
    }),
  ])
  const used = new Set(projects.docs.flatMap((doc) => (doc.services ?? []).map(relationId)))
  return services.filter((service) => used.has(service.id))
})

/**
 * Οι δημοσιευμένες υπηρεσίες για ένα αποτέλεσμα του οδηγού "Τι χρειάζομαι;"
 * (πεδίο "Οδηγός" της υπηρεσίας), με τη σειρά του CMS.
 */
export const listWizardServices = cache(async (resultId: string): Promise<ServiceItem[]> => {
  const payload = await payloadInstance()
  const { docs } = await payload.find({
    collection: 'services',
    where: { wizardResults: { in: [resultId] } },
    depth: 0,
    limit: 6,
    sort: '_order',
    select: { title: true, slug: true, excerpt: true, category: true },
    ...PUBLIC,
  })
  return docs.filter((doc) => doc.slug).map(toServiceItem)
})

/** Ένας προμηθευτής για το block "Προμηθευτές". */
export interface SupplierItem {
  id: number
  name: string
  website: string | null
  logo: ImageData | null
}

/** Οι ορατοί προμηθευτές ("Εμφανίζεται στο site"), με τη σειρά του CMS. */
export const listSuppliers = cache(async (): Promise<SupplierItem[]> => {
  const payload = await payloadInstance()
  const { docs } = await payload.find({
    collection: 'suppliers',
    depth: 1,
    limit: MAX_ITEMS,
    pagination: false,
    sort: '_order',
    select: { name: true, website: true, logo: true },
    ...PUBLIC,
  })
  return docs.map((doc) => ({
    id: doc.id,
    name: doc.name,
    website: doc.website?.trim() || null,
    // Το αρχικό αρχείο: τα κομμένα μεγέθη (4:3) θα έκοβαν το λογότυπο.
    logo: toImage(doc.logo),
  }))
})

/** Μια μαρτυρία πελάτη για το block "Μαρτυρίες". */
export interface TestimonialItem {
  id: number
  name: string
  area: string | null
  quote: string
  /** Η υπηρεσία που έγινε, αν είναι δημοσιευμένη (σύνδεσμος). */
  service: { title: string; slug: string } | null
}

/**
 * Οι μαρτυρίες που εμφανίζονται στο site, με τη σειρά του CMS. Με ids: μόνο
 * αυτές (η σειρά του συντάκτη εφαρμόζεται μετά, με το orderByIds).
 */
export async function listTestimonials({
  ids,
  limit = MAX_ITEMS,
}: { ids?: number[]; limit?: number } = {}): Promise<TestimonialItem[]> {
  const payload = await payloadInstance()
  const { docs } = await payload.find({
    collection: 'testimonials',
    where: ids ? { id: { in: ids } } : undefined,
    depth: 1,
    limit,
    sort: '_order',
    select: { name: true, area: true, quote: true, service: true },
    ...PUBLIC,
  })
  return docs.map((doc) => {
    // Μόνο δημοσιευμένη υπηρεσία: μια πρόχειρη έρχεται ως σκέτο id.
    const service = typeof doc.service === 'object' && doc.service?.slug ? doc.service : null
    return {
      id: doc.id,
      name: doc.name,
      area: doc.area?.trim() || null,
      quote: doc.quote,
      service: service ? { title: service.title, slug: service.slug ?? '' } : null,
    }
  })
}

/** Ένα μέλος της ομάδας για το block "Ομάδα". */
export interface TeamMemberItem {
  id: number
  name: string
  role: string
  bio: string | null
  photo: ImageData | null
}

/** Τα μέλη της ομάδας που εμφανίζονται στο site, με τη σειρά του CMS. */
export const listTeam = cache(async (): Promise<TeamMemberItem[]> => {
  const payload = await payloadInstance()
  const { docs } = await payload.find({
    collection: 'team-members',
    depth: 1,
    limit: MAX_ITEMS,
    pagination: false,
    sort: '_order',
    select: { name: true, role: true, bio: true, photo: true },
    ...PUBLIC,
  })
  return docs.map((doc) => ({
    id: doc.id,
    name: doc.name,
    role: doc.role,
    bio: doc.bio?.trim() || null,
    photo: toImage(doc.photo),
  }))
})

/**
 * Όλες οι δημόσιες σελίδες του CMS, για το sitemap.xml. Η αρχική σελίδα του
 * Page Builder (homePageId) παραλείπεται: είναι ήδη το "/".
 */
export async function listSitemapDocs(homePageId: number | null = null): Promise<SitemapDoc[]> {
  const payload = await payloadInstance()
  const read = { depth: 0, limit: MAX_ITEMS, pagination: false, ...PUBLIC } as const
  const select = { slug: true, updatedAt: true } as const
  const [pages, services, categories, projects] = await Promise.all([
    payload.find({ collection: 'pages', select, ...read }),
    payload.find({ collection: 'services', select, ...read }),
    payload.find({ collection: 'service-categories', select, ...read }),
    payload.find({ collection: 'projects', select, ...read }),
  ])
  const docs = (
    collection: SitemapDoc['collection'],
    list: Array<{ slug?: string | null; updatedAt: string }>,
  ) =>
    list.flatMap((doc) =>
      doc.slug ? [{ collection, slug: doc.slug, updatedAt: doc.updatedAt }] : [],
    )
  return [
    ...docs(
      'pages',
      pages.docs.filter((page) => page.id !== homePageId),
    ),
    ...docs('service-categories', categories.docs),
    ...docs('services', services.docs),
    ...docs('projects', projects.docs),
  ]
}

/**
 * Για μια διεύθυνση που δεν βρέθηκε: αν υπάρχει ανακατεύθυνση στο CMS (παλιό
 * URL ή slug που άλλαξε), ο επισκέπτης πηγαίνει στη νέα σελίδα. Αλλιώς
 * εμφανίζεται η σελίδα 404.
 *
 * Το Next.js στέλνει 308 (μόνιμη) ή 307 (προσωρινή): οι σύγχρονες εκδοχές
 * του 301 και 302, που η Google αντιμετωπίζει ακριβώς το ίδιο.
 */
export async function redirectOrNotFound(pathname: string, search = ''): Promise<never> {
  let target: { href: string; permanent: boolean } | null = null
  try {
    const payload = await payloadInstance()
    const candidates = redirectCandidates(pathname, search)
    const { docs } = await payload.find({
      collection: 'redirects',
      where: { from: { in: candidates } },
      depth: 1,
      limit: candidates.length,
      ...PUBLIC,
    })
    // Προτεραιότητα με τη σειρά των υποψηφίων (πρώτα η ακριβής, με το query).
    for (const candidate of candidates) {
      const doc = docs.find((item) => item.from === candidate)
      target = doc ? redirectTarget(doc as RedirectDoc, pathname) : null
      if (target) break
    }
  } catch (error) {
    // Χωρίς βάση: απλώς η σελίδα 404 (η ανακατεύθυνση δεν είναι κρίσιμη).
    console.error('[redirects] Η αναζήτηση ανακατεύθυνσης απέτυχε.', error)
  }
  if (target) {
    if (target.permanent) permanentRedirect(target.href)
    redirect(target.href)
  }
  notFound()
}
