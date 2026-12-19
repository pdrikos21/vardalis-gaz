import type { Access } from 'payload'

/**
 * Για συλλογές με drafts (πρόχειρα):
 *  - Συνδεδεμένος χρήστης (CMS): βλέπει και τα πρόχειρα, για να τα δουλεύει.
 *  - Επισκέπτης: βλέπει ΜΟΝΟ τα δημοσιευμένα. Το φίλτρο μπαίνει στο ερώτημα
 *    της βάσης, άρα ένα πρόχειρο δεν φτάνει ποτέ στο δημόσιο site ή στο API.
 *
 * Έγγραφα χωρίς κατάσταση (_status κενό) θεωρούνται δημοσιευμένα: είναι όσα
 * υπήρχαν πριν ενεργοποιηθούν τα drafts, και δεν πρέπει να "εξαφανιστούν".
 */
export const publishedOrAuthenticated: Access = ({ req: { user } }) => {
  if (user) return true
  return {
    or: [{ _status: { equals: 'published' } }, { _status: { exists: false } }],
  }
}
