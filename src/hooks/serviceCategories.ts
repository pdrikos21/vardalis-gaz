/**
 * Κανόνες ακεραιότητας για τις κατηγορίες υπηρεσιών (δέντρο κατηγοριών).
 */
import { APIError, type CollectionBeforeChangeHook, type CollectionBeforeDeleteHook } from 'payload'

/** Το id από μια σχέση, που μπορεί να έρθει ως id ή ως ολόκληρο έγγραφο. */
function relationId(value: unknown): number | string | null {
  if (value === null || value === undefined || value === '') return null
  if (typeof value === 'object' && 'id' in value) return (value as { id: number | string }).id
  return value as number | string
}

/** Μέγιστο βάθος δέντρου: προστασία από ατέρμονο βρόχο σε χαλασμένα δεδομένα. */
const MAX_DEPTH = 20

/**
 * Απαγορεύει κύκλους στο δέντρο κατηγοριών, π.χ. "Α γονέας του Β" και
 * "Β γονέας του Α", ή μια κατηγορία γονέας του εαυτού της. Ένας κύκλος θα
 * έκανε το μενού και τα breadcrumbs του site να "κολλάνε" ατέρμονα.
 */
export const preventCategoryCycles: CollectionBeforeChangeHook = async ({
  data,
  originalDoc,
  req,
}) => {
  const selfId = originalDoc?.id
  let current = relationId(data.parent)
  if (current === null || selfId === undefined) return data

  for (let depth = 0; depth < MAX_DEPTH && current !== null; depth++) {
    if (String(current) === String(selfId)) {
      throw new APIError(
        'Μια κατηγορία δεν μπορεί να είναι υποκατηγορία του εαυτού της ή των υποκατηγοριών της.',
        400,
      )
    }
    const parentDoc = await req.payload.findByID({
      collection: 'service-categories',
      id: current,
      depth: 0,
      overrideAccess: true,
      req,
    })
    current = relationId(parentDoc?.parent)
  }
  return data
}

/**
 * Δεν διαγράφεται κατηγορία που χρησιμοποιείται ακόμα (από υπηρεσίες ή
 * υποκατηγορίες), ώστε να μη μείνουν "ορφανές" υπηρεσίες χωρίς κατηγορία.
 */
export const preventDeletingUsedCategory: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const [services, children] = await Promise.all([
    req.payload.count({
      collection: 'services',
      where: { category: { equals: id } },
      overrideAccess: true,
      req,
    }),
    req.payload.count({
      collection: 'service-categories',
      where: { parent: { equals: id } },
      overrideAccess: true,
      req,
    }),
  ])

  if (services.totalDocs > 0 || children.totalDocs > 0) {
    throw new APIError(
      `Η κατηγορία χρησιμοποιείται από ${services.totalDocs} υπηρεσίες και ${children.totalDocs} υποκατηγορίες. ` +
        'Μετακίνησέ τες σε άλλη κατηγορία πριν τη διαγραφή.',
      400,
    )
  }
}
