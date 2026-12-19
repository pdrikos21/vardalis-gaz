/**
 * Δημιουργία/διαγραφή του χρήστη που χρησιμοποιούν τα E2E tests του admin.
 * Τρέχει στη βάση δοκιμών (βλ. playwright.config.ts).
 */
import { getPayload } from 'payload'

import config from '../../src/payload.config.js'

// Ψεύτικος χρήστης ΜΟΝΟ για τη βάση δοκιμών.
export const testUser = {
  email: 'e2e-admin@vardalis.test',
  password: 'e2e-Test-Password-2026!',
}

/** Σβήνει τυχόν παλιό χρήστη δοκιμών και φτιάχνει καινούριο. */
export async function seedTestUser(): Promise<void> {
  const payload = await getPayload({ config })

  await payload.delete({
    collection: 'users',
    where: { email: { equals: testUser.email } },
  })

  await payload.create({
    collection: 'users',
    data: testUser,
  })
}

/** Καθαρισμός μετά τα tests. */
export async function cleanupTestUser(): Promise<void> {
  const payload = await getPayload({ config })

  await payload.delete({
    collection: 'users',
    where: { email: { equals: testUser.email } },
  })
}
