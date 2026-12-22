/**
 * Υπολογιστής εξοικονόμησης: πετρέλαιο θέρμανσης -> φυσικό αέριο (κύμα 10.1).
 *
 * Η "μηχανή" των υπολογισμών: καθαρές συναρτήσεις, ίδιες σε server και
 * browser, ελεγμένες με unit tests. Οι ΤΙΜΕΣ (πετρέλαιο, φυσικό αέριο,
 * κόστος μετατροπής, αποδόσεις) έρχονται από το CMS (globals/Savings.ts),
 * γιατί αλλάζουν συχνά. Εδώ μένουν μόνο τα φυσικά μεγέθη, που δεν αλλάζουν.
 *
 * Το σκεπτικό, απλά:
 *  1. Από ό,τι ξέρει ο επισκέπτης (λίτρα, ευρώ ή τετραγωνικά) βρίσκουμε
 *     πόση θερμότητα χρειάζεται το σπίτι του τον χρόνο (kWh).
 *  2. Ο παλιός λέβητας πετρελαίου χάνει ένα μέρος της ενέργειας (απόδοση
 *     70-85%), ο σύγχρονος λέβητας αερίου (συμπύκνωσης) πολύ λιγότερο (~95%).
 *  3. Ίδια θερμότητα, δύο καύσιμα: η διαφορά κόστους είναι η εξοικονόμηση,
 *     και το κόστος μετατροπής "αποσβένεται" σε κάποια χρόνια.
 */

import { formatNumber } from './format'

/** Η σελίδα του υπολογιστή και η παράμετρος με τα στοιχεία του επισκέπτη. */
export const SAVINGS_PATH = '/exoikonomisi'
export const SAVINGS_PARAM = 'ypologismos'

/**
 * Τα σύμβολα ως κωδικοί Unicode (ευρώ, τετραγωνικά, CO2 με δείκτη): έτσι
 * τα αρχεία μένουν με ελληνικά και λατινικά, που περνούν σωστά από κάθε
 * terminal, και ο browser δείχνει κανονικά τα σύμβολα.
 */
export const EURO = '\u20AC'
export const SQUARE_METRES = 'm\u00B2'
export const CO2 = 'CO\u2082'

/** Ενέργεια ενός λίτρου πετρελαίου θέρμανσης (κατώτερη θερμογόνος, kWh). */
export const KWH_PER_LITRE = 10
/** Εκπομπές CO2: kg ανά λίτρο πετρελαίου και ανά kWh φυσικού αερίου. */
export const CO2_KG_PER_LITRE = 2.65
export const CO2_KG_PER_GAS_KWH = 0.202
/** Το γράφημα δείχνει τα πρώτα 10 χρόνια. */
export const SAVINGS_YEARS = 10

/** Τι ξέρει ο επισκέπτης: λίτρα τον χρόνο, ευρώ τον χρόνο ή τετραγωνικά. */
export const SAVINGS_BASES = ['litra', 'euro', 'tm'] as const
export type SavingsBasis = (typeof SAVINGS_BASES)[number]

/** Η ηλικία του λέβητα πετρελαίου (καθορίζει την απόδοσή του). */
export const BOILER_AGES = ['neos', 'mesaios', 'palios'] as const
export type BoilerAge = (typeof BOILER_AGES)[number]

/** Η μόνωση του σπιτιού (μόνο όταν ξέρει τα τετραγωνικά). */
export const INSULATIONS = ['kali', 'metria', 'kaki'] as const
export type Insulation = (typeof INSULATIONS)[number]

export const BASIS_LABELS: Record<SavingsBasis, string> = {
  litra: 'Λίτρα τον χρόνο',
  euro: 'Ευρώ τον χρόνο',
  tm: 'Τετραγωνικά',
}

/** Η μονάδα δίπλα στο πεδίο. */
export const BASIS_UNITS: Record<SavingsBasis, string> = {
  litra: 'λίτρα',
  euro: EURO,
  tm: SQUARE_METRES,
}

export const BOILER_AGE_LABELS: Record<BoilerAge, string> = {
  neos: 'Έως 10 χρόνια',
  mesaios: '10 με 20 χρόνια',
  palios: 'Πάνω από 20 χρόνια',
}

export const INSULATION_LABELS: Record<Insulation, string> = {
  kali: 'Καλή (νέο ή ανακαινισμένο)',
  metria: 'Μέτρια',
  kaki: 'Κακή (παλιό, χωρίς μόνωση)',
}

