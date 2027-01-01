/**
 * Η "διάταξη" της 3D σκηνής του hero (κύμα 9.14): πού βρίσκεται κάθε
 * εξάρτημα, από πού περνούν οι σωλήνες και από πού κοιτάζει η κάμερα.
 *
 * Καθαρά δεδομένα, χωρίς three.js: τα χρησιμοποιούν η 3D σκηνή, το στατικό
 * σχέδιο (blueprint) και τα σημεία πληροφοριών (hotspots), ώστε και τα τρία
 * να δείχνουν ΑΚΡΙΒΩΣ την ίδια εγκατάσταση.
 *
 * Μονάδες: μέτρα. Ο τοίχος είναι το επίπεδο z = 0, τα εξαρτήματα μπροστά
 * του (z > 0), ο άξονας y προς τα πάνω. Ο λέβητας είναι επιτοίχιος, όπως
 * στα περισσότερα σπίτια με φυσικό αέριο.
 */

export type Point3 = readonly [number, number, number]

/** Πόσο απέχει ο άξονας των σωλήνων από τον τοίχο (στηρίγματα 11 cm). */
export const PIPE_Z = 0.11

/** Ο επιτοίχιος λέβητας: κέντρο και διαστάσεις (πλάτος, ύψος, βάθος). */
export const BOILER = {
  centre: [0, 1.52, 0.17] as Point3,
  size: [0.46, 0.72, 0.3] as Point3,
  /** Το κάτω μέρος του λέβητα, όπου βγαίνουν οι συνδέσεις. */
  bottom: 1.16,
}

/** Τα είδη των σωλήνων: χρώμα της ροής και προς τα πού κυλά. */
export type LineKind = 'flow' | 'hot' | 'gas' | 'return' | 'vessel'

export interface PipeRun {
  kind: LineKind
  /** Τα σημεία του σωλήνα, από τον λέβητα προς τα έξω. Οι γωνίες στρογγυλεύουν. */
  points: Point3[]
  /** Διάμετρος (m): 22 mm οι σωλήνες νερού, 18 mm του αερίου. */
  diameter: number
  /** +1: η ροή φεύγει από τον λέβητα. -1: έρχεται προς τον λέβητα. */
  direction: 1 | -1
}

const z = PIPE_Z

/** Το δοχείο διαστολής (κόκκινο, 8 λίτρα), στον τοίχο δεξιά. */
export const VESSEL = {
  centre: [0.52, 0.95, z] as Point3,
  radius: 0.095,
  height: 0.4,
}

/**
 * Οι σωλήνες (χαλκός): προσαγωγή θέρμανσης (με τον κυκλοφορητή), ζεστό
 * νερό χρήσης, αέριο, επιστροφή θέρμανσης (με το μανόμετρο), και η
 * σύνδεση του δοχείου διαστολής στην επιστροφή. Οι σωλήνες συνεχίζουν
 * προς τα κάτω, έξω από το κάδρο (προς το υπόλοιπο σπίτι).
 */
export const PIPES: PipeRun[] = [
  {
    kind: 'flow',
    points: [
      [-0.15, BOILER.bottom, z],
      [-0.15, 0.98, z],
      [-0.34, 0.98, z],
      [-0.34, 0.05, z],
    ],
    diameter: 0.022,
    direction: 1,
  },
  {
    kind: 'hot',
    points: [
      [-0.05, BOILER.bottom, z],
      [-0.05, 0.05, z],
    ],
    diameter: 0.018,
    direction: 1,
  },
  {
    kind: 'gas',
    points: [
      [0.05, BOILER.bottom, z],
      [0.05, 0.05, z],
    ],
    diameter: 0.022,
    direction: -1,
  },
  {
    kind: 'return',
    points: [
      [0.15, BOILER.bottom, z],
      [0.15, 0.92, z],
      [0.3, 0.92, z],
      [0.3, 0.05, z],
    ],
    diameter: 0.022,
    direction: -1,
  },
  {
    kind: 'vessel',
    points: [
      [0.3, 0.64, z],
      [0.52, 0.64, z],
      [0.52, VESSEL.centre[1] - VESSEL.height / 2, z],
    ],
    diameter: 0.015,
    direction: 1,
  },
]

