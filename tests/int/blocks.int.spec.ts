/**
 * Tests για τα blocks του κύματος 4.2 (Πριν και μετά, Έργα, Προμηθευτές,
 * Συχνές ερωτήσεις, Χρονολόγιο): καθαρές συναρτήσεις και κανόνες
 * εγκυρότητας σε πραγματικό Payload (βάση δοκιμών).
 */
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { collectFaq, faqParagraphs, orderByIds, type PageBlock } from '@/lib/pages'
import { sliderPosition } from '@/lib/slider'
import { faqJsonLd, jsonLdScript } from '@/lib/structured-data'
import type { Page } from '@/payload-types'
import config from '@/payload.config'

describe('Slider "Πριν και μετά" (sliderPosition)', () => {
  it('θέση μέσα στη φωτογραφία -> ποσοστό, ακέραιο', () => {
    expect(sliderPosition(150, 100, 200)).toBe(25)
    expect(sliderPosition(200, 100, 200)).toBe(50)
    expect(sliderPosition(133.3, 100, 200)).toBe(17)
  })

  it('έξω από τη φωτογραφία: μένει στα άκρα (0 ή 100)', () => {
    expect(sliderPosition(50, 100, 200)).toBe(0)
    expect(sliderPosition(999, 100, 200)).toBe(100)
  })

  it('φωτογραφία χωρίς πλάτος (δεν έχει σχεδιαστεί ακόμα): η μέση', () => {
    expect(sliderPosition(120, 100, 0)).toBe(50)
  })
})

describe('Συχνές ερωτήσεις', () => {
  it('κενή γραμμή = νέα παράγραφος, χωρίς κενές παραγράφους', () => {
    expect(faqParagraphs('Πρώτη.\n\nΔεύτερη\nίδια παράγραφος.\r\n\r\n\n  \nΤρίτη.  ')).toEqual([
      'Πρώτη.',
      'Δεύτερη\nίδια παράγραφος.',
      'Τρίτη.',
    ])
  })

  it('ΕΝΑ FAQPage με τις ερωτήσεις όλων των blocks της σελίδας', () => {
    const blocks = [
      { blockType: 'faq', items: [{ question: 'Α;', answer: 'Ναι.' }] },
      { blockType: 'stats', items: [] },
      {
        blockType: 'faq',
        items: [
          { question: ' Β; ', answer: ' Όχι. ' },
          { question: 'Χωρίς απάντηση;', answer: '' },
        ],
      },
    ] as unknown as PageBlock[]
    const faq = collectFaq(blocks)
    expect(faq).toEqual([
      { question: 'Α;', answer: 'Ναι.' },
      { question: 'Β;', answer: 'Όχι.' },
    ])
    const data = faqJsonLd(faq)
    expect(data['@type']).toBe('FAQPage')
    expect(data.mainEntity).toEqual([
      { '@type': 'Question', name: 'Α;', acceptedAnswer: { '@type': 'Answer', text: 'Ναι.' } },
      { '@type': 'Question', name: 'Β;', acceptedAnswer: { '@type': 'Answer', text: 'Όχι.' } },
    ])
  })

  it('κείμενο του CMS δεν μπορεί να κλείσει το <script> των δομημένων δεδομένων', () => {
    const script = jsonLdScript(faqJsonLd([{ question: '</script><b>', answer: 'x' }]))
    expect(script).not.toContain('</script>')
  })
})

describe('Επιλεγμένα έργα (orderByIds)', () => {
  it('με τη σειρά του συντάκτη, χωρίς όσα δεν βρέθηκαν', () => {
    const docs = [{ id: 1 }, { id: 2 }, { id: 3 }]
    expect(orderByIds(docs, [3, 99, 1]).map((doc) => doc.id)).toEqual([3, 1])
  })
})

describe('Blocks στη συλλογή "Σελίδες"', () => {
  let payload: Payload
  const created: number[] = []

  beforeAll(async () => {
    payload = await getPayload({ config })
  })

  afterAll(async () => {
    for (const id of created) await payload.delete({ collection: 'pages', id })
  })

  const timeline = (count: number) =>
    Array.from({ length: count }, (_, index) => ({
      year: String(2000 + index),
      title: `Σταθμός ${index + 1}`,
    }))

  const page = (layout: Page['layout'], title: string) =>
    payload.create({
      collection: 'pages',
      data: { title, layout, _status: 'published' },
    })

  it('Χρονολόγιο και Συχνές ερωτήσεις: αποθηκεύονται με τη σειρά τους', async () => {
    const doc = await page(
      [
        { blockType: 'timeline', tone: 'white', items: timeline(3) },
        {
          blockType: 'faq',
          tone: 'paper',
          items: [{ question: 'Ερώτηση;', answer: 'Απάντηση.' }],
        },
        { blockType: 'suppliers', tone: 'white' },
      ],
      'Σελίδα blocks (blocks test)',
    )
    created.push(doc.id)
    expect(doc.layout.map((block) => block.blockType)).toEqual(['timeline', 'faq', 'suppliers'])
  })

  it('Χρονολόγιο: τουλάχιστον 2 σταθμοί', async () => {
    await expect(
      page([{ blockType: 'timeline', tone: 'white', items: timeline(1) }], 'Ένας σταθμός'),
    ).rejects.toThrow()
  })

  it('Συχνές ερωτήσεις: η απάντηση είναι υποχρεωτική', async () => {
    await expect(
      page(
        [{ blockType: 'faq', tone: 'paper', items: [{ question: 'Μόνο ερώτηση;', answer: '' }] }],
        'Ερώτηση χωρίς απάντηση',
      ),
    ).rejects.toThrow()
  })

  it('Κάρτες κατηγοριών: από 2 έως 4, με κατηγορία και εικονίδιο (κύμα 9.12)', async () => {
    const categories = await Promise.all(
      [1, 2, 3, 4, 5].map((index) =>
        payload.create({
          collection: 'service-categories',
          data: { title: `Κάρτα ${index} (blocks test)`, slug: `karta-${index}-blocks-test` },
        }),
      ),
    )
    const items = (count: number) =>
      categories.slice(0, count).map((category) => ({
        category: category.id,
        icon: 'flame' as const,
      }))
    try {
      const doc = await page(
        [{ blockType: 'categoryCards', title: 'Τι χρειάζεστε;', tone: 'paper', items: items(4) }],
        'Κάρτες κατηγοριών (blocks test)',
      )
      created.push(doc.id)
      expect(doc.layout[0]).toMatchObject({ blockType: 'categoryCards' })
      await expect(
        page([{ blockType: 'categoryCards', tone: 'paper', items: items(1) }], 'Μία κάρτα'),
      ).rejects.toThrow()
      await expect(
        page([{ blockType: 'categoryCards', tone: 'paper', items: items(5) }], 'Πέντε κάρτες'),
      ).rejects.toThrow()
    } finally {
      for (const id of created.splice(0)) await payload.delete({ collection: 'pages', id })
      for (const category of categories) {
        await payload.delete({ collection: 'service-categories', id: category.id })
      }
    }
  })

  it('Έργα "Επιλεγμένα": χρειάζεται τουλάχιστον ένα έργο', async () => {
    await expect(
      page(
        [{ blockType: 'projectGrid', source: 'manual', projects: [], tone: 'paper' }],
        'Χωρίς επιλεγμένα έργα',
      ),
    ).rejects.toThrow()
  })
})
