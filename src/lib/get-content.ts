/**
 * Ανάγνωση του περιεχομένου (κατηγορίες, υπηρεσίες, έργα, ανακατευθύνσεις)
 * από το CMS για τις σελίδες του site.
 *
 * - ΠΑΝΤΑ με τα δικαιώματα ΕΠΙΣΚΕΠΤΗ (overrideAccess: false) και χωρίς
 *   πρόχειρα (draft: false): ένα πρόχειρο δεν φτάνει ποτέ στο δημόσιο site,
 *   ούτε μέσα από ένα link ή μια σχέση.
 * - Σε production κάθε δημόσια ανάγνωση μένει στην cache του Next.js, με
 *   ετικέτες για τις συλλογές από τις οποίες εξαρτάται (publicRead). Μια
 *   αλλαγή στο CMS ακυρώνει μόνο ό,τι επηρεάζει (lib/content-cache.ts).
 *   Η προεπισκόπηση (πρόχειρα) διαβάζει ΠΑΝΤΑ απευθείας από τη βάση.
 * - Το cache() του React: αν η ίδια ανάγνωση χρειαστεί δύο φορές στο ίδιο
 *   αίτημα (π.χ. για τα metadata ΚΑΙ για τη σελίδα), εκτελείται μία φορά.
 * - Οι σελίδες αποδίδονται σε κάθε αίτημα (connection()), όχι στο build.
 */
import config from '@payload-config'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import { unstable_cache } from 'next/cache'
import { notFound, permanentRedirect, redirect } from 'next/navigation'
import { connection } from 'next/server'
import { getPayload, type Payload, type Where } from 'payload'
import { cache } from 'react'

import type { Page, Project, Service, ServiceCategory } from '@/payload-types'

import { relationId, type CategoryItem, type ServiceItem } from './catalog'
import {
  CONTENT_REVALIDATE_SECONDS,
  contentCacheEnabled,
  contentTag,
  type ContentSource,
} from './content-cache'
import { LEGAL_DEFAULT_UPDATED, type LegalKind } from './legal'
import { getPreviewUser } from './draft'
import { toImage, type ImageData } from './media'
import { redirectCandidates, redirectTarget, type RedirectDoc } from './redirects'
import { normalizeSettings, type SavingsSettings } from './savings'
import type { SitemapDoc } from './sitemap'

/** Ό,τι βλέπει ένας ανώνυμος επισκέπτης. */
const PUBLIC = { overrideAccess: false, draft: false } as const

/** Όριο ασφαλείας για τις λίστες (ένα site εταιρείας έχει δεκάδες, όχι χιλιάδες). */
const MAX_ITEMS = 500

/** Οι ρυθμίσεις ανάγνωσης της προεπισκόπησης (πρόχειρα, συνδεδεμένος χρήστης). */
type PreviewRead = {
  overrideAccess: false
  draft: true
  user: NonNullable<Awaited<ReturnType<typeof getPreviewUser>>>
}
type ReadOptions = typeof PUBLIC | PreviewRead

/**
 * Για τη σελίδα ενός εγγράφου (σελίδα, υπηρεσία, έργο): σε προεπισκόπηση,
 * ο συνδεδεμένος χρήστης βλέπει και το πρόχειρο. Αλλιώς null (ό,τι ο
 * επισκέπτης, από την cache). Οι λίστες (κάρτες, μενού, sitemap) μένουν
 * ΠΑΝΤΑ με τα δημοσιευμένα.
 */
async function previewRead(): Promise<PreviewRead | null> {
  const user = await getPreviewUser()
  return user ? { overrideAccess: false, draft: true, user } : null
}

const payloadInstance = async () => {
  await connection()
  return getPayload({ config })
}

/** Τα registered ονόματα των αναγνώσεων (το καθένα μία φορά: κλειδί της cache). */
const READ_NAMES = new Set<string>()

