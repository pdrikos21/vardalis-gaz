/**
 * Tests για τα design tokens: αντιθέσεις WCAG και συγχρονισμός του theme.css.
 */
import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { contrastRatio } from '@/design/contrast'
import { formattedTheme, THEME_FILE } from '@/design/theme-file'
import { colors, contrastPairs } from '@/design/tokens'

describe('Υπολογισμός αντίθεσης', () => {
  it('μαύρο σε λευκό = 21:1, ίδιο χρώμα = 1:1', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5)
    expect(contrastRatio('#103D77', '#103D77')).toBeCloseTo(1, 5)
  })

  it('η σειρά των χρωμάτων δεν αλλάζει το αποτέλεσμα', () => {
    expect(contrastRatio('#0C192C', '#F4F6F8')).toBeCloseTo(contrastRatio('#F4F6F8', '#0C192C'))
  })

  it('απορρίπτει μη έγκυρο χρώμα', () => {
    expect(() => contrastRatio('blue', '#FFFFFF')).toThrow(/Μη έγκυρο χρώμα/)
  })
})

describe('Παλέτα', () => {
  it('όλα τα χρώματα είναι έγκυρα hex', () => {
    for (const value of Object.values(colors)) expect(value).toMatch(/^#[0-9A-F]{6}$/)
  })

  // Ένα test για κάθε ζεύγος: αν αποτύχει, φαίνεται αμέσως ποια χρήση χάλασε.
  it.each(contrastPairs)('WCAG AA: $use ($fg σε $bg) >= $min:1', ({ fg, bg, min }) => {
    expect(contrastRatio(colors[fg], colors[bg])).toBeGreaterThanOrEqual(min)
  })
})

describe('theme.css', () => {
  it('συμφωνεί με το tokens.ts (αλλιώς: pnpm tokens)', async () => {
    expect(readFileSync(THEME_FILE, 'utf8')).toBe(await formattedTheme())
  })

  it('δεν επιτρέπει τα έτοιμα χρώματα του Tailwind (μόνο την παλέτα)', () => {
    expect(readFileSync(THEME_FILE, 'utf8')).toContain('--color-*: initial;')
  })
})
