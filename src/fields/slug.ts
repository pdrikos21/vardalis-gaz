import type { Field, FieldHook } from 'payload'

import { slugify } from '../lib/slugify'

/**
 * Hook του πεδίου slug: αν ο χρήστης δεν έγραψε slug, φτιάχνεται από το
 * πεδίο-πηγή (π.χ. τον τίτλο). Αν έγραψε, καθαρίζεται ώστε να είναι έγκυρο.
 * Τρέχει ΠΡΙΝ από τον έλεγχο εγκυρότητας (beforeValidate), άρα ο έλεγχος
 * παρακάτω (validateSlug) βλέπει πάντα το τελικό slug.
 */
const formatSlug =
  (sourceField: string): FieldHook =>
  ({ value, data, originalDoc }) => {
    if (typeof value === 'string' && value.trim()) return slugify(value)
    const source = data?.[sourceField] ?? originalDoc?.[sourceField]
    return typeof source === 'string' ? slugify(source) : value
  }

/** Έγκυρο slug: πεζά λατινικά και αριθμοί, με μονές παύλες ανάμεσα. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/**
 * Έλεγχος του slug ΜΕΤΑ το hook. Το πεδίο δεν δηλώνεται "required", ώστε
 * στον κώδικα (και στο API) να μη χρειάζεται να δίνεται: το φτιάχνει το hook.
 * Ο έλεγχος εδώ εξασφαλίζει ότι στο τέλος υπάρχει ΠΑΝΤΑ έγκυρο slug, π.χ. αν
 * ο τίτλος είχε μόνο σύμβολα και δεν βγήκε τίποτα.
 */
export const validateSlug = (value: unknown, reserved: readonly string[] = []): true | string => {
  if (typeof value !== 'string' || !value) {
    return 'Το slug δεν μπορεί να είναι κενό. Γράψε τίτλο με γράμματα ή αριθμούς.'
  }
  if (!SLUG_PATTERN.test(value)) return 'Το slug δέχεται μόνο πεζά λατινικά, αριθμούς και παύλες.'
  return reserved.includes(value)
    ? `Το "${value}" είναι ήδη διεύθυνση του site. Διάλεξε άλλο slug.`
    : true
}

/**
 * Επαναχρησιμοποιήσιμο πεδίο slug για κάθε συλλογή με δικές της σελίδες
 * (υπηρεσίες, έργα κ.λπ.). Μοναδικό: δύο έγγραφα δεν μπορούν να έχουν
 * την ίδια διεύθυνση.
 */
export function slugField(
  sourceField = 'title',
  { reserved = [] }: { reserved?: readonly string[] } = {},
): Field {
  return {
    name: 'slug',
    label: 'Slug (διεύθυνση URL)',
    type: 'text',
    unique: true,
    // reserved: slugs που απαγορεύονται (π.χ. για τις σελίδες, τα "/erga").
    validate: (value: unknown) => validateSlug(value, reserved),
    index: true,
    admin: {
      position: 'sidebar',
      description:
        'Συμπληρώνεται αυτόματα από τον τίτλο (σε λατινικούς χαρακτήρες). Αλλαγή μόνο αν χρειάζεται.',
    },
    hooks: {
      beforeValidate: [formatSlug(sourceField)],
    },
  }
}
