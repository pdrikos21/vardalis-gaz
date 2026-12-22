/**
 * Hooks του CMS που ανανεώνουν την cache του site (lib/content-cache.ts)
 * μετά από κάθε αποθήκευση ή διαγραφή, ώστε η αλλαγή να φαίνεται ΑΜΕΣΩΣ.
 * Μπαίνουν σε όλες τις συλλογές περιεχομένου με το withContentCache (στο
 * payload.config.ts) και στα globals "Νομικά κείμενα" και "Υπολογιστής εξοικονόμησης".
 *
 * Εκτός Next.js (π.χ. Payload CLI, integration tests, E2E tests) δεν υπάρχει
 * cache και το revalidateTag πετά σφάλμα: τότε απλώς δεν κάνει τίποτα.
 */
import { revalidateTag } from 'next/cache'
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionConfig,
  GlobalAfterChangeHook,
  PayloadRequest,
} from 'payload'

import { tagsToExpire } from '../lib/content-cache'

function expire(source: string, req: PayloadRequest): void {
  for (const tag of tagsToExpire(source)) {
    try {
      // expire: 0 = η επόμενη επίσκεψη διαβάζει ΑΜΕΣΩΣ τα νέα δεδομένα.
      revalidateTag(tag, { expire: 0 })
    } catch {
      req.payload.logger.debug(`[content-cache] Εκτός Next.js: καμία cache για το ${tag}.`)
    }
  }
}

export const revalidateContentAfterChange: CollectionAfterChangeHook = ({
  collection,
  doc,
  req,
}) => {
  expire(collection.slug, req)
  return doc
}

export const revalidateContentAfterDelete: CollectionAfterDeleteHook = ({
  collection,
  doc,
  req,
}) => {
  expire(collection.slug, req)
  return doc
}

export const revalidateLegal: GlobalAfterChangeHook = ({ doc, req }) => {
  expire('legal', req)
  return doc
}

export const revalidateSavings: GlobalAfterChangeHook = ({ doc, req }) => {
  expire('savings', req)
  return doc
}

/** Προσθέτει τα hooks ανανέωσης σε συλλογές, χωρίς να πειράξει τα δικά τους. */
export function withContentCache(collections: CollectionConfig[]): CollectionConfig[] {
  return collections.map((collection) => ({
    ...collection,
    hooks: {
      ...collection.hooks,
      afterChange: [...(collection.hooks?.afterChange ?? []), revalidateContentAfterChange],
      afterDelete: [...(collection.hooks?.afterDelete ?? []), revalidateContentAfterDelete],
    },
  }))
}
