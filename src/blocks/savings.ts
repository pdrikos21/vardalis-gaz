import type { Block } from 'payload'

import { toneField } from './shared'

/**
 * Ο υπολογιστής εξοικονόμησης (πετρέλαιο -> φυσικό αέριο) μέσα σε μια
 * σελίδα, π.χ. στην αρχική ή στην υπηρεσία "Μετατροπή σε φυσικό αέριο".
 * Οι τιμές είναι ίδιες παντού: Ρυθμίσεις > Υπολογιστής εξοικονόμησης.
 */
export const SavingsBlock: Block = {
  slug: 'savings',
  interfaceName: 'SavingsBlock',
  labels: { singular: 'Υπολογιστής εξοικονόμησης', plural: 'Υπολογιστές εξοικονόμησης' },
  fields: [
    {
      name: 'title',
      label: 'Τίτλος ενότητας',
      type: 'text',
      required: true,
      maxLength: 80,
      defaultValue: 'Πόσα θα γλιτώνατε με φυσικό αέριο;',
    },
    {
      name: 'intro',
      label: 'Εισαγωγή',
      type: 'textarea',
      maxLength: 240,
      defaultValue:
        'Βάλτε πόσο πετρέλαιο καίτε, πόσα πληρώνετε ή τα τετραγωνικά του σπιτιού σας. Ο υπολογισμός αλλάζει μπροστά σας.',
    },
    {
      name: 'service',
      label: 'Υπηρεσία για την προσφορά',
      type: 'relationship',
      relationTo: 'services',
      admin: {
        description:
          'Προαιρετικό: η υπηρεσία που προεπιλέγεται στη φόρμα όταν ο επισκέπτης πατήσει "Ζητήστε προσφορά" (π.χ. Μετατροπή σε φυσικό αέριο).',
      },
    },
    toneField('white', { night: false }),
  ],
}