/** Ακτίνα καμπύλης στις γωνίες (λυγισμένος χαλκός). */
export const BEND_RADIUS = 0.035

/** Ο κυκλοφορητής, πάνω στην προσαγωγή (κατακόρυφα, ο κινητήρας προς τα εμπρός). */
export const PUMP = { centre: [-0.34, 0.79, z] as Point3 }

/** Οι βάνες: θέση, χρώμα λαβής (κόκκινο προσαγωγή, μπλε επιστροφή, κίτρινο αέριο). */
export const VALVES: Array<{ at: Point3; lever: 'red' | 'blue' | 'yellow' }> = [
  { at: [-0.15, 1.075, z], lever: 'red' },
  { at: [0.05, 1.04, z], lever: 'yellow' },
  { at: [0.15, 1.075, z], lever: 'blue' },
]

/** Τα μανόμετρα: πάνω σε ταυ, με το καντράν προς τα εμπρός. */
export const GAUGES: Array<{ at: Point3 }> = [{ at: [-0.34, 0.62, z] }, { at: [0.3, 0.78, z] }]

/** Ο τοίχος: αρκετά μεγάλος για τη φαρδιά "σκηνή" του hero. */
export const WALL = { centre: [-0.2, 1.1] as const, width: 7, height: 4.5 }

/** Στηρίγματα σωλήνων (κολάρα με βίδα στον τοίχο). */
export const CLIPS: Point3[] = [
  [-0.34, 0.5, z],
  [-0.05, 0.66, z],
  [0.05, 0.56, z],
  [0.3, 0.52, z],
  [-0.05, 0.36, z],
  [0.05, 0.36, z],
]

/** Η καμινάδα (ομοαξονική): από την κορυφή του λέβητα, λίγο πάνω, και μέσα στον τοίχο. */
export const FLUE = {
  from: [0, BOILER.centre[1] + BOILER.size[1] / 2, 0.16] as Point3,
  rise: 0.16,
  radius: 0.05,
}

/**
 * Η κάμερα: από μπροστά-δεξιά, λίγο ψηλότερα, σαν φωτογραφία προϊόντος.
 * fov: κατακόρυφο οπτικό πεδίο (μοίρες), για πλαίσιο 4:3.
 */
export const CAMERA = {
  position: [0.86, 1.38, 3.45] as Point3,
  target: [0.08, 1.2, 0.1] as Point3,
  fov: 31,
  /** Για όρθια οθόνη (4:5): λίγο πιο πίσω, ώστε να χωρά όλη η εγκατάσταση. */
  portraitFov: 38,
}

export interface CameraPose {
  position: Point3
  target: Point3
  fov: number
}

/**
 * Η κάμερα για κάθε αναλογία κάδρου:
 *  - 4:3 (κουτί, κινητό): η εγκατάσταση στη μέση.
 *  - φαρδύ (η "σκηνή" του hero σε desktop): η κάμερα μετακινείται αριστερά,
 *    ώστε η εγκατάσταση να πάει δεξιά και να μείνει χώρος για τον τίτλο.
 *  - όρθιο: πιο ανοιχτό πεδίο, για να χωρά όλη η εγκατάσταση.
 */
export function cameraFor(aspect: number): CameraPose {
  const shift = aspect >= 1.5 ? Math.min(0.75, (aspect - 1.33) * 0.55) : 0
  const [px, py, pz] = CAMERA.position
  const [tx, ty, tz] = CAMERA.target
  return {
    position: [px - shift, py, pz],
    target: [tx - shift, ty, tz],
    fov: aspect < 1 ? CAMERA.portraitFov : CAMERA.fov,
  }
}

/** Τα εξαρτήματα που έχουν σημείο πληροφοριών (hotspot). */
export const HOTSPOT_PARTS = ['boiler', 'pump', 'vessel', 'gauge', 'gasValve', 'pipes'] as const
export type HotspotPart = (typeof HOTSPOT_PARTS)[number]

