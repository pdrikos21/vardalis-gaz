/**
 * Unit tests για τη μετατροπή ελληνικών τίτλων σε slugs (greeklish).
 */
import { describe, expect, it } from 'vitest'

import { SLUG_MAX_LENGTH, slugify, transliterateGreek } from '@/lib/slugify'

describe('slugify', () => {
  it.each([
    ['Εγκατάσταση φυσικού αερίου', 'egkatastasi-fysikou-aeriou'],
    ['Λέβητες Συμπύκνωσης', 'levites-sympyknosis'],
    ['Θέρμανση & Ψύξη', 'thermansi-kai-psyxi'],
    ['Αυτόνομη θέρμανση', 'aftonomi-thermansi'],
    ['Αύριο', 'avrio'],
    ['Ευκολία', 'efkolia'],
    ['Χαλκοσωλήνες', 'chalkosolines'],
    ['Ντουζιέρα', 'ntouziera'],
    ['Ψυκτικά Συστήματα 2026', 'psyktika-systimata-2026'],
    ['  Πολλά   κενά -- και σύμβολα!!  ', 'polla-kena-kai-symvola'],
    ['Boiler Room', 'boiler-room'],
  ])('%s -> %s', (input, expected) => {
    expect(slugify(input)).toBe(expected)
  })

  it('αφαιρεί τόνους και διαλυτικά', () => {
    // Με κενά ανάμεσα, ώστε π.χ. το "ό ύ" να μη διαβαστεί ως το δίψηφο "ου".
    expect(transliterateGreek('ά έ ή ί ό ύ ώ ϊ ϋ ΐ ΰ')).toBe('a e i i o y o i y i y')
  })

  it('δίνει κενό slug για κείμενο χωρίς γράμματα/αριθμούς', () => {
    expect(slugify('!!! ---')).toBe('')
  })

  it(`κόβει στους ${SLUG_MAX_LENGTH} χαρακτήρες χωρίς παύλα στο τέλος`, () => {
    const slug = slugify('Λέξη '.repeat(40))
    expect(slug.length).toBeLessThanOrEqual(SLUG_MAX_LENGTH)
    expect(slug.endsWith('-')).toBe(false)
  })
})
