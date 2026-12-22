/**
 * Tests για τον υπολογιστή εξοικονόμησης (κύμα 10.1):
 *  - οι υπολογισμοί (λίτρα, ευρώ, τετραγωνικά) με γνωστά νούμερα,
 *  - η απόσβεση και το γράφημα 10 ετών,
 *  - η παράμετρος της διεύθυνσης (μόνο έγκυρες τιμές),
 *  - οι ρυθμίσεις του CMS: λογικές τιμές, αλλιώς οι αρχικές,
 *  - η περίληψη για το μήνυμα της φόρμας,
 *  - ο άξονας του γραφήματος (στρογγυλά ποσά),
 *  - το global στο CMS: δημόσια ανάγνωση, αλλαγή μόνο από χρήστες.
 */
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { niceScale } from '@/components/site/SavingsChart'
import { tagsToExpire } from '@/lib/content-cache'
import { RESERVED_PAGE_SLUGS } from '@/lib/routes'
import {
  computeSavings,
  cumulativeCosts,
  DEFAULT_INPUT,
  DEFAULT_SAVINGS,
  encodeSavingsInput,
  EURO,
  formatDecimal,
  formatSettingsDate,
  isValidAmount,
  normalizeSettings,
  parseAmount,
  parseSavingsInput,
  roundMoney,
  savingsSummary,
  type SavingsInput,
  SQUARE_METRES,
} from '@/lib/savings'
import { STATIC_PATHS } from '@/lib/sitemap'
import config from '@/payload.config'

const input = (overrides: Partial<SavingsInput>): SavingsInput => ({
  ...DEFAULT_INPUT,
  ...overrides,
})

describe('Υπολογισμός', () => {
  it('από λίτρα: 1200 λίτρα, λέβητας 10-20 ετών', () => {
    const result = computeSavings(input({ basis: 'litra', amount: 1200 }), DEFAULT_SAVINGS)
    // 1200 λίτρα x 10 kWh x 78% = 9360 kWh θερμότητα.
    expect(result.heatKwh).toBeCloseTo(9360)
    // Ίδια θερμότητα με λέβητα 95%: 9853 kWh αερίου.
    expect(result.gasKwh).toBeCloseTo(9852.63, 1)
    expect(result.oilCost).toBeCloseTo(1380)
    // 9852,63 x 0,095 + 60 πάγιο.
    expect(result.gasCost).toBeCloseTo(996, 0)
    expect(result.saving).toBeCloseTo(384, 0)
    expect(result.paybackYears).toBeCloseTo(9.11, 1)
    expect(result.co2SavedKg).toBeCloseTo(1190, -1)
  })

  it('από ευρώ: ίδιο αποτέλεσμα με τα αντίστοιχα λίτρα', () => {
    const fromLitres = computeSavings(input({ basis: 'litra', amount: 1200 }), DEFAULT_SAVINGS)
    const fromEuros = computeSavings(input({ basis: 'euro', amount: 1380 }), DEFAULT_SAVINGS)
    expect(fromEuros.litres).toBeCloseTo(1200)
    expect(fromEuros.saving).toBeCloseTo(fromLitres.saving)
  })

  it('από τετραγωνικά: θερμότητα από τη μόνωση', () => {
    const result = computeSavings(
      input({ basis: 'tm', amount: 100, insulation: 'metria' }),
      DEFAULT_SAVINGS,
    )
    // 100 τετραγωνικά x 100 kWh = 10.000 kWh θερμότητα, άρα 10000 / (10 x 78%) λίτρα.
    expect(result.heatKwh).toBeCloseTo(10_000)
    expect(result.litres).toBeCloseTo(1282.05, 1)
    // Χειρότερη μόνωση: περισσότερη θερμότητα, μεγαλύτερη εξοικονόμηση.
    const poor = computeSavings(
      input({ basis: 'tm', amount: 100, insulation: 'kaki' }),
      DEFAULT_SAVINGS,
    )
    expect(poor.saving).toBeGreaterThan(result.saving)
  })

  it('όσο παλιότερος ο λέβητας, τόσο μεγαλύτερη η εξοικονόμηση', () => {
    const [neos, mesaios, palios] = (['neos', 'mesaios', 'palios'] as const).map(
      (age) => computeSavings(input({ basis: 'litra', amount: 1500, age }), DEFAULT_SAVINGS).saving,
    )
    expect(mesaios).toBeGreaterThan(neos!)
    expect(palios).toBeGreaterThan(mesaios!)
  })

  it('αν το αέριο δεν συμφέρει: χωρίς απόσβεση (όχι αρνητικά χρόνια)', () => {
    const result = computeSavings(input({ basis: 'litra', amount: 1200 }), {
      ...DEFAULT_SAVINGS,
      gasPrice: 0.5,
    })
    expect(result.saving).toBeLessThan(0)
    expect(result.paybackYears).toBe(null)
  })

  it('γράφημα: 11 σημεία, το αέριο ξεκινά από το κόστος μετατροπής', () => {
    const result = computeSavings(
      input({ basis: 'litra', amount: 1500, age: 'palios' }),
      DEFAULT_SAVINGS,
    )
    const points = cumulativeCosts(result, DEFAULT_SAVINGS)
    expect(points).toHaveLength(11)
    expect(points[0]).toEqual({ year: 0, oil: 0, gas: DEFAULT_SAVINGS.conversionCost })
    // Πριν την απόσβεση ακριβότερο το αέριο, μετά φθηνότερο.
    const payback = result.paybackYears!
    expect(points[Math.floor(payback)]!.gas).toBeGreaterThan(points[Math.floor(payback)]!.oil)
    expect(points[Math.ceil(payback)]!.gas).toBeLessThan(points[Math.ceil(payback)]!.oil)
  })

  it('όρια πεδίων και αριθμοί από ό,τι γράψει ο επισκέπτης', () => {
    expect(parseAmount('1.500 λίτρα')).toBe(1500)
    expect(parseAmount('1 500')).toBe(1500)
    expect(Number.isNaN(parseAmount('πολλά'))).toBe(true)
    expect(isValidAmount('litra', 1200)).toBe(true)
    expect(isValidAmount('litra', 50)).toBe(false)
    expect(isValidAmount('tm', 5000)).toBe(false)
    expect(isValidAmount('euro', Number.NaN)).toBe(false)
  })
})

