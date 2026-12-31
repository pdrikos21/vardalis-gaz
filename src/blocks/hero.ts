import type { Block } from 'payload'

import { actionsField } from './shared'

/**
 * Hero: η πρώτη ενότητα μιας σελίδας. Ο τίτλος της είναι ο κύριος τίτλος
 * (h1) όταν το block είναι πρώτο στη σελίδα.
 */
export const HeroBlock: Block = {
  slug: 'hero',
  interfaceName: 'HeroBlock',
  labels: { singular: 'Hero (εισαγωγή)', plural: 'Hero (εισαγωγή)' },
  fields: [
    {
      name: 'variant',
      label: 'Παραλλαγή',
      type: 'select',
      defaultValue: 'split',
      required: true,
      options: [
        { label: 'Κείμενο και φωτογραφία', value: 'split' },
        { label: 'Σκούρο, τεχνικό ύφος', value: 'night' },
        { label: 'Μόνο κείμενο', value: 'simple' },
      ],
    },
    {
      name: 'heading',
      label: 'Τίτλος',
      type: 'text',
      required: true,
      maxLength: 90,
      admin: { description: 'Σύντομος και συγκεκριμένος. Έως 90 χαρακτήρες.' },
    },
    {
      name: 'lead',
      label: 'Εισαγωγικό κείμενο',
      type: 'textarea',
      maxLength: 240,
    },
    {
      name: 'image',
      label: 'Φωτογραφία',
      type: 'upload',
      relationTo: 'media',
      admin: {
        condition: (_, siblingData) => siblingData?.variant !== 'simple',
        description: 'Οριζόντια φωτογραφία, ιδανικά 1600x1200 ή μεγαλύτερη.',
      },
    },
    {
      // Κύμα 9.11: άλλη λήψη για το κινητό (art direction). Η οριζόντια
      // φωτογραφία, κομμένη σε στενή οθόνη, συχνά χάνει το θέμα της.
      name: 'mobileImage',
      label: 'Φωτογραφία για κινητό (προαιρετικό)',
      type: 'upload',
      relationTo: 'media',
      admin: {
        condition: (_, siblingData) =>
          siblingData?.variant !== 'simple' && Boolean(siblingData?.image),
        description:
          'Κάθετη λήψη για οθόνες έως 767 px, ιδανικά 1000x1250 (αναλογία 4:5). Αν λείπει, το κινητό δείχνει την κύρια φωτογραφία.',
      },
    },
    actionsField(),
    {
      name: 'showEmergency',
      label: 'Κουμπί "Βλάβες 24/7" (από την Επικοινωνία)',
      type: 'checkbox',
      defaultValue: false,
    },
    {
      name: 'measure',
      label: 'Γραμμή διάστασης (προαιρετικό)',
      type: 'text',
      maxLength: 40,
      admin: { description: 'Μια μέτρηση με νόημα, π.χ. "Από το 1998" ή "24 ώρες, 7 ημέρες".' },
    },
  ],
}
