import type { CollectionConfig } from 'payload'

import { authenticated } from '../access/authenticated'

/**
 * Χρήστες του CMS (όσοι μπαίνουν στο /admin).
 *
 * Με το `auth: true` το Payload προσθέτει αυτόματα email, κωδικό (hashed),
 * login/logout, reset κωδικού και κλείδωμα μετά από αποτυχημένες προσπάθειες.
 *
 * Ασφάλεια: ΚΑΜΙΑ ενέργεια πάνω σε χρήστες χωρίς σύνδεση. Ο πρώτος χρήστης
 * δημιουργείται από τη σελίδα "create first user", που το Payload επιτρέπει
 * μόνο όσο η συλλογή είναι άδεια.
 */
export const Users: CollectionConfig = {
  slug: 'users',
  labels: {
    singular: 'Χρήστης',
    plural: 'Χρήστες',
  },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'updatedAt'],
  },
  auth: true,
  access: {
    read: authenticated,
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  fields: [
    // Το email προστίθεται αυτόματα από το auth.
    // Ονοματεπώνυμο και ρόλοι έρχονται στο Κύμα 2 (CMS Engine).
  ],
}