describe('Παράμετρος διεύθυνσης', () => {
  it('πάει και έρχεται χωρίς απώλειες', () => {
    const litres = input({ basis: 'litra', amount: 1500, age: 'palios' })
    expect(encodeSavingsInput(litres)).toBe('litra-1500-palios')
    expect(parseSavingsInput('litra-1500-palios')).toEqual({ ...litres, insulation: 'metria' })
    const area = input({ basis: 'tm', amount: 120, age: 'neos', insulation: 'kaki' })
    expect(encodeSavingsInput(area)).toBe('tm-120-neos-kaki')
    expect(parseSavingsInput('tm-120-neos-kaki')).toEqual(area)
  })

  it('ό,τι δεν είναι έγκυρο αγνοείται', () => {
    for (const bad of [
      null,
      '',
      'litra',
      'litra-1500',
      'benzini-1500-neos',
      'litra-1500-arxaios',
      'tm-120-neos-xartini',
      'litra-50-neos',
      'litra-1500.5-neos',
      'litra-1500-neos-kali-extra',
      'litra-1500-neos<script>',
    ]) {
      expect(parseSavingsInput(bad)).toBe(null)
    }
  })
})

describe('Ρυθμίσεις του CMS', () => {
  it('χωρίς ρυθμίσεις: οι αρχικές τιμές', () => {
    expect(normalizeSettings(null)).toEqual(DEFAULT_SAVINGS)
    expect(normalizeSettings({})).toEqual(DEFAULT_SAVINGS)
  })

  it('παράλογες τιμές (0, αρνητικές, κείμενο) αντικαθίστανται', () => {
    const settings = normalizeSettings({
      oilPrice: 0,
      gasPrice: -1,
      gasFixed: 'πολύ',
      conversionCost: 4200,
      gasEfficiency: 300,
      oilEfficiency: { neos: 88, mesaios: 0 },
      demand: { kali: 55 },
      updatedOn: '2027-01-10T10:00:00.000Z',
    })
    expect(settings.oilPrice).toBe(DEFAULT_SAVINGS.oilPrice)
    expect(settings.gasPrice).toBe(DEFAULT_SAVINGS.gasPrice)
    expect(settings.gasFixed).toBe(DEFAULT_SAVINGS.gasFixed)
    expect(settings.conversionCost).toBe(4200)
    expect(settings.gasEfficiency).toBe(DEFAULT_SAVINGS.gasEfficiency)
    expect(settings.oilEfficiency).toEqual({ neos: 88, mesaios: 78, palios: 70 })
    expect(settings.demand).toEqual({ kali: 55, metria: 100, kaki: 140 })
    expect(formatSettingsDate(settings.updatedOn)).toBe('10/01/2027')
  })

  it('δεκαδικά με ελληνικό κόμμα και ποσά στρογγυλά στα 10', () => {
    expect(formatDecimal(1.15, 2)).toBe('1,15')
    expect(formatDecimal(9.114)).toBe('9,1')
    expect(roundMoney(384)).toBe(380)
    expect(roundMoney(1385)).toBe(1390)
  })
})

