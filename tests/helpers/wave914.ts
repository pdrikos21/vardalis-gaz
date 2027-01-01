/**
 * Δεδομένα δοκιμής του κύματος 9.14 (E2E):
 *  - σελίδα με 3D hero, αυτόματα στατιστικά και αξιολογήσεις (carousel),
 *  - σελίδα με hero "τεχνικό σχέδιο" και χρονολόγιο,
 *  - case study στο έργο δοκιμής (πρόβλημα, λύση, μετρήσεις, φάσεις,
 *    φωτογραφίες με φάση) και σημεία στο τεχνικό σχέδιο της υπηρεσίας.
 * Χρειάζεται πρώτα τα seedSiteChrome και seedContent.
 */
import { getPayload } from 'payload'

import config from '../../src/payload.config.js'

import { createImage, testContent } from './content'

export const test914 = {
  engine: { title: 'Hero 3D E2E', slug: 'hero-3d-e2e' },
  blueprint: { title: 'Hero σχέδιο E2E', slug: 'hero-sxedio-e2e' },
  heading: 'Ενέργεια. Θέρμανση. Τεχνογνωσία.',
  reviewUrl: 'https://g.page/r/vardalis-e2e/review',
  testimonials: [
    {
      name: 'Μαρία Κ. E2E 914',
      quote: 'Άψογη δουλειά στο λεβητοστάσιο.',
      rating: 5,
      source: 'direct' as const,
    },
    {
      name: 'Γιώργος Π. E2E 914',
      quote: 'Καθαρή προσφορά, χωρίς εκπλήξεις.',
      rating: 4,
      source: 'google' as const,
      sourceUrl: 'https://g.page/r/vardalis-e2e/1',
    },
    {
      name: 'Ελένη Μ. E2E 914',
      quote: 'Ήρθαν σε μία ώρα για τη βλάβη.',
      rating: 5,
      source: 'direct' as const,
    },
    {
      name: 'Νίκος Α. E2E 914',
      quote: 'Τακτοποιημένα υδραυλικά.',
      rating: 5,
      source: 'direct' as const,
    },
  ],
  timeline: [
    { year: '1987', title: 'Ίδρυση E2E', text: 'Η αρχή.' },
    { year: '2005', title: 'Φυσικό αέριο E2E', text: 'Οι πρώτες συνδέσεις.' },
    { year: '2027', title: '40 χρόνια E2E', text: 'Συνεχίζουμε.' },
  ],
  caseStudy: {
    overview: 'Μετατροπή σε φυσικό αέριο E2E, με νέο λέβητα συμπύκνωσης.',
    challenge: 'Παλιός λέβητας πετρελαίου E2E με συχνές βλάβες.',
    solution: 'Λέβητας συμπύκνωσης E2E και νέος κυκλοφορητής.',
    results: 'Ομοιόμορφη θέρμανση E2E.',
    durationDays: 12,
    areaSqm: 240,
    metrics: [
      { label: 'Ετήσια εξοικονόμηση E2E', value: 38, unit: '%', source: 'Λογαριασμοί E2E' },
      { label: 'Ισχύς E2E', value: 24, unit: 'kW' },
    ],
    phases: [
      { title: 'Μελέτη E2E', duration: '2 ημέρες', text: 'Αυτοψία.' },
      { title: 'Παράδοση E2E', duration: '1 ημέρα' },
    ],
  },
  diagramPoints: [
    { x: 30, y: 40, title: 'Λέβητας E2E', text: 'Ο λέβητας συμπύκνωσης.' },
    { x: 70, y: 60, title: 'Κυκλοφορητής E2E', text: 'Κινεί το νερό.' },
  ],
}

export async function reset914(): Promise<void> {
  const payload = await getPayload({ config })
  await payload.delete({
    collection: 'pages',
    where: { slug: { in: [test914.engine.slug, test914.blueprint.slug] } },
  })
  await payload.delete({ collection: 'testimonials', where: { name: { like: 'E2E 914' } } })
  await payload.delete({ collection: 'media', where: { filename: { like: 'w914-e2e' } } })
}

