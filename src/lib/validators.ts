/**
 * Κοινοί έλεγχοι εγκυρότητας για τα πεδία του CMS. Καθαρές συναρτήσεις
 * (χωρίς Payload), ώστε να ελέγχονται εύκολα με unit tests και να
 * χρησιμοποιούνται και από το frontend (π.χ. φόρμες επικοινωνίας).
 */

/**
 * Τηλέφωνο: ψηφία με προαιρετικό "+" στην αρχή και κενά, παύλες, παρενθέσεις
 * για αναγνωσιμότητα, π.χ. "210 123 4567" ή "+30 69 1234 5678".
 * Πρέπει να έχει 10 έως 15 ψηφία (τα ελληνικά νούμερα έχουν 10).
 */
export function isValidPhone(value: string): boolean {
  if (!/^\+?[\d\s\-()]+$/.test(value)) return false
  const digits = value.replace(/\D/g, '').length
  return digits >= 10 && digits <= 15
}

/** Μορφή tel: για links κλήσης, π.χ. "210 123 4567" -> "tel:+302101234567". */
export function toTelHref(value: string): string {
  const digits = value.replace(/[^\d+]/g, '')
  if (digits.startsWith('+')) return `tel:${digits}`
  if (digits.startsWith('00')) return `tel:+${digits.slice(2)}`
  return `tel:+30${digits}`
}

/** Ώρα σε μορφή 24ώρου "ΩΩ:ΛΛ", π.χ. "08:00" ή "17:30". */
export function isValidTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}

/** "08:30" -> 510 (λεπτά από τα μεσάνυχτα). Για συγκρίσεις ωραρίου. */
export function timeToMinutes(value: string): number {
  const [hours, minutes] = value.split(':').map(Number)
  return hours * 60 + minutes
}

/** Ελληνικός ταχυδρομικός κώδικας: 5 ψηφία, προαιρετικά με κενό, π.χ. "184 50". */
export function isValidPostalCode(value: string): boolean {
  return /^\d{3} ?\d{2}$/.test(value)
}

/**
 * ΑΦΜ: 9 ψηφία, με έλεγχο του τελευταίου (ψηφίο ελέγχου). Πιάνει τα
 * περισσότερα λάθη πληκτρολόγησης, π.χ. δύο ψηφία στη λάθος σειρά.
 * Αλγόριθμος: άθροισμα ψηφίο x 2^(8-θέση) για τα 8 πρώτα, mod 11, mod 10.
 */
export function isValidAfm(value: string): boolean {
  if (!/^\d{9}$/.test(value) || value === '000000000') return false
  let sum = 0
  for (let i = 0; i < 8; i++) sum += Number(value[i]) * 2 ** (8 - i)
  return (sum % 11) % 10 === Number(value[8])
}

/** Εξωτερική διεύθυνση web: μόνο http(s), ποτέ javascript: ή data:. */
export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

/**
 * Προορισμός link μενού: εσωτερική διαδρομή του site ("/epikoinonia"),
 * εξωτερική διεύθυνση http(s), email (mailto:) ή τηλέφωνο (tel:).
 * Το "//" στην αρχή απορρίπτεται: οι browsers το διαβάζουν ως ΑΛΛΟ site.
 */
export function isValidHref(value: string): boolean {
  if (value.startsWith('/')) return !value.startsWith('//') && !/\s/.test(value)
  if (/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return true
  if (/^tel:\+?\d{6,15}$/.test(value)) return true
  return isHttpUrl(value)
}
