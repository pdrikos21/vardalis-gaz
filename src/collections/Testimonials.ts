import type { CollectionConfig } from 'payload'

import { authenticated } from '../access/authenticated'
import { visibleOrAuthenticated } from '../access/visibleOrAuthenticated'

/**
 * Μαρτυρίες πελατών: τι είπαν οι πελάτες για τη δουλειά.
 *
 * Προσωπικά δεδομένα (GDPR): μόνο όνομα και αρχικό επωνύμου, ΠΟΤΕ πλήρες
 * ονοματεπώνυμο ή διεύθυνση, και μόνο με τη συγκατάθεση του πελάτη. Χωρίς
 * το "Ο πελάτης συμφώνησε" η μαρτυρία δεν μπορεί να εμφανιστεί στο site.
 *
 * Η σειρά ορίζεται με drag-and-drop στη λίστα του admin (orderable).
 *
 * Κύμα 9.14: αστέρια (1-5), πηγή (Google ή απευθείας από τον πελάτη) με
 * σύνδεσμο προς την πρωτότυπη αξιολόγηση, ημερομηνία, σύνδεση με έργο και
 * "προβεβλημένη". Μόνο αυθεντικές αξιολογήσεις, με άδεια δημοσίευσης.
 */
export const Testimonials: CollectionConfig = {
  slug: 'testimonials',
  labels: {
    singular: 'Μαρτυρία',
    plural: 'Μαρτυρίες',
  },
  orderable: true,
  admin: {
    group: 'Περιεχόμενο',
    useAsTitle: 'name',
    defaultColumns: ['name', 'rating', 'source', 'visible', 'updatedAt'],
  },
  access: {
    read: visibleOrAuthenticated,
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'name',
          label: 'Όνομα',
          type: 'text',
          required: true,
          maxLength: 40,
          admin: {
            width: '50%',
            description: 'Μόνο όνομα και αρχικό επωνύμου, π.χ. "Μαρία Κ.".',
          },
        },
        {
          name: 'area',
          label: 'Περιοχή',
          type: 'text',
          maxLength: 40,
          admin: { width: '50%', description: 'Μόνο η περιοχή, π.χ. "Νίκαια".' },
        },
      ],
    },
    {
      name: 'quote',
      label: 'Τι είπε ο πελάτης',
      type: 'textarea',
      required: true,
      maxLength: 500,
      admin: { description: 'Με τα λόγια του πελάτη. Έως 500 χαρακτήρες.' },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'rating',
          label: 'Αστέρια',
          type: 'number',
          min: 1,
          max: 5,
          admin: { width: '25%', step: 1, description: '1 έως 5 (προαιρετικό).' },
        },
        {
          name: 'source',
          label: 'Πηγή',
          type: 'select',
          defaultValue: 'direct',
          options: [
            { label: 'Απευθείας από τον πελάτη', value: 'direct' },
            { label: 'Google', value: 'google' },
          ],
          admin: { width: '35%' },
        },
        {
          name: 'publishedAt',
          label: 'Ημερομηνία',
          type: 'date',
          admin: {
            width: '40%',
            date: { pickerAppearance: 'dayOnly', displayFormat: 'dd/MM/yyyy' },
          },
        },
      ],
    },
    {
      name: 'sourceUrl',
      label: 'Σύνδεσμος προς την πρωτότυπη αξιολόγηση',
      type: 'text',
      admin: {
        condition: (_, siblingData) => siblingData?.source === 'google',
        description: 'Η διεύθυνση της αξιολόγησης στο Google (https://...).',
      },
      validate: (value: unknown) =>
        !value || /^https:\/\/\S+$/.test(String(value)) || 'Χρειάζεται πλήρης διεύθυνση https://',
    },
    {
      name: 'service',
      label: 'Υπηρεσία',
      type: 'relationship',
      relationTo: 'services',
      admin: { description: 'Προαιρετικό: η υπηρεσία που έγινε (σύνδεσμος κάτω από τη μαρτυρία).' },
    },
    {
      name: 'project',
      label: 'Έργο',
      type: 'relationship',
      relationTo: 'projects',
      admin: {
        description: 'Προαιρετικό: το έργο της αξιολόγησης (εμφανίζεται και στη σελίδα του έργου).',
      },
    },
    {
      name: 'featured',
      label: 'Προβεβλημένη',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar', description: 'Μπαίνει πρώτη στις ενότητες αξιολογήσεων.' },
    },
    {
      name: 'consent',
      label: 'Ο πελάτης συμφώνησε να δημοσιευτεί',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar' },
    },
    {
      name: 'visible',
      label: 'Εμφανίζεται στο site',
      type: 'checkbox',
      defaultValue: true,
      index: true,
      admin: { position: 'sidebar' },
      // Χωρίς συγκατάθεση, η μαρτυρία μένει κρυφή (GDPR).
      validate: (value: unknown, { siblingData }: { siblingData: { consent?: boolean } }) =>
        !value || siblingData?.consent
          ? true
          : 'Για να εμφανιστεί, τσέκαρε πρώτα "Ο πελάτης συμφώνησε να δημοσιευτεί".',
    },
  ],
}
