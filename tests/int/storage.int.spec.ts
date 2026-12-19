/**
 * Unit tests για την επιλογή αποθήκευσης: Cloudflare R2 ή τοπικός δίσκος.
 */
import { describe, expect, it } from 'vitest'

import { parseEnv } from '@/lib/env/schema'
import { r2Settings } from '@/lib/storage'

const base = {
  DATABASE_URL: 'postgres://user:pass@127.0.0.1:5433/db',
  PAYLOAD_SECRET: 'a'.repeat(64),
}
const r2 = {
  R2_ACCOUNT_ID: '0123456789abcdef0123456789abcdef',
  R2_ACCESS_KEY_ID: 'test-access-key',
  R2_SECRET_ACCESS_KEY: 'test-secret-key',
  R2_BUCKET: 'vardalis-media',
}

describe('Αποθήκευση αρχείων', () => {
  it('χωρίς κλειδιά R2: τοπικός δίσκος', () => {
    expect(r2Settings(parseEnv(base))).toBeNull()
  })

  it('με κλειδιά R2: το endpoint βγαίνει από το Account ID', () => {
    expect(r2Settings(parseEnv({ ...base, ...r2 }))).toEqual({
      bucket: 'vardalis-media',
      endpoint: 'https://0123456789abcdef0123456789abcdef.r2.cloudflarestorage.com',
      accessKeyId: 'test-access-key',
      secretAccessKey: 'test-secret-key',
    })
  })

  it('bucket στην ΕΕ: χρησιμοποιεί το R2_ENDPOINT', () => {
    const endpoint = 'https://0123456789abcdef0123456789abcdef.eu.r2.cloudflarestorage.com'
    expect(r2Settings(parseEnv({ ...base, ...r2, R2_ENDPOINT: endpoint }))?.endpoint).toBe(endpoint)
  })
})
