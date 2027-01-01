import type { Block } from 'payload'

import { sectionHeadingFields, toneField } from './shared'

/**
 * Μαρτυρίες: τι είπαν οι πελάτες, από τη συλλογή "Μαρτυρίες". Όλες (με τη
 * σειρά της συλλογής) ή επιλεγμένες. Μόνο όσες εμφανίζονται στο site.
 */
export const TestimonialsBlock: Block = {
  slug: 'testimonials',
  interfaceName: 'TestimonialsBlock',
  labels: { singular: 'Μαρτυρίες', plural: 'Μαρτυρίες' },
  fields: [
    ...sectionHeadingFields(),
    {
      name: 'source',
      label: 'Ποιες μαρτυρίες',
      type: 'radio',
      defaultValue: 'all',
      options: [
        { label: 'Οι πρώτες της λίστας', value: 'all' },
        { label: 'Οι προβεβλημένες', value: 'featured' },
        { label: 'Επιλεγμένες', value: 'manual' },
      ],
      admin: { layout: 'horizontal' },
    },
    {
      name: 'testimonials',
      label: 'Μαρτυρίες',
      type: 'relationship',
      relationTo: 'testimonials',
      hasMany: true,
      maxRows: 9,
      admin: {
        condition: (_, siblingData) => siblingData?.source === 'manual',
        description: 'Με τη σειρά που θα εμφανιστούν. Έως 9.',
      },
      validate: (value: unknown, { siblingData }: { siblingData: { source?: string } }) =>
        siblingData?.source !== 'manual' || (Array.isArray(value) && value.length > 0)
          ? true
          : 'Διάλεξε τουλάχιστον μία μαρτυρία.',
    },
    {
      name: 'limit',
      label: 'Πόσες το πολύ',
      type: 'number',
      defaultValue: 3,
      min: 1,
      max: 9,
      admin: { condition: (_, siblingData) => siblingData?.source !== 'manual' },
    },
    {
      name: 'showReviewLink',
      label: 'Κουμπί "Αξιολογήστε μας"',
      type: 'checkbox',
      defaultValue: true,
      admin: {
        description:
          'Οδηγεί στη σελίδα αξιολόγησης Google (Επικοινωνία > Στοιχεία εταιρείας). Χωρίς σύνδεσμο εκεί, δεν εμφανίζεται.',
      },
    },
    toneField('paper'),
  ],
}
