/**
 * Τα χρόνια εμπειρίας της εταιρείας (κύμα 9.14), υπολογισμένα αυτόματα:
 * κάθε χρονιά το site "μεγαλώνει" μόνο του, χωρίς αλλαγή στο CMS.
 *
 *  - Με ακριβή ημερομηνία ίδρυσης: τα πλήρη συμπληρωμένα έτη (π.χ. ίδρυση
 *    15/9/1987: στις 14/9/2027 είναι 39, στις 15/9/2027 γίνονται 40).
 *  - Μόνο με έτος: η διαφορά των ετών (1987 -> 40 μέσα στο 2027).
 */
export function yearsSince(
  foundedYear: number | null | undefined,
  foundedOn: string | null | undefined,
  now: Date = new Date(),
): number | null {
  if (foundedOn) {
    const date = new Date(foundedOn)
    if (!Number.isNaN(date.getTime())) {
      let years = now.getFullYear() - date.getFullYear()
      const beforeAnniversary =
        now.getMonth() < date.getMonth() ||
        (now.getMonth() === date.getMonth() && now.getDate() < date.getDate())
      if (beforeAnniversary) years -= 1
      return Math.max(0, years)
    }
  }
  if (typeof foundedYear === 'number' && foundedYear > 0) {
    return Math.max(0, now.getFullYear() - foundedYear)
  }
  return null
}
