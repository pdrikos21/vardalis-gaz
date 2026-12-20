/**
 * Υπολογισμός αντίθεσης χρωμάτων κατά WCAG 2.x.
 *
 * Η αντίθεση κειμένου/φόντου είναι από 1:1 (ίδιο χρώμα) έως 21:1 (μαύρο σε
 * λευκό). Ελάχιστα όρια WCAG AA:
 *  - 4.5:1 για κανονικό κείμενο
 *  - 3:1 για μεγάλο κείμενο (από 24px, ή 18.66px έντονο) και για στοιχεία
 *    διεπαφής (περιγράμματα πεδίων, focus ring, εικονίδια με νόημα)
 */

/** "#103D77" -> [16, 61, 119] */
function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace('#', '')
  if (!/^[0-9a-fA-F]{6}$/.test(value)) throw new Error(`Μη έγκυρο χρώμα: ${hex}`)
  return [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16)) as [number, number, number]
}

/** Σχετική φωτεινότητα (relative luminance) κατά WCAG: 0 = μαύρο, 1 = λευκό. */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const c = channel / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Λόγος αντίθεσης δύο χρωμάτων, π.χ. 4.73 (σημαίνει 4.73:1). */
export function contrastRatio(foreground: string, background: string): number {
  const [light, dark] = [relativeLuminance(foreground), relativeLuminance(background)].sort(
    (a, b) => b - a,
  )
  return (light + 0.05) / (dark + 0.05)
}
