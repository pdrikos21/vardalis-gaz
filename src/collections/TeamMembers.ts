import type { CollectionConfig } from 'payload'

import { authenticated } from '../access/authenticated'
import { visibleOrAuthenticated } from '../access/visibleOrAuthenticated'

/**
 * Η ομάδα: οι άνθρωποι της εταιρείας, με ειδικότητα και άδειες
 * (π.χ. "Αδειούχος εγκαταστάτης αερίου"). Χτίζουν εμπιστοσύνη: ο πελάτης
 * βλέπει ποιος θα έρθει στο σπίτι του.
 *
 * Η σειρά ορίζεται με drag-and-drop στη λίστα του admin (orderable).
 */
export const TeamMembers: CollectionConfig = {
  slug: 'team-members',
  labels: {
    singular: 'Μέλος ομάδας',
    plural: 'Ομάδα',
  },
  orderable: true,
  admin: {
    group: 'Περιεχόμενο',
    useAsTitle: 'name',
    defaultColumns: ['name', 'role', 'visible', 'updatedAt'],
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
          label: 'Ονοματεπώνυμο',
          type: 'text',
          required: true,
          maxLength: 60,
          admin: { width: '50%' },
        },
        {
          name: 'role',
          label: 'Ειδικότητα',
          type: 'text',
          required: true,
          maxLength: 60,
          admin: { width: '50%', description: 'π.χ. "Αδειούχος εγκαταστάτης αερίου"' },
        },
      ],
    },
    {
      name: 'photo',
      label: 'Φωτογραφία',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'Πορτρέτο, κάθετο (π.χ. 800x1000). Χωρίς φωτογραφία: τα αρχικά.' },
    },
    {
      name: 'bio',
      label: 'Λίγα λόγια',
      type: 'textarea',
      maxLength: 240,
    },
    {
      name: 'visible',
      label: 'Εμφανίζεται στο site',
      type: 'checkbox',
      defaultValue: true,
      index: true,
      admin: { position: 'sidebar' },
    },
  ],
}
