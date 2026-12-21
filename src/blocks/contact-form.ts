import type { Block } from 'payload'

import { INQUIRY_KIND_LABELS, INQUIRY_KINDS } from '../lib/inquiry'
import { toneField } from './shared'

/**
 * Η φόρμα επικοινωνίας μέσα σε μια σελίδα (π.χ. στο τέλος μιας σελίδας
 * προσφοράς). Ίδια φόρμα με το /epikoinonia: ίδιοι έλεγχοι, ίδια
 * προστασία από spam, τα αιτήματα πάνε στο ίδιο σημείο του CMS.
 */
export const ContactFormBlock: Block = {
  slug: 'contactForm',
  interfaceName: 'ContactFormBlock',
  labels: { singular: 'Φόρμα επικοινωνίας', plural: 'Φόρμες επικοινωνίας' },
  fields: [
    {
      name: 'title',
      label: 'Τίτλος ενότητας',
      type: 'text',
      required: true,
      maxLength: 80,
      defaultValue: 'Στείλτε μας μήνυμα',
    },
    {
      name: 'intro',
      label: 'Εισαγωγή',
      type: 'textarea',
      maxLength: 240,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'kind',
          label: 'Προεπιλεγμένο είδος',
          type: 'select',
          required: true,
          defaultValue: 'quote',
          options: INQUIRY_KINDS.map((value) => ({ label: INQUIRY_KIND_LABELS[value], value })),
          admin: { width: '50%' },
        },
        toneField('paper', { night: false }),
      ],
    },
  ],
}
