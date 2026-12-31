import type { Block } from 'payload'

import { sectionHeadingFields, toneField } from './shared'

/**
 * Τα εικονίδια που διαλέγει ο συντάκτης για μια κάρτα κατηγορίας. Είναι
 * ονόματα του components/ui/Icon.tsx (τα ίδια σχέδια σε όλο το site).
 */
export const CATEGORY_CARD_ICONS = [
  { label: 'Φλόγα (φυσικό αέριο)', value: 'flame' },
  { label: 'Καλοριφέρ (θέρμανση)', value: 'radiator' },
  { label: 'Νιφάδα (κλιματισμός)', value: 'snowflake' },
  { label: 'Βρύση (υδραυλικά)', value: 'faucet' },
  { label: 'Λέβητας', value: 'boiler' },
  { label: 'Σωλήνας (δίκτυα)', value: 'pipe' },
  { label: 'Κλειδί (συντήρηση)', value: 'wrench' },
  { label: 'Ασπίδα (ασφάλεια)', value: 'shield' },
] as const

/**
 * "Τι χρειάζεστε;" (κύμα 9.12): έως 4 μεγάλες κάρτες, μία για κάθε κύρια
 * κατηγορία υπηρεσιών, με εικονίδιο. Ο τίτλος, η περιγραφή και ο σύνδεσμος
 * έρχονται από την ίδια την κατηγορία (ένα σημείο αλήθειας), οπότε ο
 * συντάκτης διαλέγει μόνο κατηγορία και εικονίδιο. Κατηγορία που σβήστηκε
 * απλώς δεν εμφανίζεται. Χωρίς καμία κάρτα, η ενότητα δεν εμφανίζεται.
 */
export const CategoryCardsBlock: Block = {
  slug: 'categoryCards',
  interfaceName: 'CategoryCardsBlock',
  labels: { singular: 'Κάρτες κατηγοριών', plural: 'Κάρτες κατηγοριών' },
  fields: [
    ...sectionHeadingFields(),
    {
      name: 'items',
      label: 'Κάρτες',
      type: 'array',
      minRows: 2,
      maxRows: 4,
      required: true,
      labels: { singular: 'Κάρτα', plural: 'Κάρτες' },
      admin: { description: 'Από 2 έως 4 κάρτες, με τη σειρά που θα εμφανιστούν.' },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'category',
              label: 'Κατηγορία',
              type: 'relationship',
              relationTo: 'service-categories',
              required: true,
              admin: { width: '60%' },
            },
            {
              name: 'icon',
              label: 'Εικονίδιο',
              type: 'select',
              required: true,
              defaultValue: 'flame',
              options: [...CATEGORY_CARD_ICONS],
              admin: { width: '40%' },
            },
          ],
        },
      ],
    },
    toneField('white'),
  ],
}
