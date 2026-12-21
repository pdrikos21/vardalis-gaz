import type { Block } from 'payload'

import { toneField } from './shared'

/** Κείμενο: ελεύθερο κείμενο από τον editor, σε άνετο πλάτος ανάγνωσης. */
export const ContentBlock: Block = {
  slug: 'content',
  interfaceName: 'ContentBlock',
  labels: { singular: 'Κείμενο', plural: 'Κείμενα' },
  fields: [
    { name: 'title', label: 'Τίτλος ενότητας', type: 'text', maxLength: 80 },
    { name: 'content', label: 'Κείμενο', type: 'richText', required: true },
    toneField('paper'),
  ],
}
