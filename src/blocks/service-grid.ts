import type { Block } from 'payload'

import { sectionHeadingFields, toneField } from './shared'

/**
 * Πλέγμα υπηρεσιών: όλες, όσες ανήκουν σε μία κατηγορία, ή όσες διαλέξει ο
 * συντάκτης. Δείχνει μόνο δημοσιευμένες υπηρεσίες, με τη σειρά του CMS.
 */
export const ServiceGridBlock: Block = {
  slug: 'serviceGrid',
  interfaceName: 'ServiceGridBlock',
  labels: { singular: 'Πλέγμα υπηρεσιών', plural: 'Πλέγματα υπηρεσιών' },
  fields: [
    ...sectionHeadingFields(),
    {
      name: 'source',
      label: 'Ποιες υπηρεσίες',
      type: 'radio',
      defaultValue: 'all',
      options: [
        { label: 'Όλες', value: 'all' },
        { label: 'Μιας κατηγορίας', value: 'category' },
        { label: 'Επιλεγμένες', value: 'manual' },
      ],
      admin: { layout: 'horizontal' },
    },
    {
      name: 'category',
      label: 'Κατηγορία',
      type: 'relationship',
      relationTo: 'service-categories',
      admin: { condition: (_, siblingData) => siblingData?.source === 'category' },
      validate: (value: unknown, { siblingData }: { siblingData: { source?: string } }) =>
        siblingData?.source !== 'category' || value ? true : 'Διάλεξε κατηγορία.',
    },
    {
      name: 'services',
      label: 'Υπηρεσίες',
      type: 'relationship',
      relationTo: 'services',
      hasMany: true,
      maxRows: 9,
      admin: {
        condition: (_, siblingData) => siblingData?.source === 'manual',
        description: 'Με τη σειρά που θα εμφανιστούν. Έως 9.',
      },
      validate: (value: unknown, { siblingData }: { siblingData: { source?: string } }) =>
        siblingData?.source !== 'manual' || (Array.isArray(value) && value.length > 0)
          ? true
          : 'Διάλεξε τουλάχιστον μία υπηρεσία.',
    },
    {
      name: 'limit',
      label: 'Πόσες το πολύ',
      type: 'number',
      defaultValue: 6,
      min: 1,
      max: 12,
      admin: { condition: (_, siblingData) => siblingData?.source !== 'manual' },
    },
    {
      name: 'showAllLink',
      label: 'Σύνδεσμος "Όλες οι υπηρεσίες"',
      type: 'checkbox',
      defaultValue: true,
    },
    toneField('paper'),
  ],
}
