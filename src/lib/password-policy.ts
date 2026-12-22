/**
 * Κανόνες για τους κωδικούς των χρηστών του CMS (κύμα 7.3).
 *
 * Ένας κωδικός του admin ανοίγει όλο το site: αιτήματα πελατών, σελίδες,
 * χρήστες. Γι' αυτό ζητάμε:
 *  - τουλάχιστον 12 χαρακτήρες (το μήκος μετρά περισσότερο απ' όλα),
 *  - τουλάχιστον 3 από τα 4: πεζά, κεφαλαία, αριθμούς, σύμβολα
 *    (μετράνε και τα ελληνικά γράμματα),
 *  - όχι από τους πιο συνηθισμένους κωδικούς, όχι το όνομα του email.
 *
 * Καθαρή συνάρτηση: την ελέγχουν unit tests, και τη χρησιμοποιεί το hook
 * της συλλογής Χρήστες (collections/Users.ts).
 */

export const PASSWORD_MIN_LENGTH = 12

/** Κωδικοί (ή κομμάτια τους) που δοκιμάζει πρώτα κάθε επιτιθέμενος. */
const COMMON = [
  'password',
  'passw0rd',
  'qwerty',
  'asdfgh',
  'zxcvbn',
  '123456',
  'abc123',
  'iloveyou',
  'welcome',
  'admin',
  'letmein',
  'vardalis',
  'kodikos',
]

/** "Πεζά", "κεφαλαία", "αριθμοί", "σύμβολα": πόσα είδη έχει ο κωδικός. */
function characterKinds(password: string): number {
  return [/\p{Ll}/u, /\p{Lu}/u, /\d/, /[^\p{L}\d]/u].filter((kind) => kind.test(password)).length
}

/**
 * Ελέγχει έναν νέο κωδικό. Επιστρέφει true αν είναι εντάξει, αλλιώς το
 * μήνυμα που θα δει ο χρήστης (στα ελληνικά, με το τι να αλλάξει).
 */
export function checkPassword(password: string, email?: string | null): true | string {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Ο κωδικός θέλει τουλάχιστον ${PASSWORD_MIN_LENGTH} χαρακτήρες.`
  }
  if (characterKinds(password) < 3) {
    return 'Ο κωδικός θέλει τουλάχιστον 3 από τα 4: πεζά, κεφαλαία, αριθμούς, σύμβολα.'
  }
  const lower = password.toLowerCase()
  if (COMMON.some((word) => lower.includes(word))) {
    return 'Ο κωδικός περιέχει κάτι πολύ συνηθισμένο (π.χ. "password", "123456"). Διαλέξτε κάτι πιο προσωπικό.'
  }
  const name = email?.split('@')[0]?.toLowerCase() ?? ''
  if (name.length >= 4 && lower.includes(name)) {
    return 'Ο κωδικός δεν πρέπει να περιέχει το email σας.'
  }
  return true
}