/**
 * Τα όρια κάθε πεδίου (ό,τι είναι έξω από αυτά δεν είναι κατοικία) και το
 * εύρος του "slider". Στο πεδίο μπορεί να γραφτεί και τιμή εκτός slider.
 */
export const BASIS_LIMITS: Record<
  SavingsBasis,
  { min: number; max: number; sliderMin: number; sliderMax: number; step: number; start: number }
> = {
  litra: { min: 100, max: 10_000, sliderMin: 300, sliderMax: 4000, step: 50, start: 1200 },
  euro: { min: 100, max: 15_000, sliderMin: 300, sliderMax: 5000, step: 50, start: 1400 },
  tm: { min: 20, max: 1000, sliderMin: 40, sliderMax: 300, step: 5, start: 100 },
}

/** Οι ρυθμίσεις από το CMS (τιμές και αποδόσεις). Ποσοστά σε %. */
export interface SavingsSettings {
  /** Πετρέλαιο θέρμανσης, ευρώ ανά λίτρο (τελική τιμή με ΦΠΑ). */
  oilPrice: number
  /** Φυσικό αέριο, ευρώ ανά kWh (τελική τιμή με όλες τις χρεώσεις και ΦΠΑ). */
  gasPrice: number
  /** Πάγια χρέωση φυσικού αερίου, ευρώ τον χρόνο. */
  gasFixed: number
  /** Ενδεικτικό κόστος μετατροπής (λέβητας, σωληνώσεις, εργασία), ευρώ. */
  conversionCost: number
  /** Απόδοση του νέου λέβητα αερίου (συμπύκνωσης), %. */
  gasEfficiency: number
  /** Απόδοση του λέβητα πετρελαίου ανά ηλικία, %. */
  oilEfficiency: Record<BoilerAge, number>
  /** Θερμότητα που χρειάζεται το σπίτι, kWh ανά τετραγωνικό τον χρόνο, ανά μόνωση. */
  demand: Record<Insulation, number>
  /** Πότε ενημερώθηκαν οι τιμές (ISO), για τη σημείωση κάτω από τον υπολογισμό. */
  updatedOn: string | null
}

/**
 * Οι αρχικές τιμές, μέχρι να βάλει η εταιρεία τις δικές της στο CMS.
 * ΕΝΔΕΙΚΤΙΚΕΣ (Δεκέμβριος 2026): πρέπει να επιβεβαιωθούν πριν το site βγει online.
 */
export const DEFAULT_SAVINGS: SavingsSettings = {
  oilPrice: 1.15,
  gasPrice: 0.095,
  gasFixed: 60,
  conversionCost: 3500,
  gasEfficiency: 95,
  oilEfficiency: { neos: 85, mesaios: 78, palios: 70 },
  demand: { kali: 60, metria: 100, kaki: 140 },
  updatedOn: null,
}

/** Τα στοιχεία του επισκέπτη. */
export interface SavingsInput {
  basis: SavingsBasis
  amount: number
  age: BoilerAge
  insulation: Insulation
}

export const DEFAULT_INPUT: SavingsInput = {
  basis: 'litra',
  amount: BASIS_LIMITS.litra.start,
  age: 'mesaios',
  insulation: 'metria',
}

/** Το αποτέλεσμα για έναν χρόνο, και η απόσβεση της μετατροπής. */
export interface SavingsResult {
  /** Πόσα λίτρα πετρελαίου καίει τον χρόνο (υπολογισμένα, αν δεν τα ξέρει). */
  litres: number
  /** Η θερμότητα που χρειάζεται το σπίτι τον χρόνο (kWh). */
  heatKwh: number
  /** Πόσες kWh φυσικού αερίου θα χρειαστεί για την ίδια θερμότητα. */
  gasKwh: number
  /** Κόστος τον χρόνο (ευρώ): σήμερα με πετρέλαιο και με φυσικό αέριο. */
  oilCost: number
  gasCost: number
  /** Εξοικονόμηση τον χρόνο (ευρώ) και ως ποσοστό του σημερινού κόστους. */
  saving: number
  savingPercent: number
  /** Σε πόσα χρόνια αποσβένεται η μετατροπή (null: δεν αποσβένεται). */
  paybackYears: number | null
  /** Λιγότερο CO2 τον χρόνο (kg). */
  co2SavedKg: number
}

