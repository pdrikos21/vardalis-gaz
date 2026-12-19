import type { Access } from 'payload'

import { isAdminUser } from '../lib/roles'

/**
 * Ο διαχειριστής έχει πρόσβαση σε όλα τα έγγραφα. Κάθε άλλος συνδεδεμένος
 * χρήστης ΜΟΝΟ στο δικό του (π.χ. ο συντάκτης βλέπει και αλλάζει μόνο το
 * δικό του προφίλ). Χωρίς σύνδεση: καμία πρόσβαση.
 *
 * Το αντικείμενο { id: { equals: ... } } είναι "query constraint": το Payload
 * το προσθέτει ως φίλτρο στο ερώτημα της βάσης, άρα τα ξένα έγγραφα δεν
 * φτάνουν καν στην εφαρμογή.
 */
export const isAdminOrSelf: Access = ({ req: { user } }) => {
  if (!user) return false
  if (isAdminUser(user)) return true
  return { id: { equals: user.id } }
}
