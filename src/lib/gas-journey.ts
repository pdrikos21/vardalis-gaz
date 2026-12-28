/**
 * "Η διαδρομή του αερίου" (κύμα 10.2): η 3D τομή σπιτιού σε cinema mode.
 *
 * Εδώ μένει ΜΟΝΟ ο χρόνος της ταινίας, χωρίς three.js: οι σταθμοί, τα
 * κείμενά τους και πώς το scroll (0 έως 1) γίνεται κίνηση κάμερας, ροή
 * αερίου, φλόγα και ζέστη. Καθαρές συναρτήσεις, ίδιες σε server και
 * browser, ελεγμένες με unit tests. Η σκηνή (components/site/house) απλώς
 * διαβάζει αυτούς τους αριθμούς και τους ζωγραφίζει.
 */

/** Οι σταθμοί, με τη σειρά της διαδρομής (από τον δρόμο ως το καλοριφέρ). */
export const JOURNEY_STATIONS = [
  'dromos',
  'metritis',
  'solinoseis',
  'levitas',
  'thermansi',
] as const
export type JourneyStation = (typeof JOURNEY_STATIONS)[number]

/** Τα έτοιμα κείμενα κάθε σταθμού (αλλάζουν από το block, αν θέλει η εταιρεία). */
export const STATION_DEFAULTS: Record<JourneyStation, { title: string; text: string }> = {
  dromos: {
    title: 'Ο αγωγός στον δρόμο',
    text: 'Το φυσικό αέριο έρχεται από το δίκτυο της πόλης, σε αγωγό κάτω από το πεζοδρόμιο. Η σύνδεση του σπιτιού σας ξεκινά από εδώ.',
  },
  metritis: {
    title: 'Ο μετρητής',
    text: 'Στην πρόσοψη μπαίνει ο μετρητής. Από εκεί και μέσα ξεκινά η εσωτερική εγκατάσταση του σπιτιού.',
  },
  solinoseis: {
    title: 'Οι σωληνώσεις',
    text: 'Η εσωτερική σωλήνωση φέρνει το αέριο με ασφάλεια ως τον λέβητα, με δοκιμή στεγανότητας πριν από την παράδοση.',
  },
  levitas: {
    title: 'Ο λέβητας',
    text: 'Ένας λέβητας συμπύκνωσης αξιοποιεί σχεδόν όλη την ενέργεια του αερίου. Ζεσταίνει το νερό της θέρμανσης και το νερό χρήσης.',
  },
  thermansi: {
    title: 'Ζεστό σπίτι',
    text: 'Το ζεστό νερό κυκλοφορεί στα καλοριφέρ και στις βρύσες. Ζέστη όλο τον χειμώνα, χωρίς παραγγελίες πετρελαίου και δεξαμενή.',
  },
}

/** Ένας αριθμός "κόβεται" μέσα στο 0 έως 1. */
export function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

/** Ομαλή μετάβαση 0 -> 1 (αργή αρχή, αργό τέλος). */
export function smoothstep(value: number): number {
  const t = clamp01(value)
  return t * t * (3 - 2 * t)
}

/**
 * Πόσο έχει προχωρήσει η ταινία (0 έως 1), από τη θέση της ενότητας στην
 * οθόνη: 0 όταν η αρχή της ενότητας φτάνει στην κορυφή της οθόνης, 1 όταν
 * το τέλος της φτάνει στο κάτω μέρος.
 */
export function scrollProgress(top: number, height: number, viewport: number): number {
  const distance = height - viewport
  return distance > 0 ? clamp01(-top / distance) : 0
}

/** Το σημείο της ταινίας (0 έως 1) όπου κάθε σταθμός είναι στη μέση της οθόνης. */
export function stationPoint(index: number): number {
  return index / (JOURNEY_STATIONS.length - 1)
}

/** Ποιος σταθμός είναι πιο κοντά σε αυτό το σημείο της ταινίας. */
export function activeStation(progress: number): number {
  return Math.round(clamp01(progress) * (JOURNEY_STATIONS.length - 1))
}

/**
 * Πόσο "φρενάρει" η κάμερα σε κάθε σταθμό (κύμα 10.5): 0 = καθόλου, 1 =
 * σταματά για μια στιγμή. Με 0.8, στον σταθμό κινείται στο 1/5 της μέσης
 * ταχύτητας (ο επισκέπτης προλαβαίνει να διαβάσει) και ανάμεσα στο 1.8 της.
 * ΔΕΝ σταματά ποτέ εντελώς: το "σταμάτα, τρέχα" έμοιαζε με κόλλημα.
 */
export const STATION_BRAKE = 0.8

/**
 * Πού είναι η κάμερα πάνω στη διαδρομή της: 0 στον 1ο σταθμό, 1 στον 2ο,
 * ..., 4 στον 5ο. Ανάμεσα, ομαλό φρενάρισμα και επιτάχυνση (ημίτονο), με
 * ταχύτητα που αλλάζει χωρίς άλματα.
 */