/** Είναι μέσα στα όρια του πεδίου; (ό,τι δεν είναι, δεν υπολογίζεται) */
export function isValidAmount(basis: SavingsBasis, amount: number): boolean {
  const { min, max } = BASIS_LIMITS[basis]
  return Number.isFinite(amount) && amount >= min && amount <= max
}

/** Ο υπολογισμός. Τα στοιχεία πρέπει να είναι έγκυρα (isValidAmount). */
export function computeSavings(input: SavingsInput, settings: SavingsSettings): SavingsResult {
  const oilEfficiency = settings.oilEfficiency[input.age] / 100
  const gasEfficiency = settings.gasEfficiency / 100

  // 1. Πόσα λίτρα καίει σήμερα το σπίτι τον χρόνο.
  const litres =
    input.basis === 'litra'
      ? input.amount
      : input.basis === 'euro'
        ? input.amount / settings.oilPrice
        : (input.amount * settings.demand[input.insulation]) / (KWH_PER_LITRE * oilEfficiency)

  // 2. Η θερμότητα που φτάνει στο σπίτι, και πόσο αέριο θέλει η ίδια θερμότητα.
  const heatKwh = litres * KWH_PER_LITRE * oilEfficiency
  const gasKwh = heatKwh / gasEfficiency

  // 3. Τα δύο κόστη τον χρόνο.
  const oilCost = litres * settings.oilPrice
  const gasCost = gasKwh * settings.gasPrice + settings.gasFixed
  const saving = oilCost - gasCost

  return {
    litres,
    heatKwh,
    gasKwh,
    oilCost,
    gasCost,
    saving,
    savingPercent: oilCost > 0 ? (saving / oilCost) * 100 : 0,
    paybackYears: saving > 0 ? settings.conversionCost / saving : null,
    co2SavedKg: litres * CO2_KG_PER_LITRE - gasKwh * CO2_KG_PER_GAS_KWH,
  }
}

/** Ένα σημείο του γραφήματος: συνολικά έξοδα ως το τέλος του χρόνου "year". */
export interface SavingsPoint {
  year: number
  oil: number
  gas: number
}

/**
 * Τα συνολικά έξοδα χρόνο με τον χρόνο (0 έως 10): με πετρέλαιο ξεκινάμε
 * από το 0, με φυσικό αέριο από το κόστος της μετατροπής. Εκεί που
 * "κόβονται" οι δύο γραμμές, η μετατροπή έχει αποσβεστεί.
 */
export function cumulativeCosts(
  result: SavingsResult,
  settings: SavingsSettings,
  years = SAVINGS_YEARS,
): SavingsPoint[] {
  return Array.from({ length: years + 1 }, (_, year) => ({
    year,
    oil: result.oilCost * year,
    gas: settings.conversionCost + result.gasCost * year,
  }))
}

/** Ακέραιος από ό,τι γράψει ο επισκέπτης ("1.500", "1 500", "1500 λίτρα"). */
export function parseAmount(text: string): number {
  const digits = text.replace(/\D/g, '')
  return digits === '' ? Number.NaN : Number(digits)
}

/**
 * Τα στοιχεία του επισκέπτη σε μια σύντομη παράμετρο διεύθυνσης, για το
 * κουμπί "Ζητήστε προσφορά": ?ypologismos=tm-100-palios-kaki
 */
export function encodeSavingsInput(input: SavingsInput): string {
  const parts: string[] = [input.basis, String(Math.round(input.amount)), input.age]
  if (input.basis === 'tm') parts.push(input.insulation)
  return parts.join('-')
}

/**
 * Το αντίστροφο, με έλεγχο: ό,τι δεν είναι έγκυρο (π.χ. κάποιος άλλαξε τη
 * διεύθυνση με το χέρι) γίνεται null και αγνοείται.
 */
export function parseSavingsInput(value: string | null | undefined): SavingsInput | null {
  if (!value) return null
  const [basis, amountText, age, insulation = 'metria', ...rest] = value.split('-')
  if (rest.length > 0) return null
  if (!SAVINGS_BASES.includes(basis as SavingsBasis)) return null
  if (!BOILER_AGES.includes(age as BoilerAge)) return null
  if (!INSULATIONS.includes(insulation as Insulation)) return null
  if (!/^\d{1,6}$/.test(amountText ?? '')) return null
  const amount = Number(amountText)
  if (!isValidAmount(basis as SavingsBasis, amount)) return null
  return {
    basis: basis as SavingsBasis,
    amount,
    age: age as BoilerAge,
    insulation: insulation as Insulation,
  }
}

