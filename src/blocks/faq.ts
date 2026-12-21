import type { Block } from 'payload'

import { sectionHeadingFields, toneField } from './shared'

/**
 * Συχνές ερωτήσεις: ερωτήσεις που ανοίγουν με ένα πάτημα. Δίνονται και
 * στη Google ως δομημένα δεδομένα (FAQPage).
 */
export const FaqBlock: Block = {
  slug: 'faq',
  interfaceName: 'FaqBlock',
  labels: { singular: 'Συχνές ερωτήσεις', plural: 'Συχνές ερωτήσεις' },
  fields: [
    ...sectionHeadingFields(),
    {
      name: 'items',
      label: 'Ερωτήσεις',
      type: 'array',
      minRows: 1,
      maxRows: 20,
      required: true,
      labels: { singular: 'Ερώτηση', plural: 'Ερωτήσεις' },
      admin: { initCollapsed: true },
      fields: [
        {
          name: 'question',
          label: 'Ερώτηση',
          type: 'text',
          required: true,
          maxLength: 160,
        },
        {
          name: 'answer',
          label: 'Απάντηση',
          type: 'textarea',
          required: true,
          maxLength: 1200,
          admin: { description: 'Κενή γραμμή ανάμεσα = νέα παράγραφος. Έως 1200 χαρακτήρες.' },
        },
      ],
    },
    toneField('paper'),
  ],
}
