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
      // Κύμα 9.12: τεχνικό σχέδιο (τομή, διάγραμμα) δίπλα στη φωτογραφία. Με
      // ΚΑΙ τα δύο, η σελίδα δείχνει επιλογή "Φωτογραφία / Τεχνικό σχέδιο".
      name: 'technicalDiagram',
      label: 'Τεχνικό σχέδιο (προαιρετικό)',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description:
          'Τομή ή διάγραμμα της εγκατάστασης, σε οριζόντια μορφή (αναλογία 4:3). Με φωτογραφία ΚΑΙ σχέδιο, ο επισκέπτης διαλέγει τι θα βλέπει.',
      },
    },
    {
      // Κύμα 9.14: αριθμημένα σημεία πάνω στο σχέδιο, που ανοίγουν εξήγηση
      // (στη σελίδα έργου: "Το τεχνικό σχέδιο").
      name: 'diagramPoints',
      label: 'Σημεία στο σχέδιο',
      type: 'array',
      maxRows: 8,
      labels: { singular: 'Σημείο', plural: 'Σημεία' },
      admin: {
        condition: (_, siblingData) => Boolean(siblingData?.technicalDiagram),
        initCollapsed: true,
        description:
          'Προαιρετικό. Η θέση σε ποσοστό του πλάτους και του ύψους του σχεδίου (0 = αριστερά/πάνω, 100 = δεξιά/κάτω).',
      },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'x',
              label: 'Θέση x (%)',
              type: 'number',
              min: 0,
              max: 100,
              required: true,
              admin: { width: '20%' },
            },
            {
              name: 'y',
              label: 'Θέση y (%)',
              type: 'number',
              min: 0,
              max: 100,
              required: true,
              admin: { width: '20%' },
            },
            {
              name: 'title',
              label: 'Τίτλος',
              type: 'text',
              required: true,
              maxLength: 40,
              admin: { width: '60%' },
            },
          ],
        },
        { name: 'text', label: 'Εξήγηση', type: 'textarea', required: true, maxLength: 200 },
      ],
    },
    {
      name: 'diagramCaption',
      label: 'Λεζάντα σχεδίου',
      type: 'text',
      maxLength: 80,
      defaultValue: 'Ενδεικτικό σχέδιο',
      admin: {
        condition: (_, siblingData) => Boolean(siblingData?.technicalDiagram),
        description:
          'Π.χ. "Ενδεικτικό σχέδιο" όταν το σχέδιο δεν είναι του ίδιου έργου με τη φωτογραφία.',
      },
    },
    {
      name: 'content',
      label: 'Περιεχόμενο',
      type: 'richText',
    },
    {
      // Κύμα 9.12: "Πώς δουλεύουμε", τα βήματα της υπηρεσίας με τη σειρά.
      name: 'steps',
      label: 'Πώς δουλεύουμε (βήματα)',
      type: 'array',
      maxRows: 6,
      labels: { singular: 'Βήμα', plural: 'Βήματα' },
      admin: {
        initCollapsed: true,
        description:
          'Τα βήματα της δουλειάς, με τη σειρά (π.χ. Αυτοψία, Εγκατάσταση, Παράδοση). Χωρίς βήματα, η ενότητα δεν εμφανίζεται.',
      },
      fields: [
        { name: 'title', label: 'Τίτλος', type: 'text', required: true, maxLength: 60 },
        {
          name: 'text',
          label: 'Περιγραφή',
          type: 'textarea',
          maxLength: 300,
          admin: { description: 'Προαιρετική. Ανοίγει με ένα πάτημα στον τίτλο του βήματος.' },
        },
      ],
    },
  ],
}
