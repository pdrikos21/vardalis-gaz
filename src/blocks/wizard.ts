import type { Block } from 'payload'

import { toneField } from './shared'

/**
 * Ο οδηγός "Τι χρειάζομαι;" μέσα σε μια σελίδα (π.χ. στην αρχική): τίτλος,
 * εισαγωγή και η ΠΡΩΤΗ ερώτηση. Κάθε απάντηση συνεχίζει στη σελίδα του
 * οδηγού (/ti-xreiazomai). Οι ερωτήσεις είναι ίδιες παντού (src/lib/wizard.ts).
 */
export const WizardBlock: Block = {
  slug: 'wizard',
  interfaceName: 'WizardBlock',
  labels: { singular: 'Οδηγός "Τι χρειάζομαι;"', plural: 'Οδηγοί "Τι χρειάζομαι;"' },
  fields: [
    {
      name: 'title',
      label: 'Τίτλος ενότητας',
      type: 'text',
      required: true,
      maxLength: 80,
      defaultValue: 'Δεν ξέρετε τι χρειάζεστε;',
    },
    {
      name: 'intro',
      label: 'Εισαγωγή',
      type: 'textarea',
      maxLength: 240,
      defaultValue:
        'Απαντήστε σε δύο ή τρεις απλές ερωτήσεις και θα σας πούμε ποια υπηρεσία σας ταιριάζει.',
    },
    toneField('white', { night: false }),
  ],
}
