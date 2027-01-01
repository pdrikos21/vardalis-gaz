import type { Block } from 'payload'

import { sectionHeadingFields, toneField } from './shared'

/**
 * Αριθμοί (π.χ. "25+ χρόνια", "600 εγκαταστάσεις"). Κάθε αριθμός "μετριέται"
 * με τη γραμμή διάστασης της ταυτότητας, που σχεδιάζεται όταν φτάνει στην
 * οθόνη ο επισκέπτης.
 *
 * Κύμα 9.14: κάθε αριθμός μπορεί να βγαίνει ΑΥΤΟΜΑΤΑ (πηγή): τα χρόνια από
 * το έτος ίδρυσης (Επικοινωνία > Στοιχεία εταιρείας), τα έργα, οι υπηρεσίες
 * και οι συνεργαζόμενες εταιρείες από το CMS. Έτσι μένουν πάντα σωστοί.
 */
export const STAT_SOURCES = [
  { label: 'Δική μου τιμή', value: 'manual' },
  { label: 'Χρόνια εμπειρίας (από το έτος ίδρυσης)', value: 'years' },
  { label: 'Ολοκληρωμένα έργα (δημοσιευμένα)', value: 'projects' },
  { label: 'Υπηρεσίες (δημοσιευμένες)', value: 'services' },
  { label: 'Συνεργαζόμενες εταιρείες (προμηθευτές)', value: 'suppliers' },
] as const
export const StatsBlock: Block = {
  slug: 'stats',
  interfaceName: 'StatsBlock',
  labels: { singular: 'Αριθμοί', plural: 'Αριθμοί' },
  fields: [
    ...sectionHeadingFields(),
    {
      name: 'items',
      label: 'Αριθμοί',
      type: 'array',
      minRows: 2,
      maxRows: 4,
      required: true,
      labels: { singular: 'Αριθμός', plural: 'Αριθμοί' },
      fields: [
        {
          name: 'source',
          label: 'Από πού βγαίνει',
          type: 'select',
          defaultValue: 'manual',
          options: [...STAT_SOURCES],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'value',
              label: 'Τιμή',
              type: 'number',
              min: 0,
              max: 999999,
              // Χρειάζεται μόνο για "Δική μου τιμή". Οι αυτόματοι αριθμοί
              // υπολογίζονται κάθε φορά.
              validate: (value: unknown, { siblingData }: { siblingData: { source?: string } }) =>
                (siblingData?.source ?? 'manual') !== 'manual' ||
                typeof value === 'number' ||
                'Συμπληρώστε την τιμή (ή διαλέξτε αυτόματη πηγή).',
              admin: {
                width: '40%',
                condition: (_, siblingData) => (siblingData?.source ?? 'manual') === 'manual',
              },
            },
            {
              name: 'suffix',
              label: 'Μετά τον αριθμό',
              type: 'text',
              maxLength: 4,
              admin: { width: '20%', description: 'π.χ. +, %' },
            },
            {
              name: 'label',
              label: 'Τι μετράει',
              type: 'text',
              required: true,
              maxLength: 40,
              admin: { width: '40%', description: 'π.χ. "χρόνια εμπειρίας"' },
            },
          ],
        },
      ],
    },
    toneField('white'),
  ],
}