export async function seed914(): Promise<void> {
  await reset914()
  const payload = await getPayload({ config })

  // Έτος ίδρυσης και σύνδεσμος αξιολόγησης, πάνω στα στοιχεία του seedSiteChrome.
  const contact = await payload.findGlobal({ slug: 'contact', depth: 0 })
  await payload.updateGlobal({
    slug: 'contact',
    data: {
      company: { ...(contact.company ?? {}), foundedYear: 1987, reviewUrl: test914.reviewUrl },
    },
  })

  // Σημεία στο τεχνικό σχέδιο της υπηρεσίας δοκιμής.
  const service = (
    await payload.find({
      collection: 'services',
      where: { slug: { equals: testContent.service.slug } },
      limit: 1,
      depth: 0,
    })
  ).docs[0]!
  await payload.update({
    collection: 'services',
    id: service.id,
    data: { diagramPoints: test914.diagramPoints, _status: 'published' },
  })

  // Το case study του έργου δοκιμής, με φωτογραφίες "πριν" και "μετά".
  const project = (
    await payload.find({
      collection: 'projects',
      where: { slug: { equals: testContent.project.slug } },
      limit: 1,
      depth: 0,
    })
  ).docs[0]!
  const [before, after] = await Promise.all([
    createImage(payload, 'w914-e2e-before.jpg', '#56677d', 'Φωτογραφία πριν E2E'),
    createImage(payload, 'w914-e2e-after.jpg', '#80b62e', 'Φωτογραφία μετά E2E'),
  ])
  await payload.update({
    collection: 'projects',
    id: project.id,
    data: {
      ...test914.caseStudy,
      gallery: [
        { image: before.id, caption: 'Πριν E2E', stage: 'before' },
        ...(project.gallery ?? []).map((item) => ({ ...item, stage: 'during' as const })),
        { image: after.id, caption: 'Μετά E2E', stage: 'after' },
      ],
      _status: 'published',
    },
  })

  for (const [index, item] of test914.testimonials.entries()) {
    await payload.create({
      collection: 'testimonials',
      data: {
        ...item,
        publishedAt: '2026-03-10T12:00:00.000Z',
        featured: true,
        project: index === 0 ? project.id : null,
        consent: true,
        visible: true,
      },
    })
  }

  await payload.create({
    collection: 'pages',
    data: {
      title: test914.engine.title,
      slug: test914.engine.slug,
      _status: 'published',
      layout: [
        {
          blockType: 'hero',
          variant: 'night',
          visual: 'engine',
          heading: test914.heading,
          lead: 'Από το 1987 σχεδιάζουμε και κατασκευάζουμε εγκαταστάσεις E2E.',
          actions: [
            {
              label: 'Ζητήστε προσφορά',
              type: 'custom',
              url: '/epikoinonia?eidos=prosfora',
              appearance: 'primary',
            },
          ],
        },
        {
          blockType: 'stats',
          tone: 'white',
          items: [
            { source: 'years', label: 'χρόνια εμπειρίας' },
            { source: 'projects', label: 'ολοκληρωμένα έργα' },
            { source: 'manual', value: 600, label: 'εγκαταστάσεις' },
          ],
        },
        {
          blockType: 'testimonials',
          title: 'Τι λένε οι πελάτες E2E',
          source: 'featured',
          limit: 6,
          showReviewLink: true,
          tone: 'paper',
        },
      ],
    },
  })

  await payload.create({
    collection: 'pages',
    data: {
      title: test914.blueprint.title,
      slug: test914.blueprint.slug,
      _status: 'published',
      layout: [
        { blockType: 'hero', variant: 'split', visual: 'blueprint', heading: test914.heading },
        {
          blockType: 'timeline',
          title: 'Η πορεία μας E2E',
          tone: 'white',
          items: test914.timeline,
        },
      ],
    },
  })
}
