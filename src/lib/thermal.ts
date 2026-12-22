/**
 * "Δείτε τη διαφορά" (κύμα 10.3): η θερμική κάμερα και οι ζωντανοί
 * μετρητές κάτω από τον υπολογιστή εξοικονόμησης.
 *
 * Εδώ μένουν ΜΟΝΟ αριθμοί, χωρίς three.js: τα κόστη ανά εποχή, το μέγεθος
 * του σπιτιού, οι "θερμοκρασίες" που δείχνει η θερμική κάμερα και η
 * παλέτα της. Καθαρές συναρτήσεις, ίδιες σε server και browser, ελεγμένες
 * με unit tests. Η 3D σκηνή και το στατικό σχέδιο απλώς τις ζωγραφίζουν.
 *
 * Τι δείχνει (με ειλικρίνεια): η ΙΔΙΑ ζέστη φτάνει στο σπίτι και με τους
 * δύο λέβητες, οπότε τοίχοι, στέγη και τζάμια έχουν την ίδια θερμοκρασία
 * και στις δύο πλευρές (εξαρτώνται μόνο από τη μόνωση). Η διαφορά είναι
 * στην καμινάδα: ο παλιός λέβητας πετρελαίου στέλνει πολλή ζέστη έξω με
 * τα καυσαέρια, ο λέβητας συμπύκνωσης ελάχιστη. Και ο παλιός λέβητας
 * "ανάβει και σβήνει", οπότε η ζέστη στα δωμάτια είναι πιο άνιση.
 */
import {
  type Insulation,
  type SavingsInput,
  type SavingsResult,
  type SavingsSettings,
} from './savings'

/* ------------------------------------------------------------------ */
/*  Εποχές και μετρητές                                                */
/* ------------------------------------------------------------------ */

/** Οι εποχές των μετρητών. */
export const HEATING_SEASONS = ['xeimonas', 'metavatiki', 'xronos'] as const
export type HeatingSeason = (typeof HEATING_SEASONS)[number]

export const SEASON_LABELS: Record<HeatingSeason, string> = {
  xeimonas: 'Χειμώνας',
  metavatiki: 'Φθινόπωρο και άνοιξη',
  xronos: 'Όλος ο χρόνος',
}

/** Οι μήνες κάθε εποχής (για τη σύντομη περιγραφή κάτω από την επιλογή). */
export const SEASON_HINTS: Record<HeatingSeason, string> = {
  xeimonas: 'Δεκέμβριος έως Φεβρουάριος',
  metavatiki: 'Νοέμβριος, Μάρτιος, Απρίλιος',
  xronos: 'Ολόκληρη η χρονιά',
}

/**
 * Κάθε εποχή: τι μέρος της χρονιάτικης θέρμανσης πέφτει μέσα της, πόσες
 * μέρες κρατά και πόσο "δουλεύει" η θέρμανση (για τη θερμική κάμερα).
 * Το μοίρασμα ακολουθεί τους βαθμούς ημέρας θέρμανσης (heating degree
 * days) ενός τυπικού χρόνου στην Αθήνα: περίπου 63% τον χειμώνα, 37% στους
 * μεταβατικούς μήνες. Τον υπόλοιπο χρόνο η θέρμανση δεν δουλεύει.
 */
export const SEASONS: Record<HeatingSeason, { share: number; days: number; intensity: number }> = {
  xeimonas: { share: 0.63, days: 90, intensity: 1 },
  metavatiki: { share: 0.37, days: 91, intensity: 0.6 },
  xronos: { share: 1, days: 365, intensity: 0.75 },
}

/** Πόσα δευτερόλεπτα "παίζουν" οι μετρητές μια εποχή (από την αρχή ως το τέλος). */
export const COUNTER_SECONDS = 10

/** Τα έξοδα θέρμανσης μέσα σε μια εποχή (ευρώ), με πετρέλαιο και με αέριο. */
export interface SeasonCosts {
  days: number
  oil: number
  gas: number
}

/**
 * Τα έξοδα μιας εποχής. Το πετρέλαιο και η κατανάλωση αερίου ακολουθούν
 * τη θέρμανση. Τα πάγια του αερίου πληρώνονται κάθε μέρα, ίσα όλο τον χρόνο.
 */
export function seasonCosts(
  result: SavingsResult,
  settings: SavingsSettings,
  season: HeatingSeason,
): SeasonCosts {
  const { share, days } = SEASONS[season]
  const gasUse = Math.max(0, result.gasCost - settings.gasFixed)
  return {
    days,
    oil: result.oilCost * share,
    gas: gasUse * share + (settings.gasFixed * days) / 365,
  }
}

/** Οι μετρητές σε μια στιγμή: πόσες μέρες έχουν περάσει και τι έχει πληρωθεί. */
export function countersAt(costs: SeasonCosts, elapsedSeconds: number) {
  const fraction = Math.min(1, Math.max(0, elapsedSeconds / COUNTER_SECONDS))
  return {
    day: Math.floor(fraction * costs.days),
    oil: costs.oil * fraction,
    gas: costs.gas * fraction,
    done: fraction >= 1,
  }
}

/* ------------------------------------------------------------------ */
/*  Το σπίτι                                                           */
/* ------------------------------------------------------------------ */

/** Τα τετραγωνικά του 3D σπιτιού στο φυσικό του μέγεθος (10 x 8 μ., διώροφο). */
export const MODEL_AREA = 160

/**
 * Τα τετραγωνικά του σπιτιού: αυτά που έγραψε ο επισκέπτης, ή, αν έγραψε
 * λίτρα ή ευρώ, μια εκτίμηση από τη θερμότητα που χρειάζεται το σπίτι.
 */
