/**
 * Tests για τη "Διαδρομή του αερίου" (κύμα 10.2), χωρίς browser:
 *  - η πρόοδος της ταινίας από το scroll, και ποιος σταθμός είναι μπροστά,
 *  - η κάμερα ανάμεσα στους σταθμούς (με "στάση" σε κάθε σταθμό),
 *  - τα εφέ σε κάθε σταθμό (αέριο, τοίχοι, όροφος, φλόγα, ζέστη),
 *  - το block του Page Builder: 5 σταθμοί, πάντα σκούρο φόντο.
 */
import { describe, expect, it } from 'vitest'

import { GasJourneyBlock } from '@/blocks/gas-journey'
import { PAGE_BLOCKS } from '@/blocks/index'
import {
  activeStation,
  cameraLeg,
  JOURNEY_STATIONS,
  journeyEffects,
  ramp,
  scrollProgress,
  smoothstep,
  STATION_DEFAULTS,
  stationPoint,
} from '@/lib/gas-journey'
import { blockTone, type PageBlock } from '@/lib/pages'

describe('Η πρόοδος της ταινίας', () => {
  it('0 στην αρχή της ενότητας, 1 στο τέλος, και τίποτα έξω από αυτά', () => {
    // Ενότητα 5 οθονών (5 x 800), οθόνη 800: διαδρομή 3200.
    expect(scrollProgress(400, 4000, 800)).toBe(0)
    expect(scrollProgress(0, 4000, 800)).toBe(0)
    expect(scrollProgress(-1600, 4000, 800)).toBe(0.5)
    expect(scrollProgress(-3200, 4000, 800)).toBe(1)
    expect(scrollProgress(-5000, 4000, 800)).toBe(1)
    // Ενότητα μικρότερη από την οθόνη: καμία κίνηση.
    expect(scrollProgress(-100, 500, 800)).toBe(0)
  })

  it('κάθε σταθμός έχει το σημείο του, και ο πιο κοντινός είναι μπροστά', () => {
    expect(JOURNEY_STATIONS.map((_, index) => stationPoint(index))).toEqual([0, 0.25, 0.5, 0.75, 1])
    expect(activeStation(0)).toBe(0)
    expect(activeStation(0.12)).toBe(0)
    expect(activeStation(0.13)).toBe(1)
    expect(activeStation(0.5)).toBe(2)
    expect(activeStation(0.9)).toBe(4)
    expect(activeStation(1.4)).toBe(4)
  })
})

describe('Η κάμερα', () => {
  it('στέκεται σε κάθε σταθμό και κινείται ομαλά ανάμεσα', () => {
    expect(cameraLeg(0)).toEqual({ from: 0, to: 1, t: 0 })
    // Λίγο μετά τον σταθμό 1: ακόμη ακίνητη.
    expect(cameraLeg(0.03).t).toBe(0)
    // Στη μέση της απόστασης: στα μισά.
    expect(cameraLeg(0.125).t).toBeCloseTo(0.5)
    // Λίγο πριν τον σταθμό 2: έχει ήδη φτάσει.
    expect(cameraLeg(0.23).t).toBe(1)
    expect(cameraLeg(0.5)).toEqual({ from: 2, to: 3, t: 0 })
    expect(cameraLeg(1)).toEqual({ from: 3, to: 4, t: 1 })
  })

  it('το smoothstep και το ramp δίνουν τις σωστές ενδιάμεσες τιμές', () => {
    expect(smoothstep(-1)).toBe(0)
    expect(smoothstep(0.5)).toBe(0.5)
    expect(smoothstep(2)).toBe(1)
    const points = [
      [0.2, 0],
      [0.6, 1],
    ] as const
    expect(ramp(0, points)).toBe(0)
    expect(ramp(0.4, points)).toBeCloseTo(0.5)
    expect(ramp(0.9, points)).toBe(1)
  })
})

describe('Τα εφέ σε κάθε σταθμό', () => {
  const at = (index: number) => journeyEffects(stationPoint(index))

  it('ο δρόμος: τίποτα ακόμη στο σπίτι', () => {
    expect(at(0)).toMatchObject({ flow: 0, walls: 1, lift: 0, flame: 0, heat: 0 })
  })

  it('ο μετρητής: το αέριο έχει φτάσει ως τον μετρητή', () => {
    expect(at(1).flow).toBeCloseTo(0.35)
    expect(at(1).walls).toBe(1)
  })

  it('οι σωληνώσεις: διάφανοι τοίχοι, ο όροφος σηκωμένος', () => {
    expect(at(2).walls).toBe(0.25)
    expect(at(2).lift).toBe(1)
    expect(at(2).flame).toBe(0)
  })

  it('ο λέβητας: γεμάτη σωλήνωση και αναμμένη φλόγα', () => {
    expect(at(3)).toMatchObject({ flow: 1, flame: 1, lift: 1, heat: 0 })
  })

  it('ζεστό σπίτι: ο όροφος στη θέση του, όλα ζεστά', () => {
    expect(at(4)).toMatchObject({ flow: 1, flame: 1, lift: 0, heat: 1 })
    expect(at(4).walls).toBeCloseTo(0.6)
  })
})

describe('Το block "Διαδρομή του αερίου"', () => {
  it('είναι στον Page Builder, με έναν σταθμό για κάθε στάση της ταινίας', () => {
    expect(PAGE_BLOCKS).toContain(GasJourneyBlock)
    const names = GasJourneyBlock.fields.map((field) => ('name' in field ? field.name : null))
    expect(names).toEqual(['title', 'intro', ...JOURNEY_STATIONS])
    for (const station of JOURNEY_STATIONS) {
      expect(STATION_DEFAULTS[station].title.length).toBeGreaterThan(0)
      expect(STATION_DEFAULTS[station].text.length).toBeLessThanOrEqual(220)
    }
  })

  it('έχει πάντα σκούρο φόντο (σαν μηχανολογικό σχέδιο)', () => {
    const block = { blockType: 'gasJourney', title: 'Τίτλος' } as PageBlock
    expect(blockTone(block)).toBe('night')
  })
})
