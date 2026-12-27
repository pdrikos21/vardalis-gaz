/**
 * Tests για την ποιότητα των 3D σκηνών (κύμα 10.4), χωρίς browser:
 *  - η αρχική ανάλυση, με όρια,
 *  - η μείωση όταν η συσκευή αργεί (μόνο προς τα κάτω, ως το 1),
 *  - ο "μετρητής" frames (μέσος όρος, χωρίς τα μεγάλα κενά).
 */
import { describe, expect, it } from 'vitest'

import {
  createFrameMeter,
  IGNORE_FRAME_MS,
  MAX_PIXEL_RATIO,
  MIN_PIXEL_RATIO,
  nextPixelRatio,
  SLOW_FRAME_MS,
  startPixelRatio,
} from '@/lib/render-quality'

describe('Η ανάλυση των 3D σκηνών', () => {
  it('ξεκινά από την ανάλυση της οθόνης, με όρια', () => {
    expect(startPixelRatio(1)).toBe(1)
    expect(startPixelRatio(1.5)).toBe(1.5)
    expect(startPixelRatio(3)).toBe(MAX_PIXEL_RATIO)
    expect(startPixelRatio(0.5)).toBe(MIN_PIXEL_RATIO)
    expect(startPixelRatio(Number.NaN)).toBe(1)
  })

  it('μένει ίδια όσο η κίνηση είναι ομαλή, πέφτει 25% όταν αργεί, ως το 1', () => {
    expect(nextPixelRatio(1.75, 16.7)).toBe(1.75)
    expect(nextPixelRatio(1.75, SLOW_FRAME_MS)).toBe(1.75)
    expect(nextPixelRatio(1.75, 40)).toBe(1.31)
    expect(nextPixelRatio(1.31, 40)).toBe(MIN_PIXEL_RATIO)
    expect(nextPixelRatio(MIN_PIXEL_RATIO, 80)).toBe(MIN_PIXEL_RATIO)
  })

  it('ο μετρητής δίνει μέσο όρο κάθε N frames και αγνοεί τα μεγάλα κενά', () => {
    const meter = createFrameMeter(3)
    expect(meter.add(10)).toBeNull()
    expect(meter.add(IGNORE_FRAME_MS + 1)).toBeNull()
    expect(meter.add(20)).toBeNull()
    expect(meter.add(30)).toBe(20)
    // Μετά τον μέσο όρο, ξεκινά από την αρχή.
    expect(meter.add(40)).toBeNull()
    expect(meter.add(0)).toBeNull()
  })
})
