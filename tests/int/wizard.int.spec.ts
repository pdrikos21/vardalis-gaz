/**
 * Tests για τον οδηγό "Τι χρειάζομαι;" (κύμα 5.2):
 *  - το δέντρο ερωτήσεων είναι σωστό (κάθε απάντηση οδηγεί κάπου, κανένας
 *    κύκλος, κάθε αποτέλεσμα φτάνεται),
 *  - η διεύθυνση (?odigos=...) αντιστοιχεί στο σωστό σημείο, και μια
 *    πειραγμένη διεύθυνση δεν "σπάει" τίποτα,
 *  - η αίτηση από τον οδηγό ξεκινά με τις απαντήσεις,
 *  - στο CMS, οι υπηρεσίες δηλώνουν σε ποια αποτελέσματα ταιριάζουν.
 */
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { PAGE_BLOCKS } from '@/blocks'
import { RESERVED_PAGE_SLUGS } from '@/lib/routes'
import { STATIC_PATHS } from '@/lib/sitemap'
import {
  GAS_SAFETY_STEPS,
  resolveWizard,
  WIZARD_QUESTIONS,
  WIZARD_RESULT_OPTIONS,
  WIZARD_RESULTS,
  WIZARD_START,
  wizardHref,
  wizardInquiryHref,
  wizardQuestion,
  wizardResult,
  wizardSummary,
} from '@/lib/wizard'
import config from '@/payload.config'

import { resetWizard, seedWizard, testWizard } from '../helpers/wizard'

describe('Το δέντρο του οδηγού', () => {
  it('μοναδικά ids, σε μορφή διεύθυνσης', () => {
    const ids = [...WIZARD_QUESTIONS, ...WIZARD_RESULTS].map((item) => item.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const question of WIZARD_QUESTIONS) {
      const answers = question.answers.map((answer) => answer.id)
      expect(new Set(answers).size, question.id).toBe(answers.length)
      for (const id of answers) expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/)
    }
  })

  it('κάθε ερώτηση έχει 2 έως 4 απαντήσεις, και κάθε απάντηση οδηγεί κάπου', () => {
    for (const question of WIZARD_QUESTIONS) {
      expect(question.answers.length, question.id).toBeGreaterThanOrEqual(2)
      expect(question.answers.length, question.id).toBeLessThanOrEqual(4)
      for (const answer of question.answers) {
        expect(
          Boolean(wizardQuestion(answer.next) || wizardResult(answer.next)),
          `${question.id} -> ${answer.next}`,
        ).toBe(true)
      }
    }
  })

  it('χωρίς κύκλους, το πολύ 3 ερωτήσεις, και ΚΑΘΕ αποτέλεσμα και ερώτηση φτάνονται', () => {
    const reached = new Set<string>()
    let deepest = 0
    const walk = (id: string, depth: number, seen: string[]) => {
      expect(seen, `κύκλος: ${[...seen, id].join(' -> ')}`).not.toContain(id)
      reached.add(id)
      const question = wizardQuestion(id)
      if (!question) return
      deepest = Math.max(deepest, depth)
      for (const answer of question.answers) walk(answer.next, depth + 1, [...seen, id])
    }
    walk(WIZARD_START, 1, [])
    expect(deepest).toBeLessThanOrEqual(3)
    for (const item of [...WIZARD_QUESTIONS, ...WIZARD_RESULTS]) {
      expect(reached.has(item.id), item.id).toBe(true)
    }
  })

  it('το επείγον: οδηγίες ασφαλείας, και δεν μπαίνει στις επιλογές των υπηρεσιών', () => {
    const urgent = WIZARD_RESULTS.filter((result) => result.urgent)
    expect(urgent.map((result) => result.id)).toEqual(['epeigon'])
    expect(GAS_SAFETY_STEPS.at(-1)).toMatch(/τηλεφωνήστε από έξω/)
    expect(WIZARD_RESULT_OPTIONS.map((option) => option.value)).not.toContain('epeigon')
    expect(WIZARD_RESULT_OPTIONS).toHaveLength(WIZARD_RESULTS.length - 1)
  })
})

