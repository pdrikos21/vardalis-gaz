import type { CollectionConfig } from 'payload'

import { authenticated } from '../access/authenticated'
import { publishedOrAuthenticated } from '../access/publishedOrAuthenticated'
import { slugField } from '../fields/slug'
import { redirectOnSlugChange, rememberPublishedSlug } from '../hooks/redirectOnSlugChange'

/**
 * Έργα (portfolio): ολοκληρωμένες εγκαταστάσεις με φωτογραφίες,
 * τεχνική περιγραφή και προαιρετικά σύγκριση "πριν / μετά".
 *
 * Κύμα 9.14, case study: διάρκεια και επιφάνεια, επισκόπηση, το πρόβλημα
 * του πελάτη, η τεχνική λύση, τα αποτελέσματα, μετρήσιμα στοιχεία (με την
 * πηγή τους), οι φάσεις των εργασιών και οι προμηθευτές. Όλα προαιρετικά:
 * η σελίδα δείχνει μόνο ό,τι έχει συμπληρωθεί. ΜΟΝΟ επιβεβαιωμένα στοιχεία.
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
      type: 'row',
      admin: { position: 'sidebar' },
      fields: [
        {
          name: 'durationDays',
          label: 'Διάρκεια (ημέρες)',
          type: 'number',
          min: 1,
          max: 3650,
          admin: { width: '50%' },
        },
        {
          name: 'areaSqm',
          label: 'Επιφάνεια (m²)',
          type: 'number',
          min: 1,
          max: 1000000,
          admin: { width: '50%' },
        },
      ],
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
      // Κύμα 9.14: το case study του έργου.
      type: 'collapsible',
      label: 'Case study (πρόβλημα, λύση, αποτελέσματα)',
      admin: { initCollapsed: true },
      fields: [
        {
          name: 'overview',
          label: 'Επισκόπηση',
          type: 'textarea',
          maxLength: 500,
          admin: { description: 'Μία-δύο προτάσεις: τι ήταν το έργο.' },
        },
        {
          name: 'challenge',
          label: 'Το πρόβλημα του πελάτη',
          type: 'textarea',
          maxLength: 1000,
        },
        {
          name: 'solution',
          label: 'Η τεχνική λύση',
          type: 'textarea',
          maxLength: 1000,
        },
        {
          name: 'results',
          label: 'Τα αποτελέσματα',
          type: 'textarea',
          maxLength: 1000,
        },
        {
          name: 'metrics',
          label: 'Μετρήσιμα αποτελέσματα',
          type: 'array',
          maxRows: 6,
          labels: { singular: 'Μέτρηση', plural: 'Μετρήσεις' },
          admin: {
            description:
              'ΜΟΝΟ επιβεβαιωμένα στοιχεία (π.χ. από λογαριασμούς ή μετρήσεις), με την πηγή τους.',
          },
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'label',
                  label: 'Τι μετράει',
                  type: 'text',
                  required: true,
                  maxLength: 40,
                  admin: { width: '40%' },
                },
                {
                  name: 'value',
                  label: 'Τιμή',
                  type: 'number',
                  required: true,
                  admin: { width: '30%' },
                },
                {
                  name: 'unit',
                  label: 'Μονάδα',
                  type: 'text',
                  maxLength: 12,
                  admin: { width: '30%', description: 'π.χ. %, kW, m²' },
                },
              ],
            },
            {
              name: 'source',
              label: 'Πηγή',
              type: 'text',
              maxLength: 80,
              admin: { description: 'π.χ. "Λογαριασμοί αερίου 2025-2026".' },
            },
          ],
        },
        {
          name: 'phases',
          label: 'Φάσεις των εργασιών',
          type: 'array',
          maxRows: 8,
          labels: { singular: 'Φάση', plural: 'Φάσεις' },
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'title',
                  label: 'Τίτλος',
                  type: 'text',
                  required: true,
                  maxLength: 60,
                  admin: { width: '65%' },
                },
                {
                  name: 'duration',
                  label: 'Διάρκεια',
                  type: 'text',
                  maxLength: 24,
                  admin: { width: '35%', description: 'π.χ. 2 ημέρες' },
                },
              ],
            },
            { name: 'text', label: 'Περιγραφή', type: 'textarea', maxLength: 300 },
          ],
        },
        {
          name: 'suppliers',
          label: 'Προμηθευτές',
          type: 'relationship',
          relationTo: 'suppliers',
          hasMany: true,
          admin: { description: 'Οι κατασκευαστές του εξοπλισμού που μπήκε.' },
        },
      ],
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
        {
          // Κύμα 9.14: φίλτρα στο gallery (πριν, κατά τη διάρκεια, μετά).
          name: 'stage',
          label: 'Φάση',
          type: 'select',
          options: [
            { label: 'Πριν', value: 'before' },
            { label: 'Κατά τη διάρκεια', value: 'during' },
            { label: 'Μετά', value: 'after' },
          ],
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
