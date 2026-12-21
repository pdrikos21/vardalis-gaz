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
    defaultColumns: ['name', 'area', 'visible', 'updatedAt'],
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
      name: 'service',
      label: 'Υπηρεσία',
      type: 'relationship',
      relationTo: 'services',
      admin: { description: 'Προαιρετικό: η υπηρεσία που έγινε (σύνδεσμος κάτω από τη μαρτυρία).' },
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