/**
 * Μια δημόσια ανάγνωση με cache σε production. Το name είναι μέρος του
 * κλειδιού της cache (μαζί με τα ορίσματα) και το sources λέει από ποιες
 * συλλογές εξαρτάται το αποτέλεσμα: μια αλλαγή σε οποιαδήποτε από αυτές
 * το ανανεώνει αμέσως (hooks/revalidateContent.ts).
 */
export function publicRead<A extends unknown[], R>(
  name: string,
  sources: ContentSource[],
  loader: (payload: Payload, ...args: A) => Promise<R>,
): (...args: A) => Promise<R> {
  if (READ_NAMES.has(name)) throw new Error(`Διπλό όνομα ανάγνωσης: ${name}`)
  READ_NAMES.add(name)
  const run = async (...args: A) => loader(await getPayload({ config }), ...args)
  const cached = unstable_cache(run, ['content', name], {
    tags: sources.map(contentTag),
    revalidate: CONTENT_REVALIDATE_SECONDS,
  })
  return async (...args: A) => {
    // Απόδοση σε κάθε αίτημα: δεν τρέχει στο build (εκεί δεν υπάρχει βάση).
    await connection()
    return contentCacheEnabled() ? cached(...args) : run(...args)
  }
}

/** Οι εξαρτήσεις όσων δείχνουν εικόνες, links και σχετικά έγγραφα. */
const PAGE_SOURCES: ContentSource[] = [
  'pages',
  'media',
  'services',
  'service-categories',
  'projects',
]
const PROJECT_SOURCES: ContentSource[] = ['projects', 'services', 'media', 'suppliers']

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
export const listCategories = cache(
  publicRead('listCategories', ['service-categories'], async (payload): Promise<CategoryItem[]> => {
    const { docs } = await payload.find({
      collection: 'service-categories',
      depth: 0,
      limit: MAX_ITEMS,
      pagination: false,
      sort: '_order',
      ...PUBLIC,
    })
    return docs.filter((doc) => doc.slug).map(toCategoryItem)
  }),
)

/** Όλες οι δημοσιευμένες υπηρεσίες, με τη σειρά του CMS. */
export const listServices = cache(
  publicRead('listServices', ['services'], async (payload): Promise<ServiceItem[]> => {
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
  }),
)

/** Μία σελίδα του Page Builder (depth 1: εικόνες, links). */
function findPage(payload: Payload, where: Where, options: ReadOptions): Promise<Page | null> {
  return payload
    .find({ collection: 'pages', where, depth: 1, limit: 1, ...options })
    .then(({ docs }) => docs[0] ?? null)
}

const publicPage = publicRead('getPage', PAGE_SOURCES, (payload, slug: string) =>
  findPage(payload, { slug: { equals: slug } }, PUBLIC),
)
const publicPageById = publicRead('getPageById', PAGE_SOURCES, (payload, id: number) =>
  findPage(payload, { id: { equals: id } }, PUBLIC),
)

/** Μία σελίδα του Page Builder από το slug της. */
export const getPage = cache(async (slug: string): Promise<Page | null> => {
  // Σε προεπισκόπηση: και το πρόχειρο της σελίδας (χωρίς cache).
  const preview = await previewRead()
  return preview
    ? findPage(await payloadInstance(), { slug: { equals: slug } }, preview)
    : publicPage(slug)
})

/** Η σελίδα με αυτό το id (η αρχική, από τις Ρυθμίσεις site), αν είναι δημοσιευμένη. */
export const getPageById = cache(async (id: number): Promise<Page | null> => {
  // Σε προεπισκόπηση: και το πρόχειρο της αρχικής σελίδας (χωρίς cache).
  const preview = await previewRead()
  return preview
    ? findPage(await payloadInstance(), { id: { equals: id } }, preview)
    : publicPageById(id)
})

/** Μία υπηρεσία (depth 2: κατηγορία και η γονική της, εικόνες). */
function findService(payload: Payload, slug: string, options: ReadOptions) {
  return payload
    .find({
      collection: 'services',
      where: { slug: { equals: slug } },
      depth: 2,
      limit: 1,
      ...options,
    })
    .then(({ docs }) => docs[0] ?? null)
}

