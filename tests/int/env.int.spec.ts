/**
 * Unit tests για την επικύρωση των μεταβλητών περιβάλλοντος.
 * Δεν χρειάζονται βάση: ελέγχουν μόνο τη συνάρτηση parseEnv.
 */
import { describe, expect, it } from 'vitest'

import { parseEnv } from '@/lib/env/schema'

// Έγκυρες τιμές, για να αλλάζουμε μία κάθε φορά.
const valid = {
  DATABASE_URL: 'postgres://user:pass@127.0.0.1:5433/db',
  PAYLOAD_SECRET: 'a'.repeat(64),
}

describe('parseEnv', () => {
  it('δέχεται έγκυρες τιμές (SITE_URL με προεπιλογή localhost)', () => {
    expect(parseEnv(valid)).toEqual({ ...valid, SITE_URL: 'http://localhost:3000' })
  })

  it('SITE_URL: κρατά τη διεύθυνση χωρίς "/" στο τέλος', () => {
    const env = parseEnv({ ...valid, SITE_URL: 'https://www.vardalisgaz.gr/' })
    expect(env.SITE_URL).toBe('https://www.vardalisgaz.gr')
  })

  it('SITE_URL: απορρίπτει διεύθυνση που δεν είναι http(s)', () => {
    expect(() => parseEnv({ ...valid, SITE_URL: 'ftp://example.gr' })).toThrow(/SITE_URL/)
    expect(() => parseEnv({ ...valid, SITE_URL: 'vardalisgaz.gr' })).toThrow(/SITE_URL/)
  })

  it('δέχεται και το πρόθεμα postgresql://', () => {
    const env = parseEnv({ ...valid, DATABASE_URL: 'postgresql://u:p@host:5432/db' })
    expect(env.DATABASE_URL).toMatch(/^postgresql:/)
  })

  it('απορρίπτει όταν λείπει το PAYLOAD_SECRET', () => {
    expect(() => parseEnv({ DATABASE_URL: valid.DATABASE_URL })).toThrow(/PAYLOAD_SECRET/)
  })

  it('απορρίπτει πολύ μικρό PAYLOAD_SECRET', () => {
    expect(() => parseEnv({ ...valid, PAYLOAD_SECRET: 'short' })).toThrow(/32/)
  })

  it('απορρίπτει DATABASE_URL που δεν είναι PostgreSQL', () => {
    expect(() => parseEnv({ ...valid, DATABASE_URL: 'mongodb://127.0.0.1/db' })).toThrow(
      /DATABASE_URL/,
    )
  })

  it('αναφέρει ΟΛΑ τα προβλήματα μαζί', () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL[\s\S]*PAYLOAD_SECRET/)
  })
})