describe('Η θέση στον οδηγό από τη διεύθυνση', () => {
  it('χωρίς απαντήσεις: η πρώτη ερώτηση', () => {
    const state = resolveWizard(undefined)
    expect(state.status).toBe('question')
    expect(state.status === 'question' && state.question.id).toBe(WIZARD_START)
    expect(state.trail).toEqual([])
  })

  it('στη μέση: η επόμενη ερώτηση, με τις απαντήσεις ως τώρα', () => {
    const state = resolveWizard('aerio.oxi')
    expect(state.status === 'question' && state.question.id).toBe('aerio-xoros')
    expect(state.trail).toEqual([
      { question: 'Τι σας απασχολεί;', answer: 'Θέλω φυσικό αέριο', changeHref: '/ti-xreiazomai' },
      {
        question: 'Το κτίριο έχει ήδη φυσικό αέριο;',
        answer: 'Όχι',
        changeHref: '/ti-xreiazomai?odigos=aerio',
      },
    ])
  })

  it('στο τέλος: το αποτέλεσμα', () => {
    const state = resolveWizard('aerio.oxi.monokatoikia')
    expect(state.status === 'result' && state.result.id).toBe('aerio-monokatoikia')
    expect(state.path).toEqual(['aerio', 'oxi', 'monokatoikia'])
    expect(resolveWizard('myrodia').status === 'result').toBe(true)
  })

  it('πειραγμένη διεύθυνση: σταματά στην τελευταία σωστή ερώτηση, χωρίς σφάλμα', () => {
    for (const bad of ['kati', 'aerio.kati.monokatoikia', '...', 'aerio.oxi.monokatoikia.extra']) {
      const state = resolveWizard(bad)
      expect(['question', 'result']).toContain(state.status)
    }
    expect(resolveWizard('aerio.kati').status === 'question').toBe(true)
    expect(resolveWizard('aerio.kati').path).toEqual(['aerio'])
    expect(resolveWizard('x.'.repeat(5000)).path).toEqual([])
  })

  it('διευθύνσεις των βημάτων', () => {
    expect(wizardHref([])).toBe('/ti-xreiazomai')
    expect(wizardHref(['aerio', 'oxi'])).toBe('/ti-xreiazomai?odigos=aerio.oxi')
  })

  it('η σελίδα είναι δεσμευμένη διαδρομή και μπαίνει στο sitemap', () => {
    expect(RESERVED_PAGE_SLUGS).toContain('ti-xreiazomai')
    expect(STATIC_PATHS).toContain('/ti-xreiazomai')
  })
})

describe('Από τον οδηγό στην αίτηση', () => {
  it('η αίτηση: είδος, υπηρεσία και απαντήσεις στη διεύθυνση', () => {
    const state = resolveWizard('thermansi.vlavi')
    if (state.status !== 'result') throw new Error(state.status)
    expect(wizardInquiryHref(state)).toBe('/epikoinonia?eidos=vlavi&odigos=thermansi.vlavi')
    const quote = resolveWizard('aerio.oxi.monokatoikia')
    if (quote.status !== 'result') throw new Error(quote.status)
    expect(wizardInquiryHref(quote, 'aerio-spiti')).toBe(
      '/epikoinonia?eidos=prosfora&ypiresia=aerio-spiti&odigos=aerio.oxi.monokatoikia',
    )
  })

  it('το μήνυμα ξεκινά με τις απαντήσεις', () => {
    const state = resolveWizard('thermansi.neos-levitas.petrelaio')
    expect(wizardSummary(state.trail)).toBe(
      [
        'Από τον οδηγό "Τι χρειάζομαι;":',
        '- Τι σας απασχολεί; Θέρμανση και λέβητας',
        '- Τι χρειάζεστε για τη θέρμανση; Νέος λέβητας ή αντικατάσταση',
        '- Τι θέρμανση έχετε σήμερα; Πετρέλαιο',
      ].join('\n'),
    )
  })
})

describe('Blocks και υπηρεσίες (πραγματικό Payload)', () => {
  let payload: Payload
  let serviceId: number

  beforeAll(async () => {
    payload = await getPayload({ config })
    ;({ serviceId } = await seedWizard())
  })

  afterAll(async () => {
    await resetWizard()
  })

  it('τα blocks "Οδηγός" και "Φόρμα επικοινωνίας", μόνο σε ανοιχτό φόντο', () => {
    for (const slug of ['wizard', 'contactForm']) {
      const block = PAGE_BLOCKS.find((item) => item.slug === slug)
      expect(block, slug).toBeDefined()
      const tone = block!.fields
        .flatMap((field) => ('fields' in field ? field.fields : [field]))
        .find((field) => 'name' in field && field.name === 'tone')
      const values = (tone as { options: Array<{ value: string }> }).options.map((o) => o.value)
      expect(values).toEqual(['paper', 'white'])
    }
  })

  it('η υπηρεσία βρίσκεται από το αποτέλεσμα του οδηγού στο οποίο ταιριάζει', async () => {
    const find = (result: string) =>
      payload.find({
        collection: 'services',
        where: { wizardResults: { in: [result] } },
        depth: 0,
        overrideAccess: false,
        draft: false,
      })
    expect((await find(testWizard.result)).docs.map((doc) => doc.id)).toContain(serviceId)
    expect((await find('syntirisi')).docs.map((doc) => doc.id)).not.toContain(serviceId)
  })

  it('το CMS δέχεται μόνο υπαρκτά αποτελέσματα του οδηγού', async () => {
    await expect(
      payload.update({
        collection: 'services',
        id: serviceId,
        data: { wizardResults: ['kati-allo' as 'syntirisi'] },
      }),
    ).rejects.toThrow()
  })
})
