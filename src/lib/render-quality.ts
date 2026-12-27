/**
 * Η ποιότητα των 3D σκηνών (κύμα 10.4): η ανάλυση προσαρμόζεται στη
 * συσκευή, ώστε η κίνηση να μένει ομαλή και σε παλιό κινητό.
 *
 * Η σκηνή μετρά πόσο κρατά κάθε frame. Αν κατά μέσο όρο αργεί (λιγότερα
 * από ~40 frames το δευτερόλεπτο), ζωγραφίζει σε μικρότερη ανάλυση. Η
 * ανάλυση μόνο πέφτει, ποτέ δεν ξανανεβαίνει: έτσι η εικόνα δεν "παίζει"
 * μπρος-πίσω. Καθαρές συναρτήσεις, ελεγμένες με unit tests.
 */

/** Πάνω από αυτή την αναλογία pixel (οθόνες retina) η διαφορά δεν φαίνεται, κοστίζει όμως. */
export const MAX_PIXEL_RATIO = 1.75
/**
 * Η μείωση σταματά στο 1 (ένα pixel της σκηνής ανά pixel της σελίδας): πιο
 * κάτω η εικόνα θολώνει. Έτσι "κόβεται" μόνο η επιπλέον ευκρίνεια των
 * οθονών retina, που είναι και το πιο βαρύ κομμάτι.
 */
export const MIN_PIXEL_RATIO = 1
/** Ένα frame πάνω από τόσα ms κατά μέσο όρο σημαίνει "αργή" συσκευή (κάτω από 40 fps). */
export const SLOW_FRAME_MS = 25
/** Πόσα frames μετράμε πριν κρίνουμε. */
export const SAMPLE_FRAMES = 45
/** Frames πάνω από τόσα ms δεν μετρούν (π.χ. η καρτέλα ήταν κρυμμένη). */
export const IGNORE_FRAME_MS = 250

/** Η αρχική αναλογία pixel: της οθόνης, με ανώτατο όριο. */
export function startPixelRatio(devicePixelRatio: number): number {
  return Math.min(MAX_PIXEL_RATIO, Math.max(MIN_PIXEL_RATIO, devicePixelRatio || 1))
}

/** Η επόμενη αναλογία pixel: ίδια αν η κίνηση είναι ομαλή, 25% μικρότερη αν αργεί. */
export function nextPixelRatio(current: number, averageFrameMs: number): number {
  if (averageFrameMs <= SLOW_FRAME_MS) return current
  return Math.max(MIN_PIXEL_RATIO, Math.round(current * 0.75 * 100) / 100)
}

/**
 * Ένας "μετρητής" frames: δίνει τον μέσο χρόνο κάθε SAMPLE_FRAMES frames
 * (αλλιώς null). Τα πολύ μεγάλα κενά δεν μετρούν.
 */
export function createFrameMeter(sample = SAMPLE_FRAMES) {
  let total = 0
  let count = 0
  return {
    add(frameMs: number): number | null {
      if (!(frameMs > 0) || frameMs > IGNORE_FRAME_MS) return null
      total += frameMs
      count += 1
      if (count < sample) return null
      const average = total / count
      total = 0
      count = 0
      return average
    },
  }
}
