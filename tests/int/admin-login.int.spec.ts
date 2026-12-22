/**
 * Tests για την προστασία του login του admin (κύμα 7.3):
 *  - κανόνες κωδικού (μήκος, είδη χαρακτήρων, συνηθισμένοι, email),
 *  - ένας αδύναμος κωδικός ΔΕΝ αποθηκεύεται, ούτε σε νέο χρήστη ούτε σε
 *    αλλαγή κωδικού,
 *  - το ίδιο μήνυμα για άγνωστο email και λάθος κωδικό,
 *  - μετά από 5 λάθος κωδικούς ο λογαριασμός κλειδώνει: ούτε ο σωστός
 *    κωδικός δεν περνά, μέχρι να περάσουν 15 λεπτά.
 */
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { checkPassword, PASSWORD_MIN_LENGTH } from '@/lib/password-policy'
import config from '@/payload.config'

describe('Κανόνες κωδικού', () => {
  it('δέχεται έναν ισχυρό κωδικό (και με ελληνικά)', () => {
    expect(checkPassword('Lebhtas-Nikaia-2026')).toBe(true)
    expect(checkPassword('Καλοριφέρ-και-σόμπα-7')).toBe(true)
    expect(PASSWORD_MIN_LENGTH).toBe(12)
  })

  it('απορρίπτει μικρό, μονότονο, συνηθισμένο ή με το email', () => {
    expect(checkPassword('Ab1!short')).toMatch(/12 χαρακτήρες/)
    expect(checkPassword('onlylowercaseletters')).toMatch(/3 από τα 4/)
    expect(checkPassword('MyPassword-2026!')).toMatch(/συνηθισμένο/)
    expect(checkPassword('Vardalis-Gaz-2026!')).toMatch(/συνηθισμένο/)
    expect(checkPassword('Nikos-Papas-2026!', 'nikos@vardalis.test')).toMatch(/email/)
  })
})

describe('Login του admin (πραγματικό Payload)', () => {
  let payload: Payload
  const email = 'kleidoma-e2e@vardalis.test'
  const password = 'Sosto-Kleidi-2026!'

  const cleanup = () => payload.delete({ collection: 'users', where: { email: { equals: email } } })

  /** Το μήνυμα κάτω από το πεδίο του κωδικού, αν η αποθήκευση απέτυχε. */
  const fieldError = (attempt: Promise<unknown>) =>
    attempt.then(
      () => 'αποθηκεύτηκε',
      (error: { data?: { errors?: Array<{ path: string; message: string }> } }) =>
        error.data?.errors?.find((item) => item.path === 'password')?.message ?? String(error),
    )

  beforeAll(async () => {
    payload = await getPayload({ config })
    await cleanup()
  })

  afterAll(cleanup)

  it('αδύναμος κωδικός: δεν αποθηκεύεται, με μήνυμα στο πεδίο', async () => {
    expect(
      await fieldError(
        payload.create({ collection: 'users', data: { email, password: '123456789' } }),
      ),
    ).toMatch(/12 χαρακτήρες/)

    const user = await payload.create({ collection: 'users', data: { email, password } })
    expect(
      await fieldError(
        payload.update({ collection: 'users', id: user.id, data: { password: 'qwerty-Qwerty-1' } }),
      ),
    ).toMatch(/συνηθισμένο/)
    // Αλλαγή χωρίς νέο κωδικό: κανένας έλεγχος κωδικού.
    await payload.update({ collection: 'users', id: user.id, data: { name: 'Δοκιμή' } })
  })

  it('το ίδιο μήνυμα για άγνωστο email και για λάθος κωδικό', async () => {
    const message = async (data: { email: string; password: string }) =>
      payload.login({ collection: 'users', data }).catch((error: Error) => error.message)
    const unknown = await message({ email: 'den-yparxei@vardalis.test', password })
    const wrong = await message({ email, password: 'Lathos-Kleidi-2026!' })
    expect(unknown).toBe(wrong)
  })

  it('μετά από 5 λάθος κωδικούς: κλειδωμένος, ούτε με τον σωστό', async () => {
    // Από την αρχή (το προηγούμενο test έκανε μία λάθος προσπάθεια).
    const [user] = (
      await payload.find({ collection: 'users', where: { email: { equals: email } } })
    ).docs
    await payload.update({
      collection: 'users',
      id: user!.id,
      data: { loginAttempts: 0, lockUntil: null },
    })

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await expect(
        payload.login({ collection: 'users', data: { email, password: 'Lathos-Kleidi-2026!' } }),
      ).rejects.toThrow()
    }
    await expect(payload.login({ collection: 'users', data: { email, password } })).rejects.toThrow(
      /locked/i,
    )

    const locked = await payload.findByID({
      collection: 'users',
      id: user!.id,
      showHiddenFields: true,
    })
    const minutes = (new Date(locked.lockUntil!).getTime() - Date.now()) / 60_000
    expect(minutes).toBeGreaterThan(14)
    expect(minutes).toBeLessThanOrEqual(15)
  })
})
