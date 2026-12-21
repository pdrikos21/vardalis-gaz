import type { CollectionConfig } from 'payload'

import { authenticated } from '../access/authenticated'
import { trackVisit } from '../endpoints/track-visit'

/**
 * Μετρήσεις επισκεψιμότητας: ΣΥΝΟΛΑ ανά ημέρα, σελίδα και είδος (κύμα 6.2).
 *
 * Μία γραμμή = "στις 21/12, η σελίδα /ypiresies άνοιξε 34 φορές από
 * google.com". Κανένα στοιχείο επισκέπτη. Οι αριθμοί φαίνονται στο πλαίσιο
 * "Επισκέψεις" της αρχικής του admin, γι' αυτό η συλλογή είναι κρυφή από
 * το μενού. Γράφεται ΜΟΝΟ από τον server (src/lib/visits-db.ts).
 */
export const Visits: CollectionConfig = {
  slug: 'visits',
  labels: { singular: 'Μέτρηση', plural: 'Μετρήσεις' },
  admin: {
    hidden: true,
    group: 'Πελάτες',
  },
  // POST /api/visits/hit: ο browser στέλνει μία μέτρηση (χωρίς cookies).
  endpoints: [{ path: '/hit', method: 'post', handler: trackVisit }],
  access: {
    read: authenticated,
    // Καμία αλλαγή από το API: οι αριθμοί δεν "διορθώνονται" με το χέρι.
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  // Μία γραμμή ανά ημέρα + είδος + σελίδα + ετικέτα: κάθε νέα μέτρηση
  // αυξάνει το "count" της γραμμής της (upsert), δεν φτιάχνει νέα.
  indexes: [{ fields: ['day', 'type', 'path', 'label'], unique: true }],
  fields: [
    { name: 'day', label: 'Ημέρα', type: 'text', required: true, index: true },
    { name: 'type', label: 'Είδος', type: 'text', required: true },
    { name: 'path', label: 'Σελίδα', type: 'text', required: true },
    { name: 'label', label: 'Ετικέτα', type: 'text', required: true, defaultValue: '' },
    { name: 'count', label: 'Πλήθος', type: 'number', required: true, defaultValue: 0 },
  ],
  timestamps: true,
}