export function houseArea(
  input: SavingsInput,
  result: SavingsResult,
  settings: SavingsSettings,
): number {
  if (input.basis === 'tm') return input.amount
  return result.heatKwh / settings.demand[input.insulation]
}

/** Πόσο μεγαλώνει ή μικραίνει το 3D σπίτι (με όρια, για να χωρά πάντα στην εικόνα). */
export function houseScale(area: number): number {
  return Math.min(1.3, Math.max(0.75, Math.sqrt(area / MODEL_AREA)))
}

/* ------------------------------------------------------------------ */
/*  Η θερμική κάμερα                                                   */
/* ------------------------------------------------------------------ */

/** Οι δύο πλευρές της σύγκρισης: πριν (πετρέλαιο) και μετά (φυσικό αέριο). */
export type ThermalMode = 'prin' | 'meta'

/** Πόση ζέστη "περνά" από τοίχους και στέγη, ανάλογα με τη μόνωση. */
export const INSULATION_LEAK: Record<Insulation, number> = {
  kali: 0.25,
  metria: 0.55,
  kaki: 1,
}

/**
 * Οι "θερμοκρασίες" (0 = κρύο, 1 = πολύ ζεστό) που δείχνει η θερμική
 * κάμερα σε κάθε σημείο του σπιτιού.
 *  - wall, roof, glass: ίδιες στις δύο πλευρές (ίδια ζέστη μέσα στο σπίτι),
 *    ανάλογα με τη μόνωση και το πόσο δουλεύει η θέρμανση,
 *  - flue, plume: η καμινάδα και τα καυσαέρια (εδώ φαίνεται η διαφορά),
 *  - uneven: πόσο άνιση είναι η ζέστη ανάμεσα στα δωμάτια.
 */
export interface ThermalReading {
  wall: number
  roof: number
  glass: number
  flue: number
  plume: number
  uneven: number
}

export function thermalReading(
  mode: ThermalMode,
  insulation: Insulation,
  intensity: number,
): ThermalReading {
  const leak = INSULATION_LEAK[insulation]
  const heat = Math.min(1, Math.max(0, intensity))
  const before = mode === 'prin'
  return {
    wall: 0.14 + heat * leak * 0.34,
    roof: 0.14 + heat * leak * 0.44,
    glass: 0.2 + heat * 0.4,
    flue: before ? 0.3 + heat * 0.7 : 0.2 + heat * 0.25,
    plume: before ? heat : heat * 0.22,
    uneven: before ? heat * 0.24 : heat * 0.05,
  }
}

/**
 * Η παλέτα της θερμικής κάμερας ("iron"): μαύρο-μπλε στο κρύο, μωβ,
 * κόκκινο, πορτοκαλί, κίτρινο-λευκό στο πολύ ζεστό. Χρώματα 0 έως 1 (sRGB).
 */
export const THERMAL_STOPS: ReadonlyArray<readonly [number, readonly [number, number, number]]> = [
  [0, [0.02, 0.03, 0.1]],
  [0.2, [0.17, 0.05, 0.4]],
  [0.4, [0.55, 0.07, 0.52]],
  [0.6, [0.87, 0.25, 0.22]],
  [0.8, [0.98, 0.6, 0.1]],
  [1, [1, 0.96, 0.75]],
]

/** Το χρώμα της παλέτας για μια "θερμοκρασία" (0 έως 1). */
export function thermalColor(value: number): [number, number, number] {
  const t = Math.min(1, Math.max(0, value))
  for (let index = 1; index < THERMAL_STOPS.length; index += 1) {
    const [t1, c1] = THERMAL_STOPS[index]!
    const [t0, c0] = THERMAL_STOPS[index - 1]!
    if (t <= t1) {
      const k = (t - t0) / (t1 - t0)
      return [0, 1, 2].map((i) => c0[i]! + (c1[i]! - c0[i]!) * k) as [number, number, number]
    }
  }
  return [...THERMAL_STOPS[THERMAL_STOPS.length - 1]![1]] as [number, number, number]
}

/** Το ίδιο χρώμα ως #rrggbb (για το στατικό σχέδιο και τα CSS). */
export function thermalHex(value: number): string {
  return `#${thermalColor(value)
    .map((channel) =>
      Math.round(channel * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`
}

/** Η παλέτα ως CSS gradient (για τη "μπάρα" κρύο-ζεστό κάτω από την εικόνα). */
export function thermalGradient(): string {
  const stops = THERMAL_STOPS.map(([t]) => `${thermalHex(t)} ${Math.round(t * 100)}%`)
  return `linear-gradient(to right, ${stops.join(', ')})`
}

/** Η ίδια παλέτα ως συνάρτηση GLSL (για το shader της 3D σκηνής). */
export function thermalGlsl(): string {
  const vec = (c: readonly [number, number, number]) =>
    `vec3(${c.map((value) => value.toFixed(3)).join(', ')})`
  const lines = THERMAL_STOPS.slice(1).map(([t1, c1], index) => {
    const [t0, c0] = THERMAL_STOPS[index]!
    return `  if (t <= ${t1.toFixed(3)}) return mix(${vec(c0)}, ${vec(c1)}, (t - ${t0.toFixed(3)}) / ${(t1 - t0).toFixed(3)});`
  })
  const last = THERMAL_STOPS[THERMAL_STOPS.length - 1]![1]
  return `vec3 thermal(float t) {\n  t = clamp(t, 0.0, 1.0);\n${lines.join('\n')}\n  return ${vec(last)};\n}`
}
