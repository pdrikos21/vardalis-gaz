import type { FieldAccess } from 'payload'

import { isAdminUser } from '../lib/roles'

/**
 * Πρόσβαση σε επίπεδο ΠΕΔΙΟΥ: μόνο ο διαχειριστής μπορεί να ορίσει ή να
 * αλλάξει την τιμή. Για όλους τους άλλους το πεδίο εμφανίζεται, αλλά κάθε
 * αλλαγή του αγνοείται σιωπηλά. Έτσι ένας συντάκτης δεν μπορεί να κάνει
 * τον εαυτό του διαχειριστή, ούτε μέσω του API.
 */
export const isAdminFieldLevel: FieldAccess = ({ req: { user } }) => isAdminUser(user)
