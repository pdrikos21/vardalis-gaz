/**
 * Αυτόματο redirect όταν αλλάζει το slug μιας ΔΗΜΟΣΙΕΥΜΕΝΗΣ σελίδας.
 *
 * Παράδειγμα: η υπηρεσία "/ypiresies/lebites" μετονομάζεται σε
 * "/ypiresies/lebites-aeriou". Το παλιό URL μπορεί να είναι ήδη στη Google ή
 * σε κάποιο μήνυμα, οπότε φτιάχνεται μόνιμο redirect (301) από το παλιό URL
 * προς τη σελίδα. Το redirect δείχνει στο ίδιο το έγγραφο, οπότε ακολουθεί
 * και μελλοντικές αλλαγές του slug.
 *
 * Τα πρόχειρα (drafts) δεν φτιάχνουν redirects: μόνο η δημοσίευση μετράει.
 *
 * Γιατί δύο hooks: όταν δημοσιεύεται ένα πρόχειρο, το Payload δίνει ως
 * "προηγούμενη κατάσταση" το τελευταίο ΠΡΟΧΕΙΡΟ (που έχει ήδη το νέο slug).
 * Γι' αυτό, ΠΡΙΝ από την αποθήκευση διαβάζουμε από τη βάση το slug της
 * σελίδας όπως είναι δημοσιευμένη τώρα, και ΜΕΤΑ φτιάχνουμε το redirect.
 */
import type { CollectionAfterChangeHook, CollectionBeforeChangeHook } from 'payload'

import { isRoutedCollection, pathFor } from '../lib/routes'

/** Κλειδί στο req.context για το slug που ήταν δημοσιευμένο πριν την αλλαγή. */
const contextKey = (collection: string, id: number | string) =>
  `publishedSlugBefore:${collection}:${id}`

/** Δημοσίευση = όχι πρόχειρο (συλλογές χωρίς drafts δεν έχουν _status). */
const isPublishing = (status: unknown) => status !== 'draft'

/** ΠΡΙΝ: θυμάται το δημοσιευμένο slug, αν αυτή η αποθήκευση είναι δημοσίευση. */
export const rememberPublishedSlug: CollectionBeforeChangeHook = async ({
  collection,
  data,
  operation,
  originalDoc,
  req,
}) => {
  if (operation !== 'update' || !originalDoc?.id || !isPublishing(data?._status)) return data

  // draft: false = η σελίδα όπως τη βλέπουν οι επισκέπτες αυτή τη στιγμή.
  const published = await req.payload.findByID({
    collection: collection.slug as 'services',
    id: originalDoc.id,
    draft: false,
    depth: 0,
    overrideAccess: true,
    disableErrors: true,
    req,
  })
  const wasPublished = published && published._status !== 'draft'
  if (wasPublished && typeof published.slug === 'string') {
    req.context[contextKey(collection.slug, originalDoc.id)] = published.slug
  }
  return data
}

/** ΜΕΤΑ: αν το δημοσιευμένο slug άλλαξε, φτιάχνει (ή ενημερώνει) το redirect. */
export const redirectOnSlugChange: CollectionAfterChangeHook = async ({
  collection,
  doc,
  operation,
  req,
}) => {
  const slug = collection.slug
  if (operation !== 'update' || !isRoutedCollection(slug) || !isPublishing(doc?._status)) {
    return doc
  }
  const oldSlug = req.context[contextKey(slug, doc.id)]
  const newSlug: unknown = doc.slug
  if (typeof oldSlug !== 'string' || typeof newSlug !== 'string' || oldSlug === newSlug) return doc

  const from = pathFor(slug, oldSlug)
  const to = {
    type: 'reference' as const,
    reference: { relationTo: slug, value: doc.id },
  }

  // Αν το έγγραφο ξαναπαίρνει ένα παλιό slug, το redirect ΑΠΟ τη νέα του
  // διαδρομή πρέπει να φύγει, αλλιώς η σελίδα θα ανακατεύθυνε στον εαυτό της.
  await req.payload.delete({
    collection: 'redirects',
    where: { from: { equals: pathFor(slug, newSlug) } },
    overrideAccess: true,
    req,
  })

  // Αν υπάρχει ήδη redirect από την παλιά διαδρομή, ενημερώνεται.
  const existing = await req.payload.find({
    collection: 'redirects',
    where: { from: { equals: from } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  })
  const data = { from, to, type: '301' as const, automatic: true }
  if (existing.docs[0]) {
    await req.payload.update({
      collection: 'redirects',
      id: existing.docs[0].id,
      data,
      overrideAccess: true,
      req,
    })
  } else {
    await req.payload.create({ collection: 'redirects', data, overrideAccess: true, req })
  }
  return doc
}
