/**
 * Βασικό integration test: το Payload ξεκινά, συνδέεται στην PostgreSQL
 * (βάση δοκιμών) και εκτελεί ερώτημα.
 */
import { getPayload, type Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'

let payload: Payload

describe('Payload API', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })

  it('διαβάζει τους χρήστες από τη βάση', async () => {
    const users = await payload.find({ collection: 'users' })
    expect(users).toBeDefined()
    expect(users.docs).toBeInstanceOf(Array)
  })
})