const publicService = publicRead(
  'getService',
  ['services', 'service-categories', 'media'],
  (payload, slug: string) => findService(payload, slug, PUBLIC),
)

/** Μία υπηρεσία από το slug της. */
export const getService = cache(async (slug: string): Promise<Service | null> => {
  // Σε προεπισκόπηση: και το πρόχειρο της υπηρεσίας (χωρίς cache).
  const preview = await previewRead()
  return preview ? findService(await payloadInstance(), slug, preview) : publicService(slug)
})

/** Μία κατηγορία από το slug της (depth 1: η εικόνα της καρτέλας SEO). */
export const getCategory = cache(
  publicRead(
    'getCategory',
    ['service-categories', 'media'],
    async (payload, slug: string): Promise<ServiceCategory | null> => {
      const { docs } = await payload.find({
        collection: 'service-categories',
        where: { slug: { equals: slug } },
        depth: 1,
        limit: 1,
        ...PUBLIC,
      })
      return docs[0] ?? null
    },
  ),
)

/**
 * Ένα έργο (depth 2: φωτογραφίες, υπηρεσίες και το τεχνικό σχέδιό τους,
 * προμηθευτές, κύμα 9.14).
 */
function findProject(payload: Payload, where: Where, options: ReadOptions) {
  return payload
    .find({ collection: 'projects', where, depth: 2, limit: 1, ...options })
    .then(({ docs }) => docs[0] ?? null)
}

const publicProject = publicRead('getProject', PROJECT_SOURCES, (payload, slug: string) =>
  findProject(payload, { slug: { equals: slug } }, PUBLIC),
)

/** Ένα έργο από το slug του. */
export const getProject = cache(async (slug: string): Promise<Project | null> => {
  // Σε προεπισκόπηση: και το πρόχειρο του έργου (χωρίς cache).
  const preview = await previewRead()
  return preview
    ? findProject(await payloadInstance(), { slug: { equals: slug } }, preview)
    : publicProject(slug)
})

/** Ένα έργο από το id του (block "Πριν και μετά"), αν είναι δημοσιευμένο. */
export const getProjectById = cache(
  publicRead('getProjectById', PROJECT_SOURCES, (payload, id: number) =>
    findProject(payload, { id: { equals: id } }, PUBLIC),
  ),
)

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
export interface ProjectQuery {
  serviceId?: number
  exclude?: number
  featured?: boolean
  ids?: number[]
  page?: number
  limit?: number
}

const publicProjects = publicRead(
  'listProjects',
  PROJECT_SOURCES,
  async (payload, { serviceId, exclude, featured, ids, page = 1, limit = 12 }: ProjectQuery) => {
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
  },
)

export function listProjects(query: ProjectQuery = {}) {
  return publicProjects(query)
}

/** Οι υπηρεσίες που έχουν τουλάχιστον ένα δημοσιευμένο έργο (για τα φίλτρα). */
const publicProjectServiceIds = publicRead(
  'projectServiceIds',
  ['projects'],
  async (payload): Promise<number[]> => {
    const projects = await payload.find({
      collection: 'projects',
      depth: 0,
      limit: MAX_ITEMS,
      pagination: false,
      select: { services: true },
      ...PUBLIC,
    })
    const ids = projects.docs.flatMap((doc) => (doc.services ?? []).map(relationId))
    return [...new Set(ids)].filter((id): id is number => id !== null)
  },
)

export const listServicesWithProjects = cache(async (): Promise<ServiceItem[]> => {
  const [services, ids] = await Promise.all([listServices(), publicProjectServiceIds()])
  const used = new Set(ids)
  return services.filter((service) => used.has(service.id))
})

/**
 * Οι δημοσιευμένες υπηρεσίες για ένα αποτέλεσμα του οδηγού "Τι χρειάζομαι;"
 * (πεδίο "Οδηγός" της υπηρεσίας), με τη σειρά του CMS.
 */