export function cameraTrack(progress: number): number {
  const last = JOURNEY_STATIONS.length - 1
  const scaled = clamp01(progress) * last
  const from = Math.min(last - 1, Math.floor(scaled))
  const local = scaled - from
  return from + local - (STATION_BRAKE * Math.sin(2 * Math.PI * local)) / (2 * Math.PI)
}

/** Πόσο "αργεί" η σκηνή πίσω από το scroll (δευτερόλεπτα): μικρό, ώστε να μη νιώθεται καθυστέρηση. */
export const FOLLOW_TIME = 0.22

/** Η θέση της σκηνής και η ταχύτητά της (ανά δευτερόλεπτο). */
export interface FollowState {
  value: number
  velocity: number
}

/**
 * Η σκηνή ακολουθεί το scroll με λίγη "αδράνεια" (κύμα 10.5), σαν ελατήριο
 * με απόσβεση (critically damped): πλησιάζει τη θέση του scroll χωρίς να την
 * ξεπερνά, και η ΤΑΧΥΤΗΤΑ της αλλάζει ομαλά. Έτσι τα "σκαλοπάτια" της
 * ρόδας του ποντικιού γίνονται μία συνεχής κίνηση. Ίδιο αποτέλεσμα σε 30, 60
 * ή 120 frames το δευτερόλεπτο.
 */
export function followProgress(
  state: FollowState,
  goal: number,
  seconds: number,
  smoothTime = FOLLOW_TIME,
): FollowState {
  if (!(seconds > 0)) return state
  // Πάνω από 0.1 s (π.χ. κρυμμένη καρτέλα) μετρά σαν 0.1: όχι απότομο άλμα.
  const dt = Math.min(seconds, 0.1)
  const omega = 2 / smoothTime
  const x = omega * dt
  const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x)
  const change = state.value - goal
  const pull = (state.velocity + omega * change) * dt
  let velocity = (state.velocity - omega * pull) * decay
  let value = goal + (change + pull) * decay
  // Ποτέ πέρα από τον στόχο (π.χ. αν ο επισκέπτης γύρισε απότομα πίσω).
  if (goal - state.value > 0 === value > goal) {
    value = goal
    velocity = 0
  }
  // Πολύ κοντά και σχεδόν ακίνητη: ακριβώς στον στόχο.
  if (Math.abs(goal - value) < 1e-5 && Math.abs(velocity) < 1e-3)
    return { value: goal, velocity: 0 }
  return { value, velocity }
}

/**
 * Μια τιμή που αλλάζει κατά τμήματα με την ταινία, π.χ. [[0, 0], [0.5, 1]]:
 * 0 στην αρχή, 1 στη μέση, και 1 μέχρι το τέλος. Ανάμεσα στα σημεία, ευθεία.
 */
export function ramp(progress: number, points: ReadonlyArray<readonly [number, number]>): number {
  const p = clamp01(progress)
  if (p <= points[0]![0]) return points[0]![1]
  for (let index = 1; index < points.length; index += 1) {
    const [x1, y1] = points[index]!
    const [x0, y0] = points[index - 1]!
    if (p <= x1) return x1 === x0 ? y1 : y0 + ((p - x0) / (x1 - x0)) * (y1 - y0)
  }
  return points[points.length - 1]![1]
}

/**
 * Τα "εφέ" της ταινίας σε κάθε σημείο της:
 *  - flow: πόσο έχει προχωρήσει το αέριο στη διαδρομή του (0 στον αγωγό
 *    του δρόμου, 0,35 στον μετρητή, 1 στον λέβητα),
 *  - walls: πόσο φαίνονται οι τοίχοι (διάφανοι για να δούμε τις σωλήνες),
 *  - lift: πόσο έχει "σηκωθεί" ο όροφος με τη στέγη (σαν τεχνικό σχέδιο
 *    "σε ανάπτυξη"), για να φανεί η σωλήνωση κάτω από την πλάκα,
 *  - flame: πόσο έχει ανάψει ο λέβητας,
 *  - heat: πόσο έχουν ζεσταθεί καλοριφέρ και δωμάτια.
 */
export function journeyEffects(progress: number) {
  return {
    flow: ramp(progress, [
      [0.05, 0],
      [0.25, 0.35],
      [0.5, 0.85],
      [0.7, 1],
    ]),
    walls: ramp(progress, [
      [0.25, 1],
      [0.45, 0.25],
      [0.85, 0.25],
      [1, 0.6],
    ]),
    lift: ramp(progress, [
      [0.3, 0],
      [0.46, 1],
      [0.8, 1],
      [0.95, 0],
    ]),
    flame: ramp(progress, [
      [0.62, 0],
      [0.74, 1],
    ]),
    heat: ramp(progress, [
      [0.75, 0],
      [0.97, 1],
    ]),
  }
}

export type JourneyEffects = ReturnType<typeof journeyEffects>

/** Ένας σταθμός όπως τον δείχνει το site: κείμενα και (προαιρετικά) υπηρεσία. */
export interface JourneyStationView {
  id: JourneyStation
  title: string
  text: string
  service: { title: string; href: string } | null
}
