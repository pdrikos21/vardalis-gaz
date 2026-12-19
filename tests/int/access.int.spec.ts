/**
 * Integration tests για τα δικαιώματα πρόσβασης, με πραγματικό Payload
 * πάνω στη βάση δοκιμών.
 *
 * overrideAccess: false = "τρέξε σαν να ήρθε το αίτημα απ' έξω", ώστε να
 * ελεγχθούν οι κανόνες access. (Το Local API από προεπιλογή τους παρακάμπτει.)
 */
import { getPayload, type Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import config from '@/payload.config'

let payload: Payload

describe('Δικαιώματα πρόσβασης', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
  })

  it('επισκέπτης χωρίς σύνδεση ΔΕΝ βλέπει τους χρήστες', async () => {
    await expect(payload.find({ collection: 'users', overrideAccess: false })).rejects.toThrow()
  })

  it('επισκέπτης χωρίς σύνδεση ΒΛΕΠΕΙ τα πολυμέσα (δημόσιες εικόνες)', async () => {
    const media = await payload.find({ collection: 'media', overrideAccess: false })
    expect(media.docs).toBeInstanceOf(Array)
  })

  it('επισκέπτης χωρίς σύνδεση ΔΕΝ δημιουργεί χρήστη', async () => {
    await expect(
      payload.create({
        collection: 'users',
        overrideAccess: false,
        data: { email: 'intruder@vardalis.test', password: 'Intruder-Password-2026!' },
      }),
    ).rejects.toThrow()
  })
})
