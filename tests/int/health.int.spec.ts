/**
 * Tests για τον έλεγχο υγείας /api/health (κύμα 9.1): "ok" όταν η βάση
 * απαντά, "error" όταν αργεί ή σπάει, και ποτέ από cache.
 */
import { getPayload, type Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'
import { GET } from '@/app/(payload)/api/health/route'
import { checkHealth, healthResponse, withTimeout } from '@/lib/health'

let payload: Payload

describe('Έλεγχος υγείας', () => {
  beforeAll(async () => {
    payload = await getPayload({ config })
  })

  it('η βάση απαντά: ok', async () => {
    expect(await checkHealth(payload)).toBe('ok')
  })

  it('η βάση σπάει ή αργεί: error', async () => {
    const broken = {
      db: { drizzle: { execute: () => Promise.reject(new Error('connection refused')) } },
    } as unknown as Payload
    expect(await checkHealth(broken)).toBe('error')

    const hanging = {
      db: { drizzle: { execute: () => new Promise(() => {}) } },
    } as unknown as Payload
    const started = Date.now()
    expect(await checkHealth(hanging, 50)).toBe('error')
    expect(Date.now() - started).toBeLessThan(1000)
  })

  it('το timeout δεν πειράζει μια γρήγορη απάντηση', async () => {
    expect(await withTimeout(Promise.resolve(42), 1000)).toBe(42)
  })

  it('200 ή 503, πάντα χωρίς cache', async () => {
    const ok = healthResponse('ok')
    expect(ok.status).toBe(200)
    expect(await ok.json()).toEqual({ status: 'ok' })
    expect(ok.headers.get('cache-control')).toBe('no-store')

    const error = healthResponse('error')
    expect(error.status).toBe(503)
    expect(await error.json()).toEqual({ status: 'error' })
  })

  it('το GET /api/health απαντά ok με τη βάση δοκιμών', async () => {
    const response = await GET()
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ status: 'ok' })
  })
})
