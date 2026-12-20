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

// Ψεύτικα (αλλά έγκυρα στη μορφή) κλειδιά Cloudflare R2.
const r2 = {
  R2_ACCOUNT_ID: '0123456789abcdef0123456789abcdef',
  R2_ACCESS_KEY_ID: 'test-access-key',
  R2_SECRET_ACCESS_KEY: 'test-secret-key',
  R2_BUCKET: 'vardalis-media',
}

describe('parseEnv', () => {
  it('δέχεται έγκυρες τιμές (SITE_URL με προεπιλογή localhost)', () => {
    expect(parseEnv(valid)).toEqual({
      ...valid,
      SITE_URL: 'http://localhost:3000',
      ALLOW_INDEXING: false,
    })
  })

  it('ALLOW_INDEXING: μόνο ρητό "true" επιτρέπει την ευρετηρίαση', () => {
    expect(parseEnv({ ...valid, ALLOW_INDEXING: 'true' }).ALLOW_INDEXING).toBe(true)
    expect(parseEnv({ ...valid, ALLOW_INDEXING: 'false' }).ALLOW_INDEXING).toBe(false)
    expect(parseEnv({ ...valid, ALLOW_INDEXING: '' }).ALLOW_INDEXING).toBe(false)
    expect(() => parseEnv({ ...valid, ALLOW_INDEXING: 'ίσως' })).toThrow(/ALLOW_INDEXING/)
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

  it('R2: κενές τιμές (όπως στο .env.example) σημαίνουν "χωρίς R2"', () => {
    const env = parseEnv({ ...valid, R2_ACCOUNT_ID: '', R2_BUCKET: '', R2_ENDPOINT: '' })
    expect(env.R2_ACCOUNT_ID).toBeUndefined()
    expect(env.R2_ENDPOINT).toBeUndefined()
  })

  it('R2: απορρίπτει μισή ρύθμιση και λέει τι λείπει', () => {
    expect(() =>
      parseEnv({ ...valid, R2_ACCOUNT_ID: r2.R2_ACCOUNT_ID, R2_BUCKET: 'media' }),
    ).toThrow(/R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY/)
  })

  it('R2: δέχεται πλήρη ρύθμιση', () => {
    expect(parseEnv({ ...valid, ...r2 }).R2_BUCKET).toBe('vardalis-media')
  })

  it('R2: απορρίπτει λάθος Account ID', () => {
    expect(() => parseEnv({ ...valid, ...r2, R2_ACCOUNT_ID: 'my-account' })).toThrow(
      /R2_ACCOUNT_ID/,
    )
  })

  it('αναφέρει ΟΛΑ τα προβλήματα μαζί', () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL[\s\S]*PAYLOAD_SECRET/)
  })
})
