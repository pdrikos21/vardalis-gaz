import type { CollectionConfig } from 'payload'

import { authenticated } from '../access/authenticated'
import { publishedOrAuthenticated } from '../access/publishedOrAuthenticated'
import { slugField } from '../fields/slug'
import { redirectOnSlugChange, rememberPublishedSlug } from '../hooks/redirectOnSlugChange'

/**
 * Έργα (portfolio): ολοκληρωμένες εγκαταστάσεις με φωτογραφίες,
 * τεχνική περιγραφή και προαιρετικά σύγκριση "πριν / μετά".
 */
export const Projects: CollectionConfig = {
  slug: 'projects',
  labels: {
    singular: 'Έργο',
    plural: 'Έργα',
  },
  defaultSort: '-completedAt',
  admin: {
    group: 'Περιεχόμενο',
    useAsTitle: 'title',
    defaultColumns: ['title', 'area', 'completedAt', 'featured'],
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
      name: 'featured',
      label: 'Προβολή στην αρχική σελίδα',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar' },
    },
    {
      name: 'completedAt',
      label: 'Ολοκλήρωση',
      type: 'date',
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'monthOnly', displayFormat: 'MM/yyyy' },
      },
    },
    {
      // ΜΟΝΟ περιοχή, ποτέ πλήρης διεύθυνση: το site είναι δημόσιο και η
      // διεύθυνση του πελάτη είναι προσωπικό δεδομένο (GDPR).
      name: 'area',
      label: 'Περιοχή',
      type: 'text',
      admin: {
        position: 'sidebar',
        description: 'Μόνο η περιοχή (π.χ. Νίκαια), ΠΟΤΕ η διεύθυνση του πελάτη.',
      },
    },
    {
      name: 'services',
      label: 'Υπηρεσίες',
      type: 'relationship',
      relationTo: 'services',
      hasMany: true,
      admin: {
        position: 'sidebar',
        description: 'Χρησιμοποιούνται για τα φίλτρα του portfolio.',
      },
    },
    {
      name: 'coverImage',
      label: 'Κύρια φωτογραφία',
      type: 'upload',
      relationTo: 'media',
      required: true,
    },
    {
      name: 'excerpt',
      label: 'Σύντομη περιγραφή',
      type: 'textarea',
      maxLength: 200,
      admin: { description: 'Εμφανίζεται στις κάρτες έργων. Έως 200 χαρακτήρες.' },
    },
    {
      name: 'content',
      label: 'Τεχνική περιγραφή',
      type: 'richText',
    },
    {
      name: 'gallery',
      label: 'Gallery',
      type: 'array',
      labels: { singular: 'Φωτογραφία', plural: 'Φωτογραφίες' },
      fields: [
        {
          name: 'image',
          label: 'Φωτογραφία',
          type: 'upload',
          relationTo: 'media',
          required: true,
        },
        {
          name: 'caption',
          label: 'Λεζάντα',
          type: 'text',
        },
      ],
    },
    {
      // Σύγκριση "πριν / μετά" (slider στο site). Είτε και οι δύο φωτογραφίες
      // είτε καμία: μόνο η μία δεν έχει νόημα.
      name: 'beforeAfter',
      label: 'Πριν / Μετά',
      type: 'group',
      fields: [
        {
          name: 'before',
          label: 'Πριν',
          type: 'upload',
          relationTo: 'media',
          validate: (value: unknown, { siblingData }: { siblingData: { after?: unknown } }) =>
            value || !siblingData?.after ? true : 'Πρόσθεσε και τη φωτογραφία "Πριν".',
        },
        {
          name: 'after',
          label: 'Μετά',
          type: 'upload',
          relationTo: 'media',
          validate: (value: unknown, { siblingData }: { siblingData: { before?: unknown } }) =>
            value || !siblingData?.before ? true : 'Πρόσθεσε και τη φωτογραφία "Μετά".',
        },
      ],
    },
  ],
}
