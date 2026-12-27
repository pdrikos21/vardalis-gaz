/**
 * "Μόλις κινηθεί ο επισκέπτης" (κύμα 10.4): οι 3D σκηνές (three.js, ~150 KB)
 * κατεβαίνουν με την ΠΡΩΤΗ κίνηση του επισκέπτη (scroll, ρόδα, άγγιγμα,
 * κλικ, πλήκτρο), όχι με το άνοιγμα της σελίδας. Μέχρι τότε φαίνεται το
 * στατικό σχέδιο. Έτσι η σελίδα ανοίγει γρήγορα ακόμη κι όταν η 3D ενότητα
 * είναι ψηλά, και όποιος δεν κάνει τίποτα δεν "πληρώνει" για 3D που δεν
 * είδε.
 *
 * Η πρώτη κίνηση μετρά για όλη τη σελίδα: μια σκηνή που φτάνει αργότερα
 * (π.χ. η θερμική κάμερα, πιο κάτω) δεν περιμένει νέα κίνηση.
 */

const EVENTS = ['scroll', 'wheel', 'pointerdown', 'touchstart', 'keydown'] as const

let engaged = false
const waiting = new Set<() => void>()

/** Η πρώτη κίνηση: ειδοποιούνται όλοι όσοι περιμένουν, και οι ακροατές φεύγουν. */
function onFirstEngagement() {
  engaged = true
  for (const event of EVENTS) window.removeEventListener(event, onFirstEngagement, true)
  for (const callback of [...waiting]) callback()
  waiting.clear()
}

/**
 * Καλεί το callback μία φορά, με την πρώτη κίνηση του επισκέπτη (ή αμέσως,
 * αν έχει ήδη κινηθεί). Επιστρέφει μια συνάρτηση που ακυρώνει την αναμονή.
 */
export function whenEngaged(callback: () => void): () => void {
  // Η σελίδα έχει ήδη κυλήσει: ο επισκέπτης κινήθηκε πριν "ζωντανέψει" η
  // σελίδα (hydration), οπότε εκείνη την κίνηση δεν την άκουσε κανείς.
  if (window.scrollY > 0) engaged = true
  if (engaged) {
    callback()
    return () => {}
  }
  if (waiting.size === 0) {
    // capture: πιάνει και το scroll μέσα σε στοιχεία (δεν "ανεβαίνει" αλλιώς).
    for (const event of EVENTS) {
      window.addEventListener(event, onFirstEngagement, { capture: true, passive: true })
    }
  }
  waiting.add(callback)
  return () => {
    waiting.delete(callback)
  }
}
