/**
 * Κοινά πεδία των blocks του Page Builder.
 *
 * Τα blocks είναι "σχεδιαστικά ελεγμένα": ο συντάκτης διαλέγει ΜΟΝΟ από
 * έτοιμες, δοκιμασμένες επιλογές (φόντο, παραλλαγή, πλήθος στοιχείων) και
 * τα κείμενα έχουν όριο χαρακτήρων. Έτσι καμία σελίδα δεν "σπάει" στο κινητό,
 * όσο κι αν αλλάξει το περιεχόμενο.
 */
import type { Field } from 'payload'

import { linkFields } from '../fields/link'

/**
 * Το φόντο μιας ενότητας: ίδιες επιλογές με το design system (Section).
 * Με night: false, μόνο ανοιχτά φόντα (π.χ. για φόρμες και τον οδηγό, που
 * είναι σχεδιασμένα για ανοιχτό φόντο).
 */
export function toneField(
  defaultValue: 'paper' | 'white' | 'night' = 'paper',
  { night = true }: { night?: boolean } = {},
): Field {
  return {
    name: 'tone',
    label: 'Φόντο',
    type: 'select',
    defaultValue,
    required: true,
    options: [
      { label: 'Ανοιχτό (χαρτί)', value: 'paper' },
      { label: 'Λευκό', value: 'white' },
      ...(night ? [{ label: 'Σκούρο (νύχτα)', value: 'night' }] : []),
    ],
    admin: { width: '50%' },
  }
}

/** Τίτλος και εισαγωγή ενότητας (προαιρετικά). */
export function sectionHeadingFields({ titleRequired = false } = {}): Field[] {
  return [
    {
      name: 'title',
      label: 'Τίτλος ενότητας',
      type: 'text',
      required: titleRequired,
      maxLength: 80,
    },
    {
      name: 'intro',
      label: 'Εισαγωγή',
      type: 'textarea',
      maxLength: 240,
      admin: { description: 'Μία με δύο προτάσεις κάτω από τον τίτλο. Έως 240 χαρακτήρες.' },
    },
  ]
}

/**
 * Κουμπιά ενέργειας (έως 2): κείμενο, προορισμός και εμφάνιση. Το πρώτο
 * κουμπί είναι συνήθως το κύριο ("Ζητήστε προσφορά"), το δεύτερο δευτερεύον.
 */
export function actionsField({ maxRows = 2 }: { maxRows?: number } = {}): Field {
  return {
    name: 'actions',
    label: 'Κουμπιά',
    type: 'array',
    maxRows,
    labels: { singular: 'Κουμπί', plural: 'Κουμπιά' },
    fields: [
      ...linkFields(),
      {
        name: 'appearance',
        label: 'Εμφάνιση',
        type: 'select',
        defaultValue: 'primary',
        required: true,
        options: [
          { label: 'Κύριο (γεμάτο)', value: 'primary' },
          { label: 'Δευτερεύον (περίγραμμα)', value: 'secondary' },
        ],
      },
    ],
  }
}
