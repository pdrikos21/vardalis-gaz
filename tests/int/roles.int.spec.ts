/**
 * Tests για τους ρόλους χρηστών (Διαχειριστής / Συντάκτης), με πραγματικό
 * Payload πάνω στη βάση δοκιμών.
 *
 * overrideAccess: false + user = "τρέξε σαν να έκανε το αίτημα αυτός ο χρήστης",
 * ώστε να ελέγχονται οι κανόνες πρόσβασης και τα hooks όπως στην πράξη.
 */
import { getPayload, type Payload } from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { SKIP_LAST_ADMIN_GUARD } from '@/hooks/userRoles'
import { isAdminUser } from '@/lib/roles'
import type { User } from '@/payload-types'
import config from '@/payload.config'

let payload: Payload
let firstAdmin: User
let editor: User

const password = 'Roles-Test-Password-2026!'

/** Σβήνει όλους τους χρήστες της βάσης δοκιμών (παρακάμπτοντας τους ελέγχους). */
async function deleteAllUsers() {
  await payload.delete({
    collection: 'users',
    where: { id: { exists: true } },
    overrideAccess: true,
    context: { [SKIP_LAST_ADMIN_GUARD]: true },
  })
}

describe('isAdminUser', () => {
  it('αναγνωρίζει μόνο τον ρόλο admin', () => {
    expect(isAdminUser({ role: 'admin' })).toBe(true)
    expect(isAdminUser({ role: 'editor' })).toBe(false)
    expect(isAdminUser({ role: null })).toBe(false)
    expect(isAdminUser(null)).toBe(false)
  })
})

describe('Ρόλοι χρηστών', () => {
  beforeAll(async () => {
    payload = await getPayload({ config: await config })
    // Ξεκινάμε από άδεια συλλογή χρηστών, όπως ένα καινούριο site.
    await deleteAllUsers()
  })

  it('ο ΠΡΩΤΟΣ χρήστης γίνεται Διαχειριστής, ακόμα κι αν ζητηθεί άλλος ρόλος', async () => {
    firstAdmin = await payload.create({
      collection: 'users',
      data: { email: 'first-admin@vardalis.test', password, role: 'editor' },
    })
    expect(firstAdmin.role).toBe('admin')
  })

  it('κάθε επόμενος χρήστης χωρίς ρόλο γίνεται Συντάκτης', async () => {
    editor = await payload.create({
      collection: 'users',
      data: { email: 'editor@vardalis.test', password },
    })
    expect(editor.role).toBe('editor')
  })

  it('ο Συντάκτης βλέπει ΜΟΝΟ τον εαυτό του', async () => {
    const result = await payload.find({ collection: 'users', overrideAccess: false, user: editor })
    expect(result.docs.map((u) => u.email)).toEqual(['editor@vardalis.test'])
  })

  it('ο Διαχειριστής βλέπει όλους τους χρήστες', async () => {
    const result = await payload.find({
      collection: 'users',
      overrideAccess: false,
      user: firstAdmin,
    })
    expect(result.totalDocs).toBe(2)
  })

  it('ο Συντάκτης ΔΕΝ μπορεί να κάνει τον εαυτό του Διαχειριστή', async () => {
    const updated = await payload.update({
      collection: 'users',
      id: editor.id,
      data: { role: 'admin', name: 'Νέο όνομα' },
      overrideAccess: false,
      user: editor,
    })
    // Το όνομα αλλάζει (δικό του προφίλ), ο ρόλος όχι.
    expect(updated.name).toBe('Νέο όνομα')
    expect(updated.role).toBe('editor')
  })

  it('ο Συντάκτης ΔΕΝ μπορεί να φτιάξει χρήστες', async () => {
    await expect(
      payload.create({
        collection: 'users',
        data: { email: 'blocked@vardalis.test', password },
        overrideAccess: false,
        user: editor,
      }),
    ).rejects.toThrow()
  })

  it('ο Συντάκτης ΔΕΝ μπορεί να αλλάξει άλλον χρήστη', async () => {
    await expect(
      payload.update({
        collection: 'users',
        id: firstAdmin.id,
        data: { name: 'Hacked' },
        overrideAccess: false,
        user: editor,
      }),
    ).rejects.toThrow()
  })

  it('ΔΕΝ αφαιρείται ο ρόλος από τον τελευταίο Διαχειριστή', async () => {
    await expect(
      payload.update({
        collection: 'users',
        id: firstAdmin.id,
        data: { role: 'editor' },
        overrideAccess: false,
        user: firstAdmin,
      }),
    ).rejects.toThrow(/τελευταίο διαχειριστή/)
  })

  it('ΔΕΝ διαγράφεται ο τελευταίος Διαχειριστής', async () => {
    await expect(
      payload.delete({
        collection: 'users',
        id: firstAdmin.id,
        overrideAccess: false,
        user: firstAdmin,
      }),
    ).rejects.toThrow(/τελευταίος διαχειριστής/)
  })

  it('ο Διαχειριστής φτιάχνει δεύτερο Διαχειριστή, και τότε ο πρώτος μπορεί να γίνει Συντάκτης', async () => {
    const second = await payload.create({
      collection: 'users',
      data: { email: 'second-admin@vardalis.test', password, role: 'admin' },
      overrideAccess: false,
      user: firstAdmin,
    })
    expect(second.role).toBe('admin')

    const demoted = await payload.update({
      collection: 'users',
      id: firstAdmin.id,
      data: { role: 'editor' },
      overrideAccess: false,
      user: second,
    })
    expect(demoted.role).toBe('editor')
  })
})
