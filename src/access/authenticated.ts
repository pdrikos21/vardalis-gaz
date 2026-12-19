import type { Access } from 'payload'

/**
 * Πρόσβαση μόνο για συνδεδεμένους χρήστες του CMS.
 *
 * Το Payload βάζει στο req.user τον χρήστη του τρέχοντος αιτήματος
 * (από το login cookie ή το token). Αν δεν υπάρχει χρήστης, η πρόσβαση
 * απορρίπτεται. Οι ρόλοι (διαχειριστής, συντάκτης κ.λπ.) έρχονται στο Κύμα 2.
 */
export const authenticated: Access = ({ req: { user } }) => Boolean(user)