/** Δεκαδικός με ελληνικό κόμμα (π.χ. 1,15 ή 4,2), ίδιος σε server και browser. */
export function formatDecimal(value: number, digits = 1): string {
  return value.toFixed(digits).replace('.', ',')
}

/** Ποσό σε ευρώ, στρογγυλεμένο στα 10 (ένας υπολογισμός δεν έχει ακρίβεια ευρώ). */
export function roundMoney(value: number): number {
  return Math.round(value / 10) * 10
}

/**
 * Οι ρυθμίσεις του CMS, με ασφάλεια: ό,τι λείπει ή δεν είναι λογικό
 * (π.χ. 0 ή αρνητικό) παίρνει την αρχική τιμή. Ο υπολογιστής δεν πρέπει
 * ποτέ να βγάλει "άπειρο" ή αρνητικά λίτρα από ένα λάθος στο CMS.
 */
export function normalizeSettings(raw: Partial<Record<string, unknown>> | null | undefined) {
  const read = (value: unknown, fallback: number, min: number, max: number) =>
    typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
      ? value
      : fallback
  const group = (value: unknown) =>
    (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>
  const d = DEFAULT_SAVINGS
  const oil = group(raw?.oilEfficiency)
  const demand = group(raw?.demand)
  const settings: SavingsSettings = {
    oilPrice: read(raw?.oilPrice, d.oilPrice, 0.1, 10),
    gasPrice: read(raw?.gasPrice, d.gasPrice, 0.01, 2),
    gasFixed: read(raw?.gasFixed, d.gasFixed, 0, 2000),
    conversionCost: read(raw?.conversionCost, d.conversionCost, 0, 50_000),
    gasEfficiency: read(raw?.gasEfficiency, d.gasEfficiency, 50, 110),
    oilEfficiency: {
      neos: read(oil.neos, d.oilEfficiency.neos, 40, 100),
      mesaios: read(oil.mesaios, d.oilEfficiency.mesaios, 40, 100),
      palios: read(oil.palios, d.oilEfficiency.palios, 40, 100),
    },
    demand: {
      kali: read(demand.kali, d.demand.kali, 10, 400),
      metria: read(demand.metria, d.demand.metria, 10, 400),
      kaki: read(demand.kaki, d.demand.kaki, 10, 400),
    },
    updatedOn: typeof raw?.updatedOn === 'string' ? raw.updatedOn : null,
  }
  return settings
}

/** Η ημερομηνία ως "22/12/2026" (ώρα Ελλάδας). */
export function formatSettingsDate(iso: string | null): string | null {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Athens',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(date)
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? ''
  return `${get('day')}/${get('month')}/${get('year')}`
}

/**
 * Η περίληψη για το μήνυμα της φόρμας ("Ζητήστε προσφορά"): τα στοιχεία
 * του επισκέπτη και η εκτίμηση, ώστε ο τεχνικός να ξέρει από πού ξεκινά.
 */
export function savingsSummary(input: SavingsInput, settings: SavingsSettings): string {
  const result = computeSavings(input, settings)
  const amount =
    input.basis === 'litra'
      ? `κατανάλωση περίπου ${formatNumber(input.amount)} λίτρα πετρέλαιο τον χρόνο`
      : input.basis === 'euro'
        ? `περίπου ${formatNumber(input.amount)} ${EURO} πετρέλαιο τον χρόνο`
        : `σπίτι ${formatNumber(input.amount)} ${SQUARE_METRES}, μόνωση: ${INSULATION_LABELS[input.insulation].toLowerCase()}`
  const lines = [
    'Από τον υπολογιστή εξοικονόμησης:',
    `- ${amount}`,
    `- λέβητας πετρελαίου: ${BOILER_AGE_LABELS[input.age].toLowerCase()}`,
  ]
  if (result.saving > 0) {
    lines.push(
      `- εκτίμηση εξοικονόμησης: περίπου ${formatNumber(roundMoney(result.saving))} ${EURO} τον χρόνο`,
    )
  }
  lines.push('Θα ήθελα προσφορά για μετατροπή σε φυσικό αέριο.')
  return lines.join('\n')
}
