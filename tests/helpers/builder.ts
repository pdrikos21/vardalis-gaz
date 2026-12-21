/**
 * Σελίδες δοκιμής για τον Page Builder (E2E):
 *  - μια αρχική με όλα τα blocks (Hero, Κείμενο, Πλέγμα υπηρεσιών, Αριθμοί,
 *    CTA), ορισμένη ως "Αρχική σελίδα" στις Ρυθμίσεις site,
 *  - μια εσωτερική σελίδα που ΔΕΝ ξεκινά με Hero (ο τίτλος της γίνεται h1).
 * Οι υπηρεσίες έρχονται από το περιεχόμενο δοκιμής (helpers/content.ts).
 *
 * Το resetBuilder τα σβήνει και αφήνει το site χωρίς αρχική ("υπό κατασκευή").
 */
import { getPayload } from 'payload'

import config from '../../src/payload.config.js'

import { resetContent, seedContent } from './content'

export const testBuilder = {
  home: {
    title: 'Αρχική E2E',
    slug: 'arxiki-e2e',
    heading: 'Φυσικό αέριο και θέρμανση, με την ακρίβεια του μηχανικού',
    lead: 'Μελέτη, εγκατάσταση και συντήρηση από αδειούχους τεχνικούς.',
    measure: 'Από το 1998',
  },
  stats: [
    { value: 25, suffix: '+', label: 'χρόνια εμπειρίας' },
    { value: 1500, suffix: null, label: 'εγκαταστάσεις' },
    { value: 12500, suffix: null, label: 'μέτρα σωλήνωσης' },
  ],
  cta: 'Χρειάζεστε προσφορά;',
  about: {
    title: 'Η εταιρεία E2E',
    slug: 'etaireia-e2e',
    text: 'Οικογενειακή επιχείρηση με έδρα τη Νίκαια.',
  },
}

/** Κείμενο του editor (Lexical) με μία παράγραφο. */
function paragraph(text: string) {
  const block = { direction: 'ltr' as const, format: '' as const, indent: 0, version: 1 }
  return {
    root: {
      type: 'root',
      ...block,
      children: [
        {
          type: 'paragraph',
          textFormat: 0,
          ...block,
          children: [
            { type: 'text', text, format: 0, detail: 0, mode: 'normal', style: '', version: 1 },
          ],
        },
      ],
    },
  }
}

export async function resetBuilder(): Promise<void> {
  const payload = await getPayload({ config })
  await payload.updateGlobal({ slug: 'site-settings', data: { homePage: null } })
  await payload.delete({ collection: 'pages', where: { slug: { like: '-e2e' } } })
  await resetContent()
}

export async function seedBuilder(): Promise<void> {
  await resetBuilder()
  await seedContent()
  const payload = await getPayload({ config })
  const { home, about } = testBuilder

  const homePage = await payload.create({
    collection: 'pages',
    data: {
      title: home.title,
      slug: home.slug,
      _status: 'published',
      layout: [
        {
          blockType: 'hero',
          variant: 'night',
          heading: home.heading,
          lead: home.lead,
          measure: home.measure,
          showEmergency: true,
          actions: [
            {
              label: 'Ζητήστε προσφορά',
              type: 'custom',
              url: '/epikoinonia',
              appearance: 'primary',
            },
            { label: 'Τα έργα μας', type: 'custom', url: '/erga', appearance: 'secondary' },
          ],
        },
        {
          blockType: 'content',
          title: 'Ποιοι είμαστε',
          tone: 'paper',
          content: paragraph(
            'Τριάντα χρόνια στις εγκαταστάσεις αερίου στον Πειραιά και τη Δυτική Αθήνα.',
          ),
        },
        {
          blockType: 'serviceGrid',
          title: 'Υπηρεσίες',
          source: 'all',
          limit: 6,
          showAllLink: true,
          tone: 'white',
        },
        {
          blockType: 'stats',
          title: 'Σε αριθμούς',
          tone: 'paper',
          items: testBuilder.stats,
        },
        { blockType: 'cta', heading: testBuilder.cta, showPhone: true, tone: 'night' },
      ],
    },
  })
  await payload.updateGlobal({ slug: 'site-settings', data: { homePage: homePage.id } })

  await payload.create({
    collection: 'pages',
    data: {
      title: about.title,
      slug: about.slug,
      _status: 'published',
      layout: [{ blockType: 'content', tone: 'paper', content: paragraph(about.text) }],
    },
  })
}
