import type { CollectionConfig } from 'payload'

import { authenticated } from '../access/authenticated'
import { visibleOrAuthenticated } from '../access/visibleOrAuthenticated'

/** Έγκυρη διεύθυνση website: μόνο http(s), ώστε να μη μπαίνουν links τύπου javascript:. */
function validateWebsite(value: unknown): true | string {
  if (value === undefined || value === null || value === '') return true
  try {
    const url = new URL(String(value))
    if (url.protocol === 'https:' || url.protocol === 'http:') return true
  } catch {
    // Μη έγκυρο URL: πέφτει στο μήνυμα παρακάτω.
  }
  return 'Γράψε πλήρη διεύθυνση, π.χ. https://www.example.gr'
}

/**
 * Προμηθευτές / συνεργάτες (κατασκευαστές λεβήτων, σωληνώσεων κ.λπ.).
 * Τα λογότυπά τους εμφανίζονται σε πλέγμα και σε κυλιόμενη μπάρα στο site.
 *
 * - Η σειρά ορίζεται με drag-and-drop στη λίστα του admin (orderable).
 * - "Εμφανίζεται στο site": ο προμηθευτής κρύβεται χωρίς να διαγραφεί.
 */
export const Suppliers: CollectionConfig = {
  slug: 'suppliers',
  labels: {
    singular: 'Προμηθευτής',
    plural: 'Προμηθευτές',
  },
  orderable: true,
  admin: {
    group: 'Περιεχόμενο',
    useAsTitle: 'name',
    defaultColumns: ['name', 'visible', 'website', 'updatedAt'],
  },
  access: {
    read: visibleOrAuthenticated,
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  fields: [
    {
      name: 'name',
      label: 'Επωνυμία',
      type: 'text',
      required: true,
    },
    {
      name: 'visible',
      label: 'Εμφανίζεται στο site',
      type: 'checkbox',
      defaultValue: true,
      index: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'logo',
      label: 'Λογότυπο',
      type: 'upload',
      relationTo: 'media',
      required: true,
      admin: { description: 'PNG ή WebP, ιδανικά με διαφανές φόντο.' },
    },
    {
      name: 'website',
      label: 'Website',
      type: 'text',
      validate: validateWebsite,
    },
    {
      name: 'categories',
      label: 'Κατηγορίες',
      type: 'relationship',
      relationTo: 'service-categories',
      hasMany: true,
    },
    {
      name: 'services',
      label: 'Σχετικές υπηρεσίες',
      type: 'relationship',
      relationTo: 'services',
      hasMany: true,
    },
  ],
}
