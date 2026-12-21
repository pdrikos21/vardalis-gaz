/**
 * Μορφοποίηση αριθμών για το site, ΙΔΙΑ σε server και browser.
 *
 * Δεν χρησιμοποιούμε το Intl.NumberFormat: οι κανόνες του για τα ελληνικά
 * (π.χ. αν το 1500 γράφεται "1.500") διαφέρουν ανάμεσα σε εκδόσεις Node και
 * browsers, και ο αριθμός που φτιάχνει ο server πρέπει να είναι ακριβώς ίδιος
 * με αυτόν που "μετράει" ο browser (αλλιώς το React διαμαρτύρεται).
 * Κανόνας: τελεία ως διαχωριστικό χιλιάδων από το 10.000 και πάνω, όπως
 * στην ελληνική τυπογραφία (1500, 12.500, 1.250.000).
 */
export function formatNumber(value: number): string {
  const rounded = Math.round(value)
  const digits = String(Math.abs(rounded))
  const grouped = digits.length >= 5 ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.') : digits
  return rounded < 0 ? `-${grouped}` : grouped
}
