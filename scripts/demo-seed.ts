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
 *     υπηρεσίες, 3D διαδρομή του αερίου, υπολογιστής εξοικονόμησης, έργα,
 *     οδηγός "Τι χρειάζομαι;", συχνές ερωτήσεις, πρόσκληση, φόρμα) και
 *     ορίζεται ως "Αρχική σελίδα" στις Ρυθμίσεις site.
 *  3. Το κύριο μενού παίρνει όλες τις δημόσιες σελίδες του site (κρατώντας
 *     ό,τι έφτιαξε η εισαγωγή, π.χ. το υπομενού των υπηρεσιών).
 *
 * Οι προμηθευτές μένουν κρυφοί: τα λογότυπα θέλουν πρώτα άδεια.
 * Ξανατρέχει με ασφάλεια: η αρχική ενημερώνεται, δεν φτιάχνεται διπλή.
 *
 * Τρέχει με το "payload run", άρα με το DATABASE_URL του παραθύρου (το
 * PowerShell script του demo το ορίζει στη βάση του demo) ή του .env.
 */
import config from '@payload-config'
import { getPayload } from 'payload'

import type { Navigation, Page } from '../src/payload-types'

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
    blockType: 'hero',
    variant: heroImage ? 'split' : 'night',
    heading: 'Φυσικό αέριο, θέρμανση και υδραυλικά, με μελέτη και ευθύνη',
    lead: 'Μελέτη, εγκατάσταση, μετατροπή και συντήρηση, για σπίτια και επιχειρήσεις. Από την πρώτη αυτοψία ως τη σύνδεση με το δίκτυο.',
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
        label: 'Οι υπηρεσίες μας',
        type: 'custom',
        url: '/ypiresies',
        appearance: 'secondary',
        newTab: false,
      },
    ],
  },
  ...(services > 0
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

const wanted: HeaderItem[] = [
  link('Υπηρεσίες', '/ypiresies'),
  ...(projects > 0 ? [link('Έργα', '/erga')] : []),
  link('Εξοικονόμηση', '/exoikonomisi'),
  link('Τι χρειάζομαι;', '/ti-xreiazomai'),
  // "Η εταιρεία" (Προφίλ, Συνεργάτες) μένει, αν το έφτιαξε η εισαγωγή.
  ...(find('Η εταιρεία') ? [find('Η εταιρεία')!] : []),
  link('Επικοινωνία', '/epikoinonia'),
]
// Ό,τι άλλο είχε το μενού μένει πριν την "Επικοινωνία" (έως 7 συνολικά).
const extra = current.filter((item) => !wanted.includes(item))
const header = [...wanted.slice(0, -1), ...extra, wanted[wanted.length - 1]!].slice(0, 7)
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