describe('Περίληψη για τη φόρμα', () => {
  it('τα στοιχεία του επισκέπτη και η εκτίμηση', () => {
    const text = savingsSummary(
      input({ basis: 'litra', amount: 1500, age: 'palios' }),
      DEFAULT_SAVINGS,
    )
    expect(text).toContain('Από τον υπολογιστή εξοικονόμησης:')
    expect(text).toContain('κατανάλωση περίπου 1500 λίτρα πετρέλαιο τον χρόνο')
    expect(text).toContain('λέβητας πετρελαίου: πάνω από 20 χρόνια')
    expect(text).toMatch(new RegExp(`εκτίμηση εξοικονόμησης: περίπου \\d+ ${EURO} τον χρόνο`))
    expect(text).toContain('μετατροπή σε φυσικό αέριο')
  })

  it('από τετραγωνικά, με τη μόνωση', () => {
    const text = savingsSummary(
      input({ basis: 'tm', amount: 120, insulation: 'kaki' }),
      DEFAULT_SAVINGS,
    )
    expect(text).toContain(`σπίτι 120 ${SQUARE_METRES}, μόνωση: κακή (παλιό, χωρίς μόνωση)`)
  })
})

describe('Άξονας του γραφήματος', () => {
  it('στρογγυλό μέγιστο και διαστήματα σε στρογγυλά ποσά', () => {
    expect(niceScale(13_800)).toEqual({ top: 15_000, steps: 3 })
    expect(niceScale(34_500)).toEqual({ top: 40_000, steps: 4 })
    expect(niceScale(9_000)).toEqual({ top: 10_000, steps: 5 })
    expect(niceScale(0)).toEqual({ top: 1000, steps: 5 })
  })
})

describe('Το global "Υπολογιστής εξοικονόμησης" (πραγματικό Payload)', () => {
  let payload: Payload

  const reset = () =>
    payload.updateGlobal({
      slug: 'savings',
      data: {
        oilPrice: DEFAULT_SAVINGS.oilPrice,
        gasPrice: DEFAULT_SAVINGS.gasPrice,
        gasFixed: DEFAULT_SAVINGS.gasFixed,
        conversionCost: DEFAULT_SAVINGS.conversionCost,
        gasEfficiency: DEFAULT_SAVINGS.gasEfficiency,
        oilEfficiency: DEFAULT_SAVINGS.oilEfficiency,
        demand: DEFAULT_SAVINGS.demand,
        updatedOn: null,
      },
    })

  beforeAll(async () => {
    payload = await getPayload({ config })
    await reset()
  })

  afterAll(async () => {
    await reset()
  })

  it('δημόσια ανάγνωση: οι τιμές του CMS', async () => {
    await payload.updateGlobal({ slug: 'savings', data: { oilPrice: 1.2, conversionCost: 4000 } })
    const raw = await payload.findGlobal({ slug: 'savings', overrideAccess: false })
    const settings = normalizeSettings(raw as unknown as Record<string, unknown>)
    expect(settings.oilPrice).toBe(1.2)
    expect(settings.conversionCost).toBe(4000)
    expect(settings.oilEfficiency).toEqual(DEFAULT_SAVINGS.oilEfficiency)
  })

  it('αλλαγή μόνο από συνδεδεμένο χρήστη, όχι από επισκέπτη', async () => {
    await expect(
      payload.updateGlobal({ slug: 'savings', data: { oilPrice: 0.5 }, overrideAccess: false }),
    ).rejects.toThrow()
  })

  it('κάθε αλλαγή ανανεώνει την cache του υπολογιστή', () => {
    expect(tagsToExpire('savings')).toEqual(['content:savings'])
  })

  it('η σελίδα /exoikonomisi είναι δεσμευμένη και στο sitemap', () => {
    expect(RESERVED_PAGE_SLUGS).toContain('exoikonomisi')
    expect(STATIC_PATHS).toContain('/exoikonomisi')
  })
})
