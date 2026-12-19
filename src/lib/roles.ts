/**
 * Ρόλοι χρηστών του CMS.
 *
 *  - admin  (Διαχειριστής): τα πάντα, μαζί με χρήστες και ρυθμίσεις του site.
 *  - editor (Συντάκτης)   : περιεχόμενο (υπηρεσίες, έργα, εικόνες κ.λπ.),
 *                           ΟΧΙ χρήστες και ρυθμίσεις.
 *
 * Το αρχείο είναι "καθαρό" (χωρίς Payload), ώστε να ελέγχεται εύκολα με tests
 * και να το χρησιμοποιούν και οι κανόνες πρόσβασης και τα hooks.
 */

export const ROLES = ['admin', 'editor'] as const

export type Role = (typeof ROLES)[number]

/** Ο ρόλος που παίρνει κάθε νέος χρήστης, εκτός αν ο διαχειριστής ορίσει άλλον. */
export const DEFAULT_ROLE: Role = 'editor'

/** Επιλογές για το πεδίο "Ρόλος" στο admin panel (ελληνικοί τίτλοι). */
export const ROLE_OPTIONS: { label: string; value: Role }[] = [
  { label: 'Διαχειριστής', value: 'admin' },
  { label: 'Συντάκτης', value: 'editor' },
]

/** Ό,τι χρειάζεται από έναν χρήστη για να κριθούν τα δικαιώματά του. */
type UserLike = { role?: string | null } | null | undefined

/** Είναι ο χρήστης διαχειριστής; Χρήστης χωρίς ρόλο ΔΕΝ θεωρείται διαχειριστής. */
export function isAdminUser(user: UserLike): boolean {
  return user?.role === 'admin'
}
