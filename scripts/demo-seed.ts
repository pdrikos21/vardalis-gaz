/**
 * Το περιεχόμενο του στατικού demo (κύμα 9.10). Χρήση:  pnpm demo:seed
 *
 * Τρέχει ΜΟΝΟ σε βάση με όνομα που τελειώνει σε "_demo" (π.χ.
 * vardalis_gaz_demo): σε κάθε άλλη βάση σταματά χωρίς να αλλάξει τίποτα.
 * Έτσι δεν αγγίζει ποτέ τη βάση ανάπτυξης ή του πραγματικού site.
 *
 * Το demo δείχνει το site όπως θα είναι όταν ολοκληρωθεί. Γι' αυτό, στη βάση
 * του demo:
 *  1. Δημοσιεύονται όλα τα πρόχειρα (υπηρεσίες, έργα, σελίδες), π.χ. όσα
 *     έφερε το "pnpm legacy:import" από το παλιό site.
 *  2. Φτιάχνεται η αρχική σελίδα από τα blocks του Page Builder (hero,
 *     κάρτες κατηγοριών "Τι χρειάζεστε;", 3D διαδρομή του αερίου, υπολογιστής εξοικονόμησης, έργα,
 *     οδηγός "Τι χρειάζομαι;", συχνές ερωτήσεις, πρόσκληση, φόρμα) και
 *     ορίζεται ως "Αρχική σελίδα" στις Ρυθμίσεις site.
 *  3. Το κύριο μενού παίρνει 4 επιλογές (Υπηρεσίες, Έργα, Η εταιρεία,
 *     Επικοινωνία), κρατώντας ό,τι έφτιαξε η εισαγωγή (π.χ. το υπομενού
 *     των υπηρεσιών). Ο οδηγός και η εξοικονόμηση μπαίνουν στο υπομενού
 *     των Υπηρεσιών και στην αρχική (κύμα 9.11).
 *  4. Κάθε υπηρεσία χωρίς τεχνικό σχέδιο ή βήματα παίρνει ένα ενδεικτικό
 *     σχέδιο (scripts/demo-diagrams.ts) και τα βασικά βήματα "Πώς
 *     δουλεύουμε" (κύμα 9.12), και σημεία πληροφοριών στο σχέδιο (9.14).
 *  5. Κύμα 9.14: έτος ίδρυσης 1987 (αληθινό), το νέο λογότυπο, 3D hero με
 *     στατιστικά, ενδεικτικές αξιολογήσεις, ενδεικτικά case studies στα 3
 *     πρώτα έργα και ενδεικτικό χρονολόγιο στη σελίδα της εταιρείας. Ό,τι
 *     είναι ενδεικτικό το γράφει καθαρά η σελίδα (ετικέτα "demo").
 *
 * Οι προμηθευτές μένουν κρυφοί: τα λογότυπα θέλουν πρώτα άδεια.
 * Ξανατρέχει με ασφάλεια: η αρχική ενημερώνεται, δεν φτιάχνεται διπλή.
 *
 * Τρέχει με το "payload run", άρα με το DATABASE_URL του παραθύρου (το
 * PowerShell script του demo το ορίζει στη βάση του demo) ή του .env.
 */
import config from '@payload-config'
import { getPayload } from 'payload'
import sharp from 'sharp'

import type { Navigation, Page } from '../src/payload-types'

import {
  DIAGRAM_ALT,
  DIAGRAM_POINTS,
  diagramFor,
  diagramSvg,
  type DiagramKind,
} from './demo-diagrams'

