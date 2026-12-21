import type { Block } from 'payload'

import { actionsField, toneField } from './shared'

/** Πρόσκληση σε ενέργεια: τίτλος, κείμενο, κουμπιά και (προαιρετικά) τηλέφωνο. */
export const CallToActionBlock: Block = {
  slug: 'cta',
  interfaceName: 'CallToActionBlock',
  labels: { singular: 'Πρόσκληση (CTA)', plural: 'Προσκλήσεις (CTA)' },
  fields: [
    { name: 'heading', label: 'Τίτλος', type: 'text', required: true, maxLength: 80 },
    { name: 'text', label: 'Κείμενο', type: 'textarea', maxLength: 240 },
    actionsField(),
    {
      name: 'showPhone',
      label: 'Κουμπί κλήσης με το κύριο τηλέφωνο',
      type: 'checkbox',
      defaultValue: true,
    },
    toneField('night'),
  ],
}
