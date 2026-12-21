import type { Block } from 'payload'

import { toneField } from './shared'

/**
 * Πριν και μετά: σύγκριση με slider από ένα έργο του portfolio. Οι
 * φωτογραφίες έρχονται από το ίδιο το έργο (πεδίο "Πριν / Μετά"), ώστε να
 * υπάρχουν σε ένα μόνο σημείο. Αν το έργο γίνει πρόχειρο, το block δεν
 * εμφανίζεται.
 */
export const BeforeAfterBlock: Block = {
  slug: 'beforeAfter',
  interfaceName: 'BeforeAfterBlock',
  labels: { singular: 'Πριν και μετά', plural: 'Πριν και μετά' },
  fields: [
    { name: 'title', label: 'Τίτλος ενότητας', type: 'text', maxLength: 80 },
    {
      name: 'intro',
      label: 'Εισαγωγή',
      type: 'textarea',
      maxLength: 240,
      admin: { description: 'Μία με δύο προτάσεις κάτω από τον τίτλο. Έως 240 χαρακτήρες.' },
    },
    {
      name: 'project',
      label: 'Έργο',
      type: 'relationship',
      relationTo: 'projects',
      required: true,
      // Μόνο έργα που έχουν φωτογραφίες "Πριν / Μετά".
      filterOptions: { 'beforeAfter.before': { exists: true } },
      admin: { description: 'Μόνο έργα με συμπληρωμένες φωτογραφίες "Πριν / Μετά".' },
    },
    toneField('white'),
  ],
}
