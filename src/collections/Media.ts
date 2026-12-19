import type { CollectionConfig } from 'payload'

import { anyone } from '../access/anyone'
import { authenticated } from '../access/authenticated'

/**
 * Βιβλιοθήκη πολυμέσων (φωτογραφίες έργων, λογότυπα προμηθευτών κ.λπ.).
 *
 * Ανάγνωση: δημόσια, γιατί οι εικόνες εμφανίζονται στο website.
 * Ανέβασμα, αλλαγή, διαγραφή: μόνο συνδεδεμένοι χρήστες.
 *
 * Μεγέθη εικόνων (thumbnail, card, hero), WebP/AVIF και focal point
 * έρχονται στο Κύμα 2, μαζί με την αποθήκευση στο Cloudflare R2.
 */
export const Media: CollectionConfig = {
  slug: 'media',
  labels: {
    singular: 'Αρχείο πολυμέσων',
    plural: 'Πολυμέσα',
  },
  access: {
    read: anyone,
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  fields: [
    {
      // Εναλλακτικό κείμενο: το διαβάζουν οι αναγνώστες οθόνης και οι μηχανές
      // αναζήτησης. Υποχρεωτικό για accessibility (WCAG) και SEO.
      name: 'alt',
      label: 'Εναλλακτικό κείμενο (alt)',
      type: 'text',
      required: true,
    },
  ],
  upload: true,
}
