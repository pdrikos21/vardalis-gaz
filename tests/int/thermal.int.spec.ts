/**
 * Tests για το "Δείτε τη διαφορά" (κύμα 10.3), χωρίς browser:
 *  - τα έξοδα ανά εποχή και οι μετρητές μέρα με τη μέρα,
 *  - τα τετραγωνικά και το μέγεθος του 3D σπιτιού,
 *  - οι "θερμοκρασίες" της θερμικής κάμερας (με ειλικρίνεια: τοίχοι,
 *    στέγη και τζάμια ίδια πριν και μετά),
 *  - η παλέτα της (χρώματα, CSS, GLSL).
 */
import { describe, expect, it } from 'vitest'

import { computeSavings, DEFAULT_INPUT, DEFAULT_SAVINGS, type SavingsInput } from '@/lib/savings'
import {
  COUNTER_SECONDS,
  countersAt,
  HEATING_SEASONS,
  houseArea,
  houseScale,
  INSULATION_LEAK,
  SEASONS,
  seasonCosts,
  THERMAL_STOPS,
  thermalColor,
  thermalGlsl,
  thermalGradient,
  thermalHex,
  thermalReading,
} from '@/lib/thermal'

const result = computeSavings(DEFAULT_INPUT, DEFAULT_SAVINGS)

describe('Τα έξοδα ανά εποχή', () => {
  it('χειμώνας: το 63% της θέρμανσης, και τα πάγια του αερίου για 90 μέρες', () => {
    const costs = seasonCosts(result, DEFAULT_SAVINGS, 'xeimonas')
    expect(costs.days).toBe(90)
    // 1200 λίτρα x 1,15 ευρώ = 1380 ευρώ τον χρόνο.
    expect(costs.oil).toBeCloseTo(1380 * 0.63)
    expect(costs.gas).toBeCloseTo((result.gasCost - 60) * 0.63 + (60 * 90) / 365)
  })

  it('χειμώνας και μεταβατικοί μήνες μαζί: όλη η χρονιάτικη θέρμανση', () => {
    const winter = seasonCosts(result, DEFAULT_SAVINGS, 'xeimonas')
    const transition = seasonCosts(result, DEFAULT_SAVINGS, 'metavatiki')
    const year = seasonCosts(result, DEFAULT_SAVINGS, 'xronos')
    expect(winter.oil + transition.oil).toBeCloseTo(year.oil)
    expect(year.oil).toBeCloseTo(result.oilCost)
    expect(year.gas).toBeCloseTo(result.gasCost)
    for (const season of HEATING_SEASONS) {
      expect(SEASONS[season].intensity).toBeGreaterThan(0)
      expect(SEASONS[season].intensity).toBeLessThanOrEqual(1)
    }
  })

  it('οι μετρητές: από το 0 ως το σύνολο της εποχής, σε 10 δευτερόλεπτα', () => {
    const costs = seasonCosts(result, DEFAULT_SAVINGS, 'xeimonas')
    expect(countersAt(costs, 0)).toEqual({ day: 0, oil: 0, gas: 0, done: false })
    const half = countersAt(costs, COUNTER_SECONDS / 2)
    expect(half.day).toBe(45)
    expect(half.oil).toBeCloseTo(costs.oil / 2)
    expect(half.done).toBe(false)
    const end = countersAt(costs, COUNTER_SECONDS * 3)
    expect(end).toMatchObject({ day: 90, done: true })
    expect(end.gas).toBeCloseTo(costs.gas)
  })
})

describe('Το σπίτι', () => {
  it('τα τετραγωνικά: όσα έγραψε ο επισκέπτης, ή εκτίμηση από τη θερμότητα', () => {
    const tm: SavingsInput = { basis: 'tm', amount: 120, age: 'palios', insulation: 'kaki' }
    expect(houseArea(tm, computeSavings(tm, DEFAULT_SAVINGS), DEFAULT_SAVINGS)).toBe(120)
    // 1200 λίτρα, λέβητας 78%: 9360 kWh, μέτρια μόνωση 100 kWh ανά τετραγωνικό.
    expect(houseArea(DEFAULT_INPUT, result, DEFAULT_SAVINGS)).toBeCloseTo(93.6)
  })

  it('το μέγεθος του 3D σπιτιού, με όρια', () => {
    expect(houseScale(160)).toBe(1)
    expect(houseScale(10)).toBe(0.75)
    expect(houseScale(5000)).toBe(1.3)
  })
})

describe('Η θερμική κάμερα', () => {
  it('τοίχοι, στέγη και τζάμια: ίδια πριν και μετά (ίδια ζέστη στο σπίτι)', () => {
    const before = thermalReading('prin', 'metria', 1)
    const after = thermalReading('meta', 'metria', 1)
    expect(after.wall).toBe(before.wall)
    expect(after.roof).toBe(before.roof)
    expect(after.glass).toBe(before.glass)
  })

  it('η διαφορά: καμινάδα, καυσαέρια και ανισότητα, μεγαλύτερα με τον παλιό λέβητα', () => {
    const before = thermalReading('prin', 'kali', 1)
    const after = thermalReading('meta', 'kali', 1)
    expect(before.flue).toBeGreaterThan(after.flue)
    expect(before.plume).toBeGreaterThan(after.plume)
    expect(before.uneven).toBeGreaterThan(after.uneven)
  })

  it('κακή μόνωση: πιο ζεστοί τοίχοι και στέγη (χάνεται ζέστη)', () => {
    const good = thermalReading('meta', 'kali', 1)
    const bad = thermalReading('meta', 'kaki', 1)
    expect(INSULATION_LEAK.kaki).toBeGreaterThan(INSULATION_LEAK.kali)
    expect(bad.wall).toBeGreaterThan(good.wall)
    expect(bad.roof).toBeGreaterThan(good.roof)
  })

  it('χωρίς θέρμανση: καμία διαφορά στα καυσαέρια και στα δωμάτια', () => {
    const off = thermalReading('prin', 'kaki', 0)
    expect(off.plume).toBe(0)
    expect(off.uneven).toBe(0)
  })
})

describe('Η παλέτα', () => {
  it('από σκούρο μπλε στο κρύο ως σχεδόν λευκό στο πολύ ζεστό', () => {
    expect(thermalColor(-1)).toEqual([...THERMAL_STOPS[0]![1]])
    expect(thermalColor(2)).toEqual([...THERMAL_STOPS[THERMAL_STOPS.length - 1]![1]])
    expect(thermalHex(0)).toBe('#05081a')
    expect(thermalHex(1)).toBe('#fff5bf')
    // Κάθε επόμενο χρώμα είναι φωτεινότερο.
    const light = (t: number) => thermalColor(t).reduce((sum, channel) => sum + channel, 0)
    for (let t = 0.1; t <= 1; t += 0.1) expect(light(t)).toBeGreaterThan(light(t - 0.1))
  })

  it('η ίδια παλέτα σε CSS και σε GLSL (για το shader)', () => {
    expect(thermalGradient()).toMatch(/^linear-gradient\(to right, #05081a 0%, .* #fff5bf 100%\)$/)
    const glsl = thermalGlsl()
    expect(glsl).toContain('vec3 thermal(float t)')
    expect(glsl.match(/if \(t <=/g)).toHaveLength(THERMAL_STOPS.length - 1)
  })
})
