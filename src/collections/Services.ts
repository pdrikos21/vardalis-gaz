import type { CollectionConfig } from 'payload'

import { authenticated } from '../access/authenticated'
import { publishedOrAuthenticated } from '../access/publishedOrAuthenticated'
import { slugField } from '../fields/slug'
import { redirectOnSlugChange, rememberPublishedSlug } from '../hooks/redirectOnSlugChange'
import { WIZARD_RESULT_OPTIONS } from '../lib/wizard'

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
    read: publishedOrAuthenticated,
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  // Πρόχειρα και ιστορικό: οι αλλαγές αποθηκεύονται αυτόματα ως πρόχειρο και
  // φαίνονται στο site ΜΟΝΟ μετά το "Publish". Κρατιούνται οι 25 τελευταίες
  // εκδόσεις, για σύγκριση και επαναφορά.
  versions: {
    drafts: { autosave: { interval: 2000 } },
    maxPerDoc: 25,
  },
  hooks: {
    beforeChange: [rememberPublishedSlug],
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
      name: 'category',
      label: 'Κατηγορία',
      type: 'relationship',
      relationTo: 'service-categories',
      required: true,
      admin: { position: 'sidebar' },
    },
    {
      // Ο οδηγός "Τι χρειάζομαι;" (src/lib/wizard.ts) προτείνει αυτή την
      // υπηρεσία στα αποτελέσματα που επιλέγονται εδώ.
      name: 'wizardResults',
      label: 'Οδηγός "Τι χρειάζομαι;"',
      type: 'select',
      hasMany: true,
      options: WIZARD_RESULT_OPTIONS,
      admin: {
        position: 'sidebar',
        description:
          'Σε ποια αποτελέσματα του οδηγού προτείνεται αυτή η υπηρεσία. Π.χ. η "Συντήρηση λέβητα" στο "Ετήσια συντήρηση λέβητα".',
      },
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
