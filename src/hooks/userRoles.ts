/**
 * Hooks που προστατεύουν τους ρόλους των χρηστών.
 */
import { APIError, type CollectionBeforeChangeHook, type CollectionBeforeDeleteHook } from 'payload'

import { DEFAULT_ROLE } from '../lib/roles'

/**
 * Σημαία (στο req.context) που παρακάμπτει τον έλεγχο "τελευταίου διαχειριστή".
 * Τη χρησιμοποιούν ΜΟΝΟ τα tests για να καθαρίζουν τη βάση δοκιμών.
 */
export const SKIP_LAST_ADMIN_GUARD = 'skipLastAdminGuard'

/** Πόσοι διαχειριστές υπάρχουν, εκτός από το έγγραφο με το συγκεκριμένο id. */
async function countOtherAdmins(
  req: Parameters<CollectionBeforeDeleteHook>[0]['req'],
  excludeId: number | string,
): Promise<number> {
  const { totalDocs } = await req.payload.count({
    collection: 'users',
    where: { and: [{ role: { equals: 'admin' } }, { id: { not_equals: excludeId } }] },
    overrideAccess: true,
    req,
  })
  return totalDocs
}

/**
 * Κατά τη ΔΗΜΙΟΥΡΓΙΑ χρήστη:
 *  - ο ΠΡΩΤΟΣ χρήστης του site γίνεται πάντα διαχειριστής (αλλιώς κανείς δεν
 *    θα μπορούσε να διαχειριστεί χρήστες και ρυθμίσεις).
 *  - κάθε επόμενος παίρνει τον ρόλο που όρισε ο διαχειριστής, αλλιώς "Συντάκτης".
 *
 * Κατά την ΑΛΛΑΓΗ χρήστη:
 *  - δεν επιτρέπεται να αφαιρεθεί ο ρόλος από τον τελευταίο διαχειριστή,
 *    ώστε το site να μη μείνει ποτέ χωρίς διαχειριστή (lockout).
 */
export const protectUserRoles: CollectionBeforeChangeHook = async ({
  data,
  operation,
  originalDoc,
  req,
}) => {
  if (operation === 'create') {
    const { totalDocs } = await req.payload.count({
      collection: 'users',
      overrideAccess: true,
      req,
    })
    if (totalDocs === 0) return { ...data, role: 'admin' }
    return { ...data, role: data.role ?? DEFAULT_ROLE }
  }

  const losesAdminRole =
    operation === 'update' &&
    originalDoc?.role === 'admin' &&
    data.role !== undefined &&
    data.role !== 'admin'

  if (losesAdminRole && !req.context?.[SKIP_LAST_ADMIN_GUARD]) {
    if ((await countOtherAdmins(req, originalDoc.id)) === 0) {
      throw new APIError('Δεν γίνεται να αφαιρεθεί ο ρόλος από τον τελευταίο διαχειριστή.', 400)
    }
  }

  return data
}

/** Δεν επιτρέπεται η διαγραφή του τελευταίου διαχειριστή. */
export const preventLastAdminDelete: CollectionBeforeDeleteHook = async ({ id, req }) => {
  if (req.context?.[SKIP_LAST_ADMIN_GUARD]) return

  const doc = await req.payload.findByID({ collection: 'users', id, overrideAccess: true, req })
  if (doc?.role === 'admin' && (await countOtherAdmins(req, id)) === 0) {
    throw new APIError('Δεν γίνεται να διαγραφεί ο τελευταίος διαχειριστής.', 400)
  }
}
