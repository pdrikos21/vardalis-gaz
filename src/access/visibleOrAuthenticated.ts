import type { Access } from 'payload'

/**
 * Για έγγραφα με πεδίο "visible" (Εμφανίζεται στο site):
 *  - Συνδεδεμένος χρήστης (CMS): βλέπει όλα, και τα κρυφά, για να τα διαχειρίζεται.
 *  - Επισκέπτης: βλέπει ΜΟΝΟ όσα είναι ορατά. Το φίλτρο μπαίνει στο ερώτημα
 *    της βάσης, άρα τα κρυφά δεν φτάνουν ποτέ στο δημόσιο website ή στο API.
 */
export const visibleOrAuthenticated: Access = ({ req: { user } }) => {
  if (user) return true
  return { visible: { equals: true } }
}
