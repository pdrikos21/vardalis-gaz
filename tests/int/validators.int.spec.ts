/**
 * Unit tests για τους κοινούς ελέγχους εγκυρότητας και το ωράριο.
 */
import { describe, expect, it } from 'vitest'

import { athensClock, isOpenAt, type OpeningHoursRow } from '@/lib/openingHours'
import {
  isHttpUrl,
  isValidAfm,
  isValidHref,
  isValidPhone,
  isValidPostalCode,
  isValidTime,
  timeToMinutes,
  toTelHref,
} from '@/lib/validators'

describe('Τηλέφωνα', () => {
  it.each(['210 123 4567', '2101234567', '+30 69 1234 5678', '(210) 123-4567'])(
    'δέχεται %s',
    (value) => expect(isValidPhone(value)).toBe(true),
  )
  it.each(['12345', '210-ABC-4567', '+30 21+0 1234567', ''])('απορρίπτει "%s"', (value) =>
    expect(isValidPhone(value)).toBe(false),
  )
  it('φτιάχνει σωστά links κλήσης', () => {
    expect(toTelHref('210 123 4567')).toBe('tel:+302101234567')
    expect(toTelHref('+30 69 1234 5678')).toBe('tel:+306912345678')
    expect(toTelHref('0030 210 1234567')).toBe('tel:+302101234567')
  })
})

describe('Ώρες, Τ.Κ., ΑΦΜ', () => {
  it('ώρες σε μορφή ΩΩ:ΛΛ', () => {
    expect(isValidTime('08:00')).toBe(true)
    expect(isValidTime('23:59')).toBe(true)
    expect(isValidTime('24:00')).toBe(false)
    expect(isValidTime('8:00')).toBe(false)
    expect(timeToMinutes('08:30')).toBe(510)
  })
  it('ταχυδρομικός κώδικας', () => {
    expect(isValidPostalCode('184 50')).toBe(true)
    expect(isValidPostalCode('18450')).toBe(true)
    expect(isValidPostalCode('1845')).toBe(false)
  })
  it('ΑΦΜ με ψηφίο ελέγχου', () => {
    expect(isValidAfm('090000045')).toBe(true)
    expect(isValidAfm('090000046')).toBe(false) // λάθος ψηφίο ελέγχου
    expect(isValidAfm('000000000')).toBe(false)
    expect(isValidAfm('12345678')).toBe(false)
  })
})

describe('Διευθύνσεις links', () => {
  it.each([
    '/epikoinonia',
    '/ypiresies/lebites#times',
    'https://example.gr',
    'mailto:info@example.gr',
    'tel:+302101234567',
  ])('δέχεται %s', (value) => expect(isValidHref(value)).toBe(true))
  it.each(['javascript:alert(1)', '//evil.example', 'epikoinonia', '/me kena', 'data:text/html,x'])(
    'απορρίπτει %s',
    (value) => expect(isValidHref(value)).toBe(false),
  )
  it('εξωτερικά μόνο http(s)', () => {
    expect(isHttpUrl('https://www.facebook.com/vardalis')).toBe(true)
    expect(isHttpUrl('ftp://example.gr')).toBe(false)
  })
})

describe('Ωράριο σε ώρα Ελλάδας', () => {
  const hours: OpeningHoursRow[] = [
    { days: ['mon', 'tue', 'wed', 'thu', 'fri'], open: '08:00', close: '17:00' },
    { days: ['sat'], open: '09:00', close: '13:00' },
    { days: ['sun'], closed: true },
  ]

  it('μετατρέπει UTC σε ώρα Ελλάδας (χειμώνας UTC+2, καλοκαίρι UTC+3)', () => {
    expect(athensClock(new Date('2026-12-21T06:30:00Z'))).toEqual({ day: 'mon', minutes: 510 })
    expect(athensClock(new Date('2026-07-06T06:30:00Z'))).toEqual({ day: 'mon', minutes: 570 })
  })

  it('ανοιχτά Δευτέρα 10:00, κλειστά Δευτέρα 17:00 (ώρα κλεισίματος)', () => {
    expect(isOpenAt(hours, new Date('2026-12-21T08:00:00Z'))).toBe(true)
    expect(isOpenAt(hours, new Date('2026-12-21T15:00:00Z'))).toBe(false)
  })

  it('Σάββατο μέχρι τις 13:00, Κυριακή κλειστά', () => {
    expect(isOpenAt(hours, new Date('2026-12-19T10:30:00Z'))).toBe(true) // 12:30
    expect(isOpenAt(hours, new Date('2026-12-19T11:30:00Z'))).toBe(false) // 13:30
    expect(isOpenAt(hours, new Date('2026-12-20T10:00:00Z'))).toBe(false)
  })

  it('χωρίς ωράριο: πάντα κλειστά', () => {
    expect(isOpenAt(undefined, new Date())).toBe(false)
  })
})
