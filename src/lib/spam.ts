/**
 * Προστασία της φόρμας από spam, ΧΩΡΙΣ CAPTCHA (κανένα "βρείτε τα φανάρια"
 * για τον πελάτη, καμία υπηρεσία τρίτων που παρακολουθεί τον επισκέπτη).
 *
 * Τέσσερα αθόρυβα "φίλτρα" που ο άνθρωπος δεν τα καταλαβαίνει καν:
 *  1. Παγίδα (honeypot): ένα κρυφό πεδίο που ο άνθρωπος δεν βλέπει. Τα
 *     bots συμπληρώνουν ό,τι βρουν, άρα αν έχει τιμή, είναι bot.
 *  2. Χρόνος: η φόρμα κουβαλά την ώρα που φορτώθηκε, ΥΠΟΓΕΓΡΑΜΜΕΝΗ με το
 *     μυστικό του server (HMAC), ώστε να μην πλαστογραφείται. Κανείς
 *     άνθρωπος δεν συμπληρώνει τη φόρμα σε λιγότερο από 3 δευτερόλεπτα.
 *  3. Όριο ανά σύνδεση: έως 5 αιτήματα ανά 10 λεπτά από την ίδια διεύθυνση
 *     IP. Η IP ΔΕΝ αποθηκεύεται: κρατάμε μόνο ένα "αποτύπωμά" της (HMAC),
 *     που δεν αντιστρέφεται (προστασία προσωπικών δεδομένων).
 *  4. Περιεχόμενο: μήνυμα γεμάτο links είναι διαφήμιση. Αποθηκεύεται ως
 *     "spam" (για έλεγχο), χωρίς να ειδοποιηθεί κανείς με email.
 *
 * ΜΟΝΟ για τον server (χρησιμοποιεί το node:crypto και το μυστικό).
 */
import { createHmac, timingSafeEqual } from 'node:crypto'

/** Ελάχιστος χρόνος συμπλήρωσης: κάτω από αυτόν, είναι μηχάνημα. */
export const MIN_FILL_MS = 3_000

/** Μέγιστος: μια σελίδα ανοιχτή από χθες χρειάζεται νέο "εισιτήριο". */
export const MAX_FILL_MS = 12 * 60 * 60 * 1000

/** Όριο αιτημάτων ανά διεύθυνση IP. */
export const RATE_LIMIT = { max: 5, windowMs: 10 * 60 * 1000 } as const

/** Από τόσα links και πάνω, το μήνυμα θεωρείται διαφήμιση. */
export const MAX_LINKS = 3

/** Το όνομα του κρυφού πεδίου-παγίδα. Ουδέτερο, ώστε να το "τσιμπήσουν" τα bots. */
export const HONEYPOT_FIELD = 'website'

/** Διαφορετικό "αλάτι" για κάθε χρήση του μυστικού, ώστε να μη μπερδεύονται. */
const TOKEN_PURPOSE = 'inquiry-form'
const IP_PURPOSE = 'inquiry-ip'

function sign(secret: string, purpose: string, value: string): string {
  return createHmac('sha256', secret).update(`${purpose}:${value}`).digest('base64url')
}

/** Το "εισιτήριο" της φόρμας: η ώρα φόρτωσης και η υπογραφή της, π.χ. "1766300000000.Xy...". */
export function createFormToken(secret: string, now: number = Date.now()): string {
  const issuedAt = String(now)
  return `${issuedAt}.${sign(secret, TOKEN_PURPOSE, issuedAt)}`
}

export type TokenCheck = 'ok' | 'invalid' | 'too-fast' | 'expired'

/** Ελέγχει υπογραφή και χρόνο του εισιτηρίου. */
export function checkFormToken(
  token: string | null | undefined,
  secret: string,
  now: number = Date.now(),
): TokenCheck {
  const match = /^(\d{10,16})\.([\w-]{20,})$/.exec(token ?? '')
  if (!match) return 'invalid'
  const [, issuedAt, signature] = match
  const expected = Buffer.from(sign(secret, TOKEN_PURPOSE, issuedAt))
  const given = Buffer.from(signature)
  // Σύγκριση σε σταθερό χρόνο: δεν "προδίδει" πόσα γράμματα ταιριάζουν.
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return 'invalid'
  const elapsed = now - Number(issuedAt)
  if (elapsed < MIN_FILL_MS) return 'too-fast'
  if (elapsed > MAX_FILL_MS) return 'expired'
  return 'ok'
}

/** Το αποτύπωμα της IP (32 χαρακτήρες): ίδιο για την ίδια IP, αλλά μη αναστρέψιμο. */
export function hashIp(ip: string, secret: string): string {
  return createHmac('sha256', secret).update(`${IP_PURPOSE}:${ip}`).digest('hex').slice(0, 32)
}

/**
 * Η IP του επισκέπτη από τις κεφαλίδες του αιτήματος. Πίσω από proxy
 * (Cloudflare, Nginx) η πραγματική IP είναι η ΠΡΩΤΗ του x-forwarded-for.
 */
export function clientIp(headers: { get(name: string): string | null }): string {
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  return forwarded || headers.get('x-real-ip')?.trim() || 'unknown'
}

/** Πόσα links έχει ένα κείμενο (http://, https://, www.). */
export function countLinks(text: string): number {
  return (text.match(/\b(?:https?:\/\/|www\.)\S+/gi) ?? []).length
}

/** Μοιάζει το μήνυμα με διαφήμιση; (Πολλά links ή ετικέτες HTML/BBCode.) */
export function looksLikeSpam(text: string): boolean {
  return countLinks(text) >= MAX_LINKS || /<a\s|\[url[=\]]/i.test(text)
}
