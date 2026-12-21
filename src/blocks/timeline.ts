import type { Block } from 'payload'

import { sectionHeadingFields, toneField } from './shared'

/**
 * Χρονολόγιο: η ιστορία της εταιρείας σε σταθμούς (έτος, τίτλος, κείμενο),
 * με τη σειρά που τους βάζει ο συντάκτης.
 */
export const TimelineBlock: Block = {
  slug: 'timeline',
  interfaceName: 'TimelineBlock',
  labels: { singular: 'Χρονολόγιο', plural: 'Χρονολόγια' },
  fields: [
    ...sectionHeadingFields(),
    {
      name: 'items',
      label: 'Σταθμοί',
      type: 'array',
      minRows: 2,
      maxRows: 12,
      required: true,
      labels: { singular: 'Σταθμός', plural: 'Σταθμοί' },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'year',
              label: 'Έτος',
              type: 'text',
              required: true,
              maxLength: 12,
              admin: { width: '25%', description: 'π.χ. 1998 ή 2010-2015' },
            },
            {
              name: 'title',
              label: 'Τίτλος',
              type: 'text',
              required: true,
              maxLength: 80,
              admin: { width: '75%' },
            },
          ],
        },
        { name: 'text', label: 'Κείμενο', type: 'textarea', maxLength: 240 },
      ],
    },
    toneField('white'),
  ],
}