// ---------------------------------------------------------------------------
// 0. Ασφάλεια: μόνο σε βάση "_demo".
// ---------------------------------------------------------------------------
const databaseName = (() => {
  try {
    return new URL(process.env.DATABASE_URL ?? '').pathname.replace(/^\//, '')
  } catch {
    return ''
  }
})()
if (!databaseName.endsWith('_demo')) {
  console.error(
    `Το demo:seed τρέχει μόνο σε βάση "..._demo" (τώρα: "${databaseName || 'καμία'}"). Δεν άλλαξε τίποτα.`,
  )
  process.exit(1)
}

const payload = await getPayload({ config })
const report: string[] = []

// ---------------------------------------------------------------------------
// 1. Δημοσίευση όλων των πρόχειρων.
// ---------------------------------------------------------------------------
for (const collection of ['services', 'projects', 'pages'] as const) {
  const drafts = await payload.find({
    collection,
    where: { _status: { equals: 'draft' } },
    limit: 500,
    depth: 0,
    pagination: false,
  })
  let published = 0
  for (const doc of drafts.docs) {
    try {
      await payload.update({ collection, id: doc.id, data: { _status: 'published' } })
      published++
    } catch (error) {
      // Ένα πρόχειρο με κενό υποχρεωτικό πεδίο μένει πρόχειρο: το λέμε και συνεχίζουμε.
      const title = (doc as { title?: string }).title ?? doc.id
      report.push(`  [ΠΡΟΣΟΧΗ] ${collection}: "${title}" έμεινε πρόχειρο (${String(error)})`)
    }
  }
  report.push(`Δημοσιεύτηκαν ${published}/${drafts.docs.length} πρόχειρα: ${collection}`)
}

// Τι υπάρχει πλέον δημοσιευμένο (για να μπουν στην αρχική μόνο ενότητες με περιεχόμενο).
const count = async (collection: 'services' | 'projects') =>
  (
    await payload.count({
      collection,
      where: { _status: { equals: 'published' } },
    })
  ).totalDocs
const services = await count('services')
const projects = await count('projects')
report.push(`Δημοσιευμένα: ${services} υπηρεσίες, ${projects} έργα`)

// ---------------------------------------------------------------------------
// 1β. Τεχνικό σχέδιο και "Πώς δουλεύουμε" στις υπηρεσίες (κύμα 9.12).
// ---------------------------------------------------------------------------
// Κάθε είδος σχεδίου ανεβαίνει ΜΙΑ φορά (και ξαναχρησιμοποιείται σε κάθε
// νέα εκτέλεση: βρίσκεται από το όνομα του αρχείου).
const diagramIds = new Map<DiagramKind, number>()
async function diagramId(kind: DiagramKind): Promise<number> {
  const cached = diagramIds.get(kind)
  if (cached) return cached
  const name = `demo-diagram-${kind}.png`
  const found = await payload.find({
    collection: 'media',
    where: { filename: { equals: name } },
    limit: 1,
    depth: 0,
  })
  let id = found.docs[0]?.id
  if (!id) {
    const data = await sharp(Buffer.from(diagramSvg(kind)))
      .png()
      .toBuffer()
    const created = await payload.create({
      collection: 'media',
      data: { alt: DIAGRAM_ALT[kind] },
      file: { data, mimetype: 'image/png', name, size: data.length },
    } as Parameters<typeof payload.create>[0])
    id = created.id as number
  }
  diagramIds.set(kind, id)
  return id
}

const servicesWithParts = await payload.find({
  collection: 'services',
  where: { _status: { equals: 'published' } },
  limit: 500,
  depth: 1,
  pagination: false,
})
let enriched = 0
for (const service of servicesWithParts.docs) {
  const categoryTitle =
    typeof service.category === 'object' && service.category ? service.category.title : ''
  const kind = diagramFor(`${service.title} ${categoryTitle}`)
  const data: Record<string, unknown> = {}
  if (!service.technicalDiagram) {
    data.technicalDiagram = await diagramId(kind)
    data.diagramCaption = 'Ενδεικτικό σχέδιο'
  }
  // Κύμα 9.14: τα σημεία πληροφοριών του σχεδίου (μόνο στο δικό μας σχέδιο).
  const ownDiagram =
    Boolean(data.technicalDiagram) ||
    (typeof service.technicalDiagram === 'object' &&
      Boolean(service.technicalDiagram?.filename?.startsWith('demo-diagram-')))
  if (!service.diagramPoints?.length && ownDiagram) data.diagramPoints = DIAGRAM_POINTS[kind]
  if (!service.steps?.length) {
    data.steps = [
      {
        title: 'Αυτοψία και μελέτη',
        text: 'Βλέπουμε τον χώρο, ακούμε τι χρειάζεστε και σας δίνουμε γραπτή πρόταση με το κόστος.',
      },
      {
        title: kind === 'pool' ? 'Κατασκευή και εξοπλισμός' : 'Εγκατάσταση',
        text: 'Η εργασία γίνεται σύμφωνα με τη μελέτη, με τα υλικά που συμφωνήσαμε.',
      },
      {
        title: 'Έλεγχος και παράδοση',
        text: 'Ελέγχουμε τη λειτουργία, σας εξηγούμε πώς να τη χρησιμοποιείτε και παραδίδουμε τον χώρο καθαρό.',
      },
    ]
  }
  if (Object.keys(data).length === 0) continue
  await payload.update({
    collection: 'services',
    id: service.id,
    data: { ...data, _status: 'published' },
  })
  enriched++
}
report.push(`Τεχνικό σχέδιο ή βήματα: ${enriched} υπηρεσίες`)

// ---------------------------------------------------------------------------
// 1γ. Κύμα 9.14: στοιχεία εταιρείας, λογότυπο, αξιολογήσεις, case studies.
// ---------------------------------------------------------------------------
// Το έτος ίδρυσης (αληθινό: 1987): από εδώ βγαίνουν τα "χρόνια εμπειρίας".
const contactGlobal = await payload.findGlobal({ slug: 'contact', depth: 0 })
await payload.updateGlobal({
  slug: 'contact',
  data: { company: { ...(contactGlobal.company ?? {}), foundedYear: 1987 } },
})
// Το νέο λογότυπο (BrandLogo): χωρίς λογότυπο από το CMS, το site δείχνει το δικό του.
await payload.updateGlobal({ slug: 'site-settings', data: { logo: null, logoOnDark: null } })
report.push('Εταιρεία: έτος ίδρυσης 1987, νέο λογότυπο')

// Τα έργα για τα case studies: τα 3 πρώτα (προβεβλημένα, πιο πρόσφατα).
const caseProjects = (
  await payload.find({
    collection: 'projects',
    where: { _status: { equals: 'published' } },
    sort: ['-featured', '-completedAt'],
    limit: 3,
    depth: 1,
  })
).docs

/** Ενδεικτικό case study (ΜΟΝΟ για το demo, η σελίδα το λέει καθαρά). */
function demoCaseStudy(index: number) {
  const studies = [
    {
      overview:
        'Μετατροπή κεντρικής θέρμανσης από πετρέλαιο σε φυσικό αέριο, με νέο λέβητα συμπύκνωσης.',
      challenge:
        'Ο παλιός λέβητας πετρελαίου ήταν 25 ετών, με υψηλή κατανάλωση και συχνές βλάβες. Ο πελάτης ήθελε λιγότερα έξοδα χωρίς να αλλάξει τα σώματα.',
      solution:
        'Μελέτη και σύνδεση με το δίκτυο, επιτοίχιος λέβητας συμπύκνωσης με αντιστάθμιση εξωτερικής θερμοκρασίας και νέος κυκλοφορητής ηλεκτρονικών στροφών. Τα υπάρχοντα σώματα κράτησαν, με θερμοστατικές κεφαλές.',
      results:
        'Ομοιόμορφη θέρμανση σε όλους τους χώρους, χωρίς δεξαμενή και παραγγελίες πετρελαίου, και σημαντικά μικρότερο ετήσιο κόστος.',
      durationDays: 12,
      areaSqm: 240,
      metrics: [
        { label: 'Ετήσια εξοικονόμηση', value: 38, unit: '%', source: 'Ενδεικτικό παράδειγμα' },
        { label: 'Εγκατεστημένη ισχύς', value: 24, unit: 'kW', source: 'Ενδεικτικό παράδειγμα' },
        { label: 'Διάρκεια εργασιών', value: 12, unit: 'ημέρες', source: 'Ενδεικτικό παράδειγμα' },
      ],
      phases: [
        {
          title: 'Αυτοψία και μελέτη',
          duration: '2 ημέρες',
          text: 'Έλεγχος του κτιρίου και μελέτη από αδειούχο μηχανικό.',
        },
        {
          title: 'Σύνδεση με το δίκτυο',
          duration: '4 ημέρες',
          text: 'Αίτηση στον διαχειριστή, εσωτερική σωλήνωση, έλεγχος στεγανότητας.',
        },
        {
          title: 'Νέος λέβητας',
          duration: '3 ημέρες',
          text: 'Αποξήλωση του παλιού, εγκατάσταση και καπναγωγός.',
        },
        {
          title: 'Ρύθμιση και παράδοση',
          duration: '3 ημέρες',
          text: 'Μέτρηση καυσαερίων, ρύθμιση, εκπαίδευση του πελάτη.',
        },
      ],
    },
    {
      overview: 'Νέα αυτόνομη θέρμανση σε διαμέρισμα, με ενδοδαπέδιο στα υπνοδωμάτια.',
      challenge:
        'Το διαμέρισμα ανακαινιζόταν πλήρως και ο πελάτης ήθελε αυτονομία, χαμηλή κατανάλωση και άνεση χωρίς ορατά σώματα στα υπνοδωμάτια.',
      solution:
        'Λέβητας συμπύκνωσης, συλλέκτης με βάνες ανά χώρο, ενδοδαπέδιο στα υπνοδωμάτια και σώματα χαμηλής θερμοκρασίας στο σαλόνι.',
      results:
        'Σταθερή θερμοκρασία ανά δωμάτιο και έλεγχος από το κινητό, με μικρή κατανάλωση αερίου.',
      durationDays: 9,
      areaSqm: 110,
      metrics: [
        {
          label: 'Χώροι με δική τους θερμοκρασία',
          value: 5,
          unit: '',
          source: 'Ενδεικτικό παράδειγμα',
        },
        {
          label: 'Θερμοκρασία λειτουργίας',
          value: 45,
          unit: '°C',
          source: 'Ενδεικτικό παράδειγμα',
        },
      ],
      phases: [
        {
          title: 'Μελέτη θερμικών απωλειών',
          duration: '1 ημέρα',
          text: 'Υπολογισμός ανά χώρο για τη σωστή ισχύ.',
        },
        {
          title: 'Δίκτυα και ενδοδαπέδιο',
          duration: '5 ημέρες',
          text: 'Σωληνώσεις, συλλέκτης, κυκλώματα δαπέδου.',
        },
        {
          title: 'Λέβητας και ρυθμίσεις',
          duration: '3 ημέρες',
          text: 'Εγκατάσταση, θερμοστάτες, δοκιμή λειτουργίας.',
        },
      ],
    },
    {
      overview:
        'Αντικατάσταση παλιού λέβητα σε μονοκατοικία, με νέο δοχείο διαστολής και μανόμετρα.',
      challenge:
        'Ο λέβητας έχανε πίεση και το δοχείο διαστολής είχε αστοχήσει, με αποτέλεσμα βλάβες μέσα στον χειμώνα.',
      solution:
        'Νέος λέβητας, νέο δοχείο διαστολής, βάνες απομόνωσης και μανόμετρα, ξέπλυμα του δικτύου και φίλτρο λάσπης.',
      results: 'Σταθερή πίεση και ήσυχη λειτουργία, χωρίς βλάβες από τότε.',
      durationDays: 3,
      areaSqm: 160,
      metrics: [
        { label: 'Πίεση λειτουργίας', value: 1.5, unit: 'bar', source: 'Ενδεικτικό παράδειγμα' },
        { label: 'Διάρκεια εργασιών', value: 3, unit: 'ημέρες', source: 'Ενδεικτικό παράδειγμα' },
      ],
      phases: [
        { title: 'Διάγνωση', duration: '1 ημέρα', text: 'Έλεγχος πίεσης, δοχείου και δικτύου.' },
        {
          title: 'Αντικατάσταση',
          duration: '2 ημέρες',
          text: 'Λέβητας, δοχείο, βάνες, ξέπλυμα και παράδοση.',
        },
      ],
    },
  ]
  return studies[index % studies.length]!
}

let studies = 0
for (const [index, project] of caseProjects.entries()) {
  if (project.overview?.trim()) continue
  const gallery = (project.gallery ?? []).map((item, position, list) => ({
    ...item,
    image: typeof item.image === 'object' && item.image ? item.image.id : item.image,
    stage:
      item.stage ??
      (list.length >= 3
        ? position === 0
          ? ('before' as const)
          : position === list.length - 1
            ? ('after' as const)
            : ('during' as const)
        : null),
  }))
  await payload.update({
    collection: 'projects',
    id: project.id,
    data: { ...demoCaseStudy(index), gallery, _status: 'published' },
  })
  studies++
}
report.push(`Case studies (ενδεικτικά): ${studies} έργα`)

// Ενδεικτικές αξιολογήσεις (μόνο αν δεν υπάρχει καμία): η ενότητα τις
// δείχνει με την ετικέτα "Ενδεικτικές αξιολογήσεις (demo)".
const existingTestimonials = await payload.count({ collection: 'testimonials' })
if (existingTestimonials.totalDocs === 0) {
  const someServices = servicesWithParts.docs.slice(0, 4)
  const demoTestimonials = [
    {
      name: 'Μαρία Κ.',
      area: 'Νίκαια',
      quote:
        'Ήρθαν στην ώρα τους, εξήγησαν τα πάντα και άφησαν το λεβητοστάσιο πεντακάθαρο. Ο λογαριασμός της θέρμανσης μειώθηκε αισθητά.',
      rating: 5,
      source: 'direct' as const,
    },
    {
      name: 'Γιώργος Π.',
      area: 'Κορυδαλλός',
      quote:
        'Καθαρή προσφορά χωρίς εκπλήξεις. Η μετατροπή σε φυσικό αέριο έγινε όπως μας είπαν, στις ημέρες που μας είπαν.',
      rating: 5,
      source: 'google' as const,
    },
    {
      name: 'Ελένη Μ.',
      area: 'Αιγάλεω',
      quote: 'Βλάβη Κυριακή βράδυ και σε μία ώρα ήταν εδώ. Σοβαροί επαγγελματίες.',
      rating: 5,
      source: 'direct' as const,
    },
    {
      name: 'Νίκος Α.',
      area: 'Πειραιάς',
      quote:
        'Πολύ καλή συνεργασία στην ανακαίνιση του μπάνιου. Τα υδραυλικά έγιναν σωστά και τακτοποιημένα.',
      rating: 4,
      source: 'google' as const,
    },
  ]
  for (const [index, item] of demoTestimonials.entries()) {
    await payload.create({
      collection: 'testimonials',
      data: {
        ...item,
        publishedAt: new Date(Date.UTC(2026, 2 + index * 2, 10)).toISOString(),
        service: someServices[index % Math.max(1, someServices.length)]?.id ?? null,
        project: caseProjects[index]?.id ?? null,
        featured: index < 3,
        consent: true,
        visible: true,
      },
    })
  }
  report.push(`Αξιολογήσεις (ενδεικτικές): ${demoTestimonials.length}`)
}

// Χρονολόγιο στη σελίδα της εταιρείας (αν υπάρχει): μόνο η ίδρυση (1987)
// είναι αληθινή, η ενότητα το λέει καθαρά.
const companyPages = await payload.find({
  collection: 'pages',
  where: { _status: { equals: 'published' } },
  limit: 100,
  depth: 0,
  pagination: false,
})
const companyPage = companyPages.docs.find((page) =>
  /προφιλ|εταιρ|profil|etaireia/.test(
    `${page.title} ${page.slug}`.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(),
  ),
)
if (companyPage && !(companyPage.layout ?? []).some((block) => block.blockType === 'timeline')) {
  const years = new Date().getFullYear() - 1987
  await payload.update({
    collection: 'pages',
    id: companyPage.id,
    data: {
      layout: [
        ...(companyPage.layout ?? []),
        {
          blockType: 'timeline',
          title: 'Η πορεία μας',
          intro:
            'Ενδεικτικό χρονολόγιο (demo): μόνο το έτος ίδρυσης είναι πραγματικό, οι υπόλοιποι σταθμοί είναι παράδειγμα.',
          tone: 'white',
          items: [
            { year: '1987', title: 'Η αρχή', text: 'Ιδρύεται η εταιρεία.' },
            {
              year: '1995',
              title: 'Κεντρικές θερμάνσεις',
              text: 'Εγκαταστάσεις θέρμανσης σε πολυκατοικίες.',
            },
            {
              year: '2005',
              title: 'Φυσικό αέριο',
              text: 'Οι πρώτες συνδέσεις κατοικιών με το δίκτυο.',
            },
            {
              year: '2015',
              title: 'Συμπύκνωση',
              text: 'Λέβητες συμπύκνωσης και αντλίες θερμότητας.',
            },
            {
              year: String(1987 + years),
              title: `${years} χρόνια`,
              text: 'Με την ίδια φροντίδα σε κάθε έργο.',
            },
          ],
        },
      ],
      _status: 'published',
    },
  })
  report.push(`Χρονολόγιο (ενδεικτικό): στη σελίδα "${companyPage.title}"`)
}

// Οι κύριες κατηγορίες (χωρίς γονική), για τις κάρτες "Τι χρειάζεστε;".
const topCategories = (
  await payload.find({
    collection: 'service-categories',
    where: { parent: { exists: false } },
    sort: '_order',
    limit: 4,
    depth: 0,
  })
).docs
/** Το εικονίδιο κάθε κάρτας, από τον τίτλο της κατηγορίας. */
function categoryIcon(title: string): 'flame' | 'radiator' | 'snowflake' | 'faucet' | 'wrench' {
  const kind = diagramFor(title)
  if (kind === 'gas') return 'flame'
  if (kind === 'heating') return 'radiator'
  if (kind === 'cooling') return 'snowflake'
  if (/υδραυλ|πισιν|κατασκευ/.test(title.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase())) {
    return 'faucet'
  }
  return 'wrench'
}

// Η φωτογραφία του hero: της πρώτης υπηρεσίας που έχει (αν υπάρχει καμία).
const withImage = await payload.find({
  collection: 'services',
  where: { and: [{ _status: { equals: 'published' } }, { image: { exists: true } }] },
  limit: 1,
  depth: 0,
})
const heroImage = (withImage.docs[0]?.image as number | null | undefined) ?? null

// ---------------------------------------------------------------------------
// 2. Η αρχική σελίδα.
// ---------------------------------------------------------------------------
type Layout = Page['layout']

const layout: Layout = [
  {
    // Κύμα 9.14: η 3D εγκατάσταση σε όλο το πλάτος, με τον νέο σύντομο τίτλο.
    blockType: 'hero',
    variant: 'night',
    visual: 'engine',
    heading: 'Ενέργεια. Θέρμανση. Τεχνογνωσία.',
    lead: 'Από το 1987 σχεδιάζουμε και κατασκευάζουμε σύγχρονες ενεργειακές και μηχανολογικές εγκαταστάσεις για κατοικίες και επιχειρήσεις.',
    image: heroImage,
    showEmergency: false,
    actions: [
      {
        label: 'Ζητήστε προσφορά',
        type: 'custom',
        url: '/epikoinonia?eidos=prosfora',
        appearance: 'primary',
        newTab: false,
      },
      {
        label: 'Δείτε τις υπηρεσίες',
        type: 'custom',
        url: '/ypiresies',
        appearance: 'secondary',
        newTab: false,
      },
    ],
  },
  // Κύμα 9.14: τέσσερα μεγάλα στατιστικά, όλα αυτόματα.
  {
    blockType: 'stats',
    tone: 'white',
    items: [
      { source: 'years', label: 'χρόνια εμπειρίας' },
      { source: 'projects', label: 'ολοκληρωμένα έργα' },
      { source: 'suppliers', label: 'συνεργαζόμενες εταιρείες' },
      { source: 'services', label: 'υπηρεσίες' },
    ],
  },
  // "Τι χρειάζεστε;": μία μεγάλη κάρτα για κάθε κύρια κατηγορία (κύμα 9.12).
  // Χωρίς κατηγορίες (π.χ. χωρίς εισαγωγή), το απλό πλέγμα υπηρεσιών.
  ...(topCategories.length >= 2
    ? ([
        {
          blockType: 'categoryCards',
          title: 'Τι χρειάζεστε;',
          intro: "Διαλέξτε τι σας απασχολεί και δείτε τις υπηρεσίες μας γι' αυτό.",
          items: topCategories.map((category) => ({
            category: category.id,
            icon: categoryIcon(category.title),
          })),
          tone: 'paper',
        },
      ] satisfies Layout)
    : services > 0
      ? ([
          {
            blockType: 'serviceGrid',
            title: 'Τι αναλαμβάνουμε',
            intro: 'Κάθε εργασία ξεκινά από αυτοψία και τελειώνει με έλεγχο και παράδοση.',
            source: 'all',
            limit: 6,
            showAllLink: true,
            tone: 'paper',
          },
        ] satisfies Layout)
      : []),
  {
    blockType: 'gasJourney',
    title: 'Από τον δρόμο ως το καλοριφέρ',
    intro: 'Κατεβείτε τη σελίδα και δείτε πώς φτάνει το φυσικό αέριο στο σπίτι σας, βήμα βήμα.',
  },
  {
    blockType: 'savings',
    title: 'Πόσα θα γλιτώνατε με φυσικό αέριο;',
    intro:
      'Βάλτε πόσο πετρέλαιο καίτε, πόσα πληρώνετε ή τα τετραγωνικά του σπιτιού σας. Ο υπολογισμός αλλάζει μπροστά σας.',
    tone: 'white',
  },
  ...(projects > 0
    ? ([
        {
          blockType: 'projectGrid',
          title: 'Πρόσφατα έργα',
          intro: 'Μερικές από τις εγκαταστάσεις που έχουμε παραδώσει.',
          source: 'latest',
          limit: 3,
          showAllLink: true,
          tone: 'paper',
        },
      ] satisfies Layout)
    : []),
  // Κύμα 9.14: αξιολογήσεις (οι προβεβλημένες).
  {
    blockType: 'testimonials',
    title: 'Τι λένε οι πελάτες μας',
    source: 'featured',
    limit: 6,
    showReviewLink: true,
    tone: 'paper',
  },
  {
    blockType: 'wizard',
    title: 'Δεν ξέρετε τι χρειάζεστε;',
    intro: 'Απαντήστε σε δύο ή τρεις απλές ερωτήσεις και θα σας πούμε ποια υπηρεσία σας ταιριάζει.',
    tone: 'white',
  },
  {
    blockType: 'faq',
    title: 'Συχνές ερωτήσεις',
    tone: 'paper',
    items: [
      {
        question: 'Τι χρειάζεται για να βάλω φυσικό αέριο στο σπίτι μου;',
        answer:
          'Πρώτα ελέγχουμε αν το κτίριο μπορεί να συνδεθεί με το δίκτυο. Μετά ακολουθούν η μελέτη από αδειούχο μηχανικό, η εγκατάσταση και ο έλεγχος στεγανότητας.\n\nΤη σύνδεση και τον μετρητή τα κάνει ο διαχειριστής του δικτύου, αφού εγκριθεί η μελέτη.',
      },
      {
        question: 'Μπορώ να κρατήσω τα καλοριφέρ που έχω;',
        answer:
          'Συνήθως ναι: αλλάζει ο λέβητας και ο καυστήρας, ενώ τα σώματα και οι σωληνώσεις της θέρμανσης μένουν, αν είναι σε καλή κατάσταση. Το βλέπουμε στην αυτοψία.',
      },
      {
        question: 'Κάθε πότε χρειάζεται συντήρηση ο λέβητας;',
        answer:
          'Μία φορά τον χρόνο, ιδανικά πριν τον χειμώνα. Η συντήρηση περιλαμβάνει καθαρισμό, ρύθμιση και μέτρηση καυσαερίων.',
      },
    ],
  },
  {
    blockType: 'cta',
    heading: 'Χρειάζεστε προσφορά;',
    text: 'Πείτε μας τι χρειάζεστε και θα σας απαντήσουμε με μια καθαρή, γραπτή προσφορά.',
    showPhone: true,
    tone: 'night',
    actions: [
      {
        label: 'Ζητήστε προσφορά',
        type: 'custom',
        url: '/epikoinonia?eidos=prosfora',
        appearance: 'primary',
        newTab: false,
      },
    ],
  },
  {
    blockType: 'contactForm',
    title: 'Στείλτε μας μήνυμα',
    intro: 'Θα σας απαντήσουμε την ίδια ή την επόμενη εργάσιμη.',
    kind: 'quote',
    tone: 'paper',
  },
]

const HOME_SLUG = 'arxiki'
const existing = await payload.find({
  collection: 'pages',
  where: { slug: { equals: HOME_SLUG } },
  limit: 1,
  depth: 0,
})
const home = existing.docs[0]
  ? await payload.update({
      collection: 'pages',
      id: existing.docs[0].id,
      data: { title: 'Αρχική', layout, _status: 'published' },
    })
  : await payload.create({
      collection: 'pages',
      data: { title: 'Αρχική', slug: HOME_SLUG, layout, _status: 'published' },
    })
await payload.updateGlobal({ slug: 'site-settings', data: { homePage: home.id } })
report.push(
  `Αρχική σελίδα: ${layout.length} ενότητες (${layout.map((b) => b.blockType).join(', ')})`,
)

// ---------------------------------------------------------------------------
// 3. Το κύριο μενού: όλες οι δημόσιες σελίδες, κρατώντας ό,τι υπάρχει.
// ---------------------------------------------------------------------------
type HeaderItem = NonNullable<Navigation['header']>[number]
const navigation = await payload.findGlobal({ slug: 'navigation', depth: 0 })
const current: HeaderItem[] = [...(navigation.header ?? [])]
const plain = (text: string | null | undefined) =>
  (text ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
const find = (label: string) => current.find((item) => plain(item.label) === plain(label))
const link = (label: string, url: string): HeaderItem =>
  find(label) ?? { label, type: 'custom', url, newTab: false }

// Υπηρεσίες: ο οδηγός και η εξοικονόμηση στο υπομενού (κύμα 9.11).
type ChildItem = NonNullable<HeaderItem['children']>[number]
const servicesItem = link('Υπηρεσίες', '/ypiresies')
const children: ChildItem[] = [...(servicesItem.children ?? [])]
for (const [label, url] of [
  ['Τι χρειάζομαι;', '/ti-xreiazomai'],
  ['Εξοικονόμηση', '/exoikonomisi'],
] as const) {
  if (!children.some((child) => plain(child.label) === plain(label))) {
    children.push({ label, type: 'custom', url, newTab: false })
  }
}
// Χωρίς δικό του προορισμό, το "Υπηρεσίες" δείχνει τη σελίδα όλων των υπηρεσιών.
const servicesMenuItem = {
  ...servicesItem,
  ...(servicesItem.url || servicesItem.reference
    ? {}
    : { type: 'custom' as const, url: '/ypiresies' }),
  children: children.slice(0, 12),
}
// Τέσσερις επιλογές, ώστε το μενού να χωρά δίπλα στο τηλέφωνο και στο κουμπί.
const header: HeaderItem[] = [
  servicesMenuItem,
  ...(projects > 0 ? [link('Έργα', '/erga')] : []),
  // "Η εταιρεία" (Προφίλ, Συνεργάτες) μένει, αν το έφτιαξε η εισαγωγή.
  ...(find('Η εταιρεία') ? [find('Η εταιρεία')!] : []),
  link('Επικοινωνία', '/epikoinonia'),
]
await payload.updateGlobal({
  slug: 'navigation',
  data: {
    header,
    // Το admin δεν σώζει το μενού χωρίς κουμπί δράσης.
    cta:
      navigation.cta?.label && (navigation.cta.url || navigation.cta.reference)
        ? navigation.cta
        : {
            enabled: true,
            label: 'Ζητήστε προσφορά',
            type: 'custom',
            url: '/epikoinonia?eidos=prosfora',
            newTab: false,
          },
  },
})
report.push(`Μενού: ${header.map((item) => item.label).join(', ')}`)

console.log('')
console.log('===== ΠΕΡΙΕΧΟΜΕΝΟ DEMO =====')
for (const line of report) console.log(line)
process.exit(0)
