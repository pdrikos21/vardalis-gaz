import type { Block } from 'payload'

import { sectionHeadingFields, toneField } from './shared'

/**
 * Έργα: κάρτες από το portfolio. Τα πιο πρόσφατα, όσα έχουν "Προβολή στην
 * αρχική σελίδα", ή όσα διαλέξει ο συντάκτης. Μόνο δημοσιευμένα έργα.
 */
export const ProjectGridBlock: Block = {
  slug: 'projectGrid',
  interfaceName: 'ProjectGridBlock',
  labels: { singular: 'Έργα', plural: 'Έργα' },
  fields: [
    ...sectionHeadingFields(),
    {
      name: 'source',
      label: 'Ποια έργα',
      type: 'radio',
      defaultValue: 'latest',
      options: [
        { label: 'Τα πιο πρόσφατα', value: 'latest' },
        { label: 'Όσα έχουν "Προβολή στην αρχική"', value: 'featured' },
        { label: 'Επιλεγμένα', value: 'manual' },
      ],
      admin: { layout: 'horizontal' },
    },
    {
      name: 'projects',
      label: 'Έργα',
      type: 'relationship',
      relationTo: 'projects',
      hasMany: true,
      maxRows: 6,
      admin: {
        condition: (_, siblingData) => siblingData?.source === 'manual',
        description: 'Με τη σειρά που θα εμφανιστούν. Έως 6.',
      },
      validate: (value: unknown, { siblingData }: { siblingData: { source?: string } }) =>
        siblingData?.source !== 'manual' || (Array.isArray(value) && value.length > 0)
          ? true
          : 'Διάλεξε τουλάχιστον ένα έργο.',
    },
    {
      name: 'limit',
      label: 'Πόσα το πολύ',
      type: 'number',
      defaultValue: 3,
      min: 1,
      max: 9,
      admin: { condition: (_, siblingData) => siblingData?.source !== 'manual' },
    },
    {
      name: 'showAllLink',
      label: 'Σύνδεσμος "Όλα τα έργα"',
      type: 'checkbox',
      defaultValue: true,
    },
    toneField('paper'),
  ],
}
