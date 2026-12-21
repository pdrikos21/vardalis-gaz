import type { Block } from 'payload'

import { sectionHeadingFields, toneField } from './shared'

/**
 * Αριθμοί (π.χ. "25+ χρόνια", "600 εγκαταστάσεις"). Κάθε αριθμός "μετριέται"
 * με τη γραμμή διάστασης της ταυτότητας, που σχεδιάζεται όταν φτάνει στην
 * οθόνη ο επισκέπτης.
 */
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
          type: 'row',
          fields: [
            {
              name: 'value',
              label: 'Τιμή',
              type: 'number',
              required: true,
              min: 0,
              max: 999999,
              admin: { width: '40%' },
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
