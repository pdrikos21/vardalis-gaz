/**
 * Μετατρέπει έναν έλεγχο (π.χ. isValidPhone) σε συνάρτηση validate για
 * πεδίο κειμένου του Payload. Κενή τιμή = εντάξει (για υποχρεωτικά πεδία
 * υπάρχει ξεχωριστά το "required"). Αλλιώς επιστρέφει το μήνυμα σφάλματος.
 */
export function textCheck(check: (value: string) => boolean, message: string) {
  return (value: unknown): true | string => {
    if (value === undefined || value === null || value === '') return true
    return check(String(value)) ? true : message
  }
}