export const listWizardServices = cache(
  publicRead(
    'listWizardServices',
    ['services'],
    async (payload, resultId: string): Promise<ServiceItem[]> => {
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
    },
  ),
)

/**
 * Πόσα δημοσιευμένα έργα και υπηρεσίες, και πόσοι προμηθευτές υπάρχουν (κύμα
 * 9.14): για τα αυτόματα στατιστικά του block "Αριθμοί". Οι προμηθευτές
 * μετρούν όλοι (και όσοι δεν δείχνουν ακόμα το λογότυπό τους): φαίνεται μόνο
 * ο αριθμός, όχι ονόματα.
 */
export const countContent = cache(
  publicRead(
    'countContent',
    ['projects', 'services', 'suppliers'],
    async (payload): Promise<{ projects: number; services: number; suppliers: number }> => {
      const published = { _status: { equals: 'published' } } as const
      const [projects, services, suppliers] = await Promise.all([
        payload.count({ collection: 'projects', where: published, overrideAccess: true }),
        payload.count({ collection: 'services', where: published, overrideAccess: true }),
        payload.count({ collection: 'suppliers', overrideAccess: true }),
      ])
      return {
        projects: projects.totalDocs,
        services: services.totalDocs,
        suppliers: suppliers.totalDocs,
      }
    },
  ),
)

/** Ένας προμηθευτής για το block "Προμηθευτές". */
export interface SupplierItem {
  id: number
  name: string
  website: string | null
  logo: ImageData | null
}

/** Οι ορατοί προμηθευτές ("Εμφανίζεται στο site"), με τη σειρά του CMS. */
export const listSuppliers = cache(
  publicRead('listSuppliers', ['suppliers', 'media'], async (payload): Promise<SupplierItem[]> => {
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
  }),
)

/** Μια μαρτυρία πελάτη για το block "Μαρτυρίες". */
export interface TestimonialItem {
  id: number
  name: string
  area: string | null
  quote: string
  /** Η υπηρεσία που έγινε, αν είναι δημοσιευμένη (σύνδεσμος). */
  service: { title: string; slug: string } | null
  /** Κύμα 9.14: αστέρια, πηγή, πρωτότυπο, ημερομηνία, έργο. */
  rating: number | null
  source: 'direct' | 'google'
  sourceUrl: string | null
  publishedAt: string | null
  project: { title: string; slug: string } | null
}

/**
 * Οι μαρτυρίες που εμφανίζονται στο site, με τη σειρά του CMS. Με ids: μόνο
 * αυτές (η σειρά του συντάκτη εφαρμόζεται μετά, με το orderByIds).
 */
const publicTestimonials = publicRead(
  'listTestimonials',
  ['testimonials', 'services', 'projects'],
  async (
    payload,
    {
      ids,
      limit = MAX_ITEMS,
      featured,
      project,
    }: { ids?: number[]; limit?: number; featured?: boolean; project?: number },
  ): Promise<TestimonialItem[]> => {
    const conditions: Where[] = [
      ...(ids ? [{ id: { in: ids } }] : []),
      ...(featured ? [{ featured: { equals: true } }] : []),
      ...(project ? [{ project: { equals: project } }] : []),
    ]
    const { docs } = await payload.find({
      collection: 'testimonials',
      where: conditions.length > 0 ? { and: conditions } : undefined,
      depth: 1,
      limit,
      // Οι προβεβλημένες πρώτες, μετά η σειρά του CMS.
      sort: ['-featured', '_order'],
      select: {
        name: true,
        area: true,
        quote: true,
        service: true,
        rating: true,
        source: true,
        sourceUrl: true,
        publishedAt: true,
        project: true,
      },
      ...PUBLIC,
    })
    return docs.map((doc) => {
      // Μόνο δημοσιευμένη υπηρεσία: μια πρόχειρη έρχεται ως σκέτο id.
      const service = typeof doc.service === 'object' && doc.service?.slug ? doc.service : null
      const project = typeof doc.project === 'object' && doc.project?.slug ? doc.project : null
      return {
        id: doc.id,
        name: doc.name,
        area: doc.area?.trim() || null,
        quote: doc.quote,
        service: service ? { title: service.title, slug: service.slug ?? '' } : null,
        rating: typeof doc.rating === 'number' ? Math.round(doc.rating) : null,
        source: doc.source === 'google' ? 'google' : 'direct',
        sourceUrl: doc.sourceUrl?.trim() || null,
        publishedAt: doc.publishedAt ?? null,
        project: project ? { title: project.title, slug: project.slug ?? '' } : null,
      }
    })
  },
)

