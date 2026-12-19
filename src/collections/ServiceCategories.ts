import type { CollectionConfig } from 'payload'

import { anyone } from '../access/anyone'
import { authenticated } from '../access/authenticated'
import { slugField } from '../fields/slug'
import { redirectOnSlugChange, rememberPublishedSlug } from '../hooks/redirectOnSlugChange'
import { preventCategoryCycles, preventDeletingUsedCategory } from '../hooks/serviceCategories'

/**
 * Κατηγορίες υπηρεσιών, σε δέντρο: κάθε κατηγορία μπορεί να έχει γονική,
 * π.χ. "Θέρμανση" -> "Λέβητες". Έτσι φτιάχνονται κατηγορίες και υποκατηγορίες.
 *
 * Η σειρά εμφάνισης ορίζεται με drag-and-drop στη λίστα του admin (orderable).
 */
export const ServiceCategories: CollectionConfig = {
  slug: 'service-categories',
  labels: {
    singular: 'Κατηγορία υπηρεσιών',
    plural: 'Κατηγορίες υπηρεσιών',
  },
  orderable: true,
  admin: {
    group: 'Περιεχόμενο',
    useAsTitle: 'title',
    defaultColumns: ['title', 'parent', 'slug'],
  },
  access: {
    read: anyone,
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  hooks: {
    beforeChange: [preventCategoryCycles, rememberPublishedSlug],
    beforeDelete: [preventDeletingUsedCategory],
    afterChange: [redirectOnSlugChange],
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
      name: 'parent',
      label: 'Γονική κατηγορία',
      type: 'relationship',
      relationTo: 'service-categories',
      admin: {
        description: 'Κενό για κύρια κατηγορία. Επιλογή γονικής για υποκατηγορία.',
      },
      // Στη λίστα επιλογής δεν εμφανίζεται η ίδια η κατηγορία.
      filterOptions: ({ id }) => (id ? { id: { not_equals: id } } : true),
    },
    {
      name: 'description',
      label: 'Περιγραφή',
      type: 'textarea',
    },
  ],
}
