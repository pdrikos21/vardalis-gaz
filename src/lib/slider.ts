/**
 * Η θέση του slider "Πριν και μετά" (0-100%) από τη θέση του δαχτύλου ή
 * του ποντικιού μέσα στη φωτογραφία. Καθαρή συνάρτηση: ελέγχεται με unit
 * tests (το component απλώς τη χρησιμοποιεί).
 */
export function sliderPosition(clientX: number, left: number, width: number): number {
  if (width <= 0) return 50
  const percent = ((clientX - left) / width) * 100
  // Ακέραιος, όπως το βήμα (step 1) του range input που κρατά την τιμή.
  return Math.round(Math.min(Math.max(percent, 0), 100))
}