/** Στο κινητό (κάτω από 640 px) φαίνονται 4 από τα 6 σημεία, για να μη "στριμώχνονται". */
export const SMALL_SCREEN_HIDDEN: HotspotPart[] = ['pipes', 'gasValve']

/** Πού "κάθεται" το κουμπί κάθε hotspot (στην μπροστινή επιφάνεια του εξαρτήματος). */
export const HOTSPOT_ANCHORS: Record<HotspotPart, Point3> = {
  boiler: [0.1, 1.66, BOILER.centre[2] + BOILER.size[2] / 2],
  pump: [-0.34, 0.79, z + 0.13],
  vessel: [VESSEL.centre[0], VESSEL.centre[1] + 0.05, VESSEL.centre[2] + VESSEL.radius],
  gauge: [0.3, 0.78, z + 0.09],
  gasValve: [0.05, 1.04, z + 0.05],
  pipes: [-0.25, 0.98, z + 0.02],
}

/** Τα έτοιμα κείμενα των hotspots (όταν το admin δεν έχει δικά του). */
export const HOTSPOT_DEFAULTS: Record<HotspotPart, { title: string; text: string }> = {
  boiler: {
    title: 'Λέβητας συμπύκνωσης',
    text: 'Ανακτά τη θερμότητα των καυσαερίων: περισσότερη ζέστη από το ίδιο αέριο.',
  },
  pump: {
    title: 'Κυκλοφορητής',
    text: 'Κινεί το ζεστό νερό προς τα θερμαντικά σώματα, με ηλεκτρονική ρύθμιση στροφών.',
  },
  vessel: {
    title: 'Δοχείο διαστολής',
    text: 'Απορροφά τη διαστολή του νερού όταν ζεσταίνεται και κρατά σταθερή την πίεση.',
  },
  gauge: {
    title: 'Μανόμετρο',
    text: 'Η πίεση του δικτύου με μια ματιά: κανονικά 1 έως 2 bar.',
  },
  gasValve: {
    title: 'Βάνα αερίου',
    text: 'Κίτρινη λαβή, όπως ορίζει ο κανονισμός: κλείνει την παροχή με ένα τέταρτο της στροφής.',
  },
  pipes: {
    title: 'Χαλκοσωλήνες',
    text: 'Προσαγωγή και επιστροφή θέρμανσης, ζεστό νερό χρήσης και αέριο, σε καθαρή διαδρομή.',
  },
}

/**
 * Η θέση ενός σημείου στο κάδρο της κάμερας (0..1 από αριστερά και από
 * πάνω), με καθαρά μαθηματικά (χωρίς three.js): ώστε τα hotspots να
 * μπαίνουν στη σωστή θέση ΠΑΝΩ στη στατική εικόνα, πριν (ή χωρίς να)
 * κατέβει η 3D σκηνή. Ίδια προβολή με την PerspectiveCamera του three.js.
 */
export function projectToFrame(point: Point3, aspect: number): { x: number; y: number } {
  const pose = cameraFor(aspect)
  const [px, py, pz] = pose.position
  const [tx, ty, tz] = pose.target
  // Άξονες της κάμερας: forward (προς τον στόχο), right, up.
  const forward = normalise([tx - px, ty - py, tz - pz])
  const right = normalise(cross(forward, [0, 1, 0]))
  const up = cross(right, forward)
  const relative: Point3 = [point[0] - px, point[1] - py, point[2] - pz]
  const depth = dot(relative, forward)
  const fov = (pose.fov * Math.PI) / 180
  const half = Math.tan(fov / 2)
  const x = dot(relative, right) / (depth * half * aspect)
  const y = dot(relative, up) / (depth * half)
  return { x: x * 0.5 + 0.5, y: 0.5 - y * 0.5 }
}

function dot(a: Point3, b: Point3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

function cross(a: Point3, b: Point3): Point3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
}

function normalise(v: Point3): Point3 {
  const length = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / length, v[1] / length, v[2] / length]
}
