import type { CollectionConfig } from 'payload'

import { anyone } from '../access/anyone'
import { authenticated } from '../access/authenticated'
import { slugField } from '../fields/slug'

/**
 * Υπηρεσίες της εταιρείας (π.χ. "Εγκατάσταση φυσικού αερίου").
 * Κάθε υπηρεσία ανήκει σε μία κατηγορία και έχει δική της σελίδα (slug).
 * Η σειρά εμφάνισης ορίζεται με drag-and-drop στη λίστα του admin.
 */
export const Services: CollectionConfig = {
  slug: 'services',
  labels: {
    singular: 'Υπηρεσία',
    plural: 'Υπηρεσίες',
  },
  orderable: true,
  admin: {
    group: 'Περιεχόμενο',
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', 'updatedAt'],
  },
  access: {
    read: anyone,
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  fields: [
    {
      name: 'title',
      label: 'Τίτλος',
      type: 'text',
      required: true,
    },
    slugField('title'),
    {
      name: 'category',
      label: 'Κατηγορία',
      type: 'relationship',
      relationTo: 'service-categories',
      required: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'excerpt',
      label: 'Σύντομη περιγραφή',
      type: 'textarea',
      required: true,
      maxLength: 200,
      admin: {
        description:
          'Εμφανίζεται στις κάρτες υπηρεσιών και στα αποτελέσματα Google. Έως 200 χαρακτήρες.',
      },
    },
    {
      name: 'image',
      label: 'Εικόνα',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'content',
      label: 'Περιεχόμενο',
      type: 'richText',
    },
  ],
}
