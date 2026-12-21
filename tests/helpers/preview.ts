/**
 * Σελίδα δοκιμής για την προεπισκόπηση: δημοσιευμένη με έναν τίτλο, και με
 * ΠΡΟΧΕΙΡΗ αλλαγή του τίτλου που δεν έχει δημοσιευτεί. Η σελίδα δεν ξεκινά
 * με Hero, άρα ο τίτλος της είναι ο κύριος τίτλος (h1). Οι επισκέπτες
 * πρέπει να βλέπουν μόνο το δημοσιευμένο, ο συντάκτης σε προεπισκόπηση το
 * πρόχειρο.
 */
import { getPayload } from 'payload'

import config from '../../src/payload.config.js'

export const testPreview = {
  slug: 'proepiskopisi-e2e',
  published: 'Ο δημοσιευμένος τίτλος E2E',
  draft: 'Ο πρόχειρος τίτλος E2E',
  /** Ό,τι γράφει ο συντάκτης στο admin, για το "ζωντανό" test. */
  live: 'Ζωντανή αλλαγή E2E',
}

export async function resetPreview(): Promise<void> {
  const payload = await getPayload({ config })
  await payload.delete({ collection: 'pages', where: { slug: { equals: testPreview.slug } } })
}

export async function seedPreview(): Promise<number> {
  await resetPreview()
  const payload = await getPayload({ config })
  const page = await payload.create({
    collection: 'pages',
    data: {
      title: testPreview.published,
      slug: testPreview.slug,
      _status: 'published',
      layout: [{ blockType: 'cta', heading: 'Χρειάζεστε προσφορά;', tone: 'night' }],
    },
  })
  // Πρόχειρη αλλαγή: σώζεται ως νέα έκδοση, η δημοσιευμένη μένει ίδια.
  await payload.update({
    collection: 'pages',
    id: page.id,
    data: { title: testPreview.draft },
    draft: true,
  })
  return page.id
}
