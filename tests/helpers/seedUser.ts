/**
 * Δημιουργία/διαγραφή του χρήστη που χρησιμοποιούν τα E2E tests του admin.
 * Τρέχει στη βάση δοκιμών (βλ. playwright.config.ts).
 */
import { getPayload } from 'payload'

import { SKIP_LAST_ADMIN_GUARD } from '../../src/hooks/userRoles.js'
import config from '../../src/payload.config.js'

// Ψεύτικος Διαχειριστής ΜΟΝΟ για τη βάση δοκιμών.
export const testUser = {
  email: 'e2e-admin@vardalis.test',
  password: 'e2e-Test-Password-2026!',
}

/** Σβήνει τυχόν παλιό χρήστη δοκιμών και φτιάχνει καινούριο Διαχειριστή. */
export async function seedTestUser(): Promise<void> {
  const payload = await getPayload({ config })

  await payload.delete({
    collection: 'users',
    where: { email: { equals: testUser.email } },
    context: { [SKIP_LAST_ADMIN_GUARD]: true },
  })

  await payload.create({
    collection: 'users',
    data: { ...testUser, role: 'admin' },
  })
}

/**
 * Καθαρισμός μετά τα tests. Παρακάμπτει τον έλεγχο "τελευταίου διαχειριστή",
 * γιατί σε άδεια βάση δοκιμών ο χρήστης των E2E είναι ο μόνος διαχειριστής.
 */
export async function cleanupTestUser(): Promise<void> {
  const payload = await getPayload({ config })

  await payload.delete({
    collection: 'users',
    where: { email: { equals: testUser.email } },
    context: { [SKIP_LAST_ADMIN_GUARD]: true },
  })
}