export function listTestimonials(
  query: { ids?: number[]; limit?: number; featured?: boolean; project?: number } = {},
) {
  return publicTestimonials(query)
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
export const listTeam = cache(
  publicRead('listTeam', ['team-members', 'media'], async (payload): Promise<TeamMemberItem[]> => {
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
  }),
)

/**
 * Ένα από τα "Νομικά κείμενα" (Πολιτική απορρήτου, Όροι χρήσης), όπως το
 * βλέπει ο επισκέπτης. Αν η εταιρεία δεν έχει γράψει δικό της, το έτοιμο
 * κείμενο (το συμπληρώνει το CMS, βλ. globals/Legal.ts).
 */
export const getLegalDocument = cache(
  publicRead('getLegalDocument', ['legal', 'media'], async (payload, kind: LegalKind) => {
    const legal = await payload.findGlobal({ slug: 'legal', depth: 1, ...PUBLIC })
    const section = legal[kind]
    return {
      content: (section?.content ?? null) as SerializedEditorState | null,
      updatedOn: section?.updatedOn ?? LEGAL_DEFAULT_UPDATED,
    }
  }),
)

/**
 * Οι τιμές του υπολογιστή εξοικονόμησης (global "Υπολογιστής
 * εξοικονόμησης"), ελεγμένες: ό,τι λείπει παίρνει την αρχική τιμή.
 */
export const getSavingsSettings = cache(
  publicRead('getSavingsSettings', ['savings'], async (payload): Promise<SavingsSettings> => {
    const savings = await payload.findGlobal({ slug: 'savings', depth: 0, ...PUBLIC })
    return normalizeSettings(savings as unknown as Record<string, unknown>)
  }),
)

/**
 * Όλες οι δημόσιες σελίδες του CMS, για το sitemap.xml. Η αρχική σελίδα του
 * Page Builder (homePageId) παραλείπεται: είναι ήδη το "/".
 */
export const listSitemapDocs = publicRead(
  'listSitemapDocs',
  ['pages', 'services', 'service-categories', 'projects'],
  async (payload, homePageId: number | null = null): Promise<SitemapDoc[]> => {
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
  },
)

/**
 * Για μια διεύθυνση που δεν βρέθηκε: αν υπάρχει ανακατεύθυνση στο CMS (παλιό
 * URL ή slug που άλλαξε), ο επισκέπτης πηγαίνει στη νέα σελίδα. Αλλιώς
 * εμφανίζεται η σελίδα 404.
 *
 * Το Next.js στέλνει 308 (μόνιμη) ή 307 (προσωρινή): οι σύγχρονες εκδοχές
 * του 301 και 302, που η Google αντιμετωπίζει ακριβώς το ίδιο.
 */
/** Οι ανακατευθύνσεις για κάποιες διευθύνσεις (depth 1: η σελίδα προορισμού). */
const findRedirects = publicRead(
  'findRedirects',
  ['redirects', 'pages', 'services', 'service-categories', 'projects'],
  async (payload, candidates: string[]) => {
    const { docs } = await payload.find({
      collection: 'redirects',
      where: { from: { in: candidates } },
      depth: 1,
      limit: candidates.length,
      ...PUBLIC,
    })
    return docs
  },
)

export async function redirectOrNotFound(pathname: string, search = ''): Promise<never> {
  let target: { href: string; permanent: boolean } | null = null
  try {
    const candidates = redirectCandidates(pathname, search)
    const docs = await findRedirects(candidates)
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
