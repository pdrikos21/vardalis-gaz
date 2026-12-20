/**
 * Ενώνει ονόματα κλάσεων CSS σε ένα string, αγνοώντας τα "κενά"
 * (false, null, undefined, ''). Βολεύει για κλάσεις υπό συνθήκη:
 *
 *   cn('p-4', isActive && 'bg-pipe', className)
 *
 * Σκόπιμα απλό: δεν "συγχωνεύει" αντικρουόμενες κλάσεις του Tailwind.
 * Τα components μας δεν δίνουν δύο τιμές για την ίδια ιδιότητα.
 */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ')
}
