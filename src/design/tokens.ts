/**
 * Design tokens του Vardalis Gaz: η ΜΟΝΑΔΙΚΗ πηγή για χρώματα, τυπογραφία,
 * γωνίες, σκιές και κίνηση.
 *
 * Από εδώ παράγεται το src/app/(frontend)/theme.css (εντολή: pnpm tokens),
 * δηλαδή το @theme του Tailwind CSS v4. Έτσι κάθε token γίνεται αυτόματα
 * κλάση του Tailwind, π.χ. bg-pipe, text-night, rounded-card, shadow-float.
 * Ένα test αποτυγχάνει αν το theme.css δεν συμφωνεί με αυτό το αρχείο.
 *
 * Κατεύθυνση: ακρίβεια μηχανικού σχεδίου. Λεπτές γραμμές αντί για μαλακές
 * σκιές, μικρές γωνίες με ιεραρχία, ψυχρό "χαρτί σχεδίου" για φόντο.
 * Οι αντιθέσεις ελέγχονται αυτόματα (tests/int/design-tokens.int.spec.ts).
 */

/** Η παλέτα. Το μπλε και το πράσινο έρχονται από το λογότυπο. */
export const colors = {
  /** Μπλε αγωγού: το κύριο χρώμα της εταιρείας, κουμπιά, links, focus. */
  pipe: '#124783',
  /** Βαθύ μπλε: το hover των κύριων κουμπιών (κύμα 9.14). */
  'pipe-deep': '#0B315E',
  /** Απαλό μπλε: φόντο των δευτερευόντων κουμπιών και επιλεγμένων στοιχείων. */
  'pipe-soft': '#E6EEF7',
  /** Πράσινο του λογοτύπου: ΜΟΝΟ για ενέργεια και εξοικονόμηση (ενδείξεις, εικονίδια). */
  meter: '#84B82C',
  /** Σκούρο πράσινο: η εκδοχή του πράσινου που διαβάζεται ως κείμενο. */
  'meter-deep': '#4C7A13',
  /** Νύχτα (navy): κείμενο και σκούρες ενότητες. */
  night: '#0B1D36',
  /** Χαρτί σχεδίου: ψυχρό γκρι-μπλε φόντο σελίδας. */
  paper: '#F4F7FA',
  /** Λευκό: επιφάνειες (κάρτες, πεδία φορμών). */
  white: '#FFFFFF',
  /** Κίτρινο αγωγού αερίου: ΜΟΝΟ για τη γραμμή βλαβών 24/7 και την ασφάλεια. */
  gasline: '#F2C230',
  /** Ατσάλι: δευτερεύον κείμενο σε ανοιχτό φόντο. */
  steel: '#526174',
  /** Ατσάλι σε σκοτάδι: δευτερεύον κείμενο σε σκούρο φόντο. */
  'steel-night': '#A9B7C9',
  /** Γραμμή: λεπτά διαχωριστικά και περιγράμματα καρτών. */
  rule: '#DCE3EB',
  /** Έντονη γραμμή: περιγράμματα στοιχείων διεπαφής (πεδία φορμών). */
  'rule-strong': '#75869C',
  /** Κόκκινο σφάλματος: μηνύματα λάθους σε φόρμες. */
  error: '#B42318',
} as const

type ColorName = keyof typeof colors

/**
 * Ζεύγη κειμένου/φόντου που χρησιμοποιεί η διεπαφή, με το ελάχιστο όριο
 * αντίθεσης WCAG AA: 4.5 για κείμενο, 3 για στοιχεία διεπαφής (περιγράμματα,
 * focus ring). Αν κάποιο αλλάξει και πέσει κάτω από το όριο, το test αποτυγχάνει.
 */
export const contrastPairs: { use: string; fg: ColorName; bg: ColorName; min: number }[] = [
  { use: 'κείμενο σε φόντο', fg: 'night', bg: 'paper', min: 4.5 },
  { use: 'κείμενο σε επιφάνεια', fg: 'night', bg: 'white', min: 4.5 },
  { use: 'δευτερεύον κείμενο', fg: 'steel', bg: 'paper', min: 4.5 },
  { use: 'link', fg: 'pipe', bg: 'paper', min: 4.5 },
  { use: 'πράσινο κείμενο', fg: 'meter-deep', bg: 'paper', min: 4.5 },
  { use: 'κείμενο σε πράσινο κουμπί', fg: 'night', bg: 'meter', min: 4.5 },
  { use: 'λευκό σε μπλε κουμπί', fg: 'white', bg: 'pipe', min: 4.5 },
  { use: 'λευκό σε μπλε κουμπί (hover)', fg: 'white', bg: 'pipe-deep', min: 4.5 },
  { use: 'μπλε σε απαλό μπλε κουμπί', fg: 'pipe', bg: 'pipe-soft', min: 4.5 },
  { use: 'κείμενο σε κίτρινο (βλάβες)', fg: 'night', bg: 'gasline', min: 4.5 },
  { use: 'κείμενο σε σκούρο', fg: 'white', bg: 'night', min: 4.5 },
  { use: 'δευτερεύον σε σκούρο', fg: 'steel-night', bg: 'night', min: 4.5 },
  { use: 'σφάλμα σε επιφάνεια', fg: 'error', bg: 'white', min: 4.5 },
  { use: 'περίγραμμα πεδίου', fg: 'rule-strong', bg: 'white', min: 3 },
  { use: 'focus ring σε φόντο', fg: 'pipe', bg: 'paper', min: 3 },
  { use: 'focus ring σε σκούρο', fg: 'gasline', bg: 'night', min: 3 },
  { use: 'δευτερεύον κείμενο σε επιφάνεια', fg: 'steel', bg: 'white', min: 4.5 },
  { use: 'λευκό σε σκούρο πράσινο (hover)', fg: 'white', bg: 'meter-deep', min: 4.5 },
]

/**
 * Τυπογραφία: Commissioner (Κώστας Μπαρτσώκας), μεταβλητή γραμματοσειρά με
 * πλήρη ελληνικά. Τίτλοι με "flair" (πεπλατυσμένες απολήξεις, σαν χαραγμένη
 * πινακίδα μηχανήματος), κείμενο χωρίς. Κλίμακα major third (1.25) με
 * κείμενο 17px. Οι τίτλοι μεγαλώνουν ομαλά από κινητό σε desktop (clamp).
 */
export const font = {
  sans: 'var(--font-commissioner-latin), var(--font-commissioner-greek), system-ui, sans-serif',
  /** Άξονες: FLAR = flair (0-100), VOLM = όγκος (0-100). */
  headingAxes: "'FLAR' 100, 'VOLM' 0",
  bodyAxes: "'FLAR' 0, 'VOLM' 0",
} as const

/** Μεγέθη κειμένου, με το ύψος γραμμής του καθενός. */
export const text = {
  sm: { size: '0.875rem', leading: '1.5' },
  base: { size: '1.0625rem', leading: '1.6' },
  lg: { size: '1.25rem', leading: '1.55' },
  /** Εισαγωγικό κείμενο (κάτω από μεγάλους τίτλους): 16-20 px. */
  lead: { size: 'clamp(1rem, 0.9rem + 0.45vw, 1.25rem)', leading: '1.65' },
  xl: { size: 'clamp(1.4rem, 1.2rem + 0.8vw, 1.65rem)', leading: '1.3' },
  /** Τίτλοι καρτών: 22-26 px. */
  h3: { size: 'clamp(1.375rem, 1.25rem + 0.5vw, 1.625rem)', leading: '1.25' },
  /** Τίτλοι ενοτήτων: 36-48 px. */
  h2: { size: 'clamp(2.25rem, 1.75rem + 1.6vw, 3rem)', leading: '1.12' },
  h1: { size: 'clamp(2.4rem, 1.6rem + 3.4vw, 4rem)', leading: '1.08' },
  /** Ο τίτλος του hero: 56-80 px στο desktop (κύμα 9.14). */
  display: { size: 'clamp(2.5rem, 5vw, 5rem)', leading: '1.08' },
} as const

/** Βάρος των τίτλων: πιο στιβαρό (κύμα 9.14). */
export const fontWeight = { heading: '700' } as const

/** Γωνίες με ιεραρχία: όσο μεγαλύτερο το στοιχείο, τόσο πιο "τετράγωνο". */
export const radius = {
  /** Πεδία, κουμπιά, ετικέτες (κύμα 9.14: 8px, πιο σύγχρονο). */
  control: '8px',
  /** Κάρτες, εικόνες. */
  card: '10px',
} as const

/** Σκιές: σπάνιες, μόνο για ό,τι "αιωρείται" πάνω από τη σελίδα. */
export const shadow = {
  /** Header όταν κυλά η σελίδα, αναδυόμενα μενού. */
  float: '0 1px 0 rgba(12, 25, 44, 0.08), 0 8px 24px -12px rgba(12, 25, 44, 0.35)',
  /** Παράθυρα διαλόγου. */
  overlay: '0 24px 64px -16px rgba(12, 25, 44, 0.45)',
} as const

/** Καμπύλη κίνησης: γρήγορη αρχή, ήπιο τέλος. Μηδενίζεται με reduced-motion. */
export const ease = { precise: 'cubic-bezier(0.2, 0, 0, 1)' } as const

/** Πλάτη: σελίδα (75rem) και κείμενο (~70 χαρακτήρες ανά γραμμή). */
export const container = { page: '75rem', measure: '68ch' } as const

/** Το @theme του Tailwind v4, όπως γράφεται στο theme.css. */
export function tokensToTheme(): string {
  const lines: string[] = []
  const add = (name: string, value: string) => lines.push(`  --${name}: ${value};`)

  for (const [name, value] of Object.entries(colors)) add(`color-${name}`, value)
  add('font-sans', font.sans)
  add('font-weight-heading', fontWeight.heading)
  for (const [name, { size, leading }] of Object.entries(text)) {
    add(`text-${name}`, size)
    add(`text-${name}--line-height`, leading)
  }
  for (const [name, value] of Object.entries(radius)) add(`radius-${name}`, value)
  for (const [name, value] of Object.entries(shadow)) add(`shadow-${name}`, value)
  for (const [name, value] of Object.entries(ease)) add(`ease-${name}`, value)
  for (const [name, value] of Object.entries(container)) add(`container-${name}`, value)

  return [
    '/*',
    ' * ΠΑΡΑΓΕΤΑΙ ΑΥΤΟΜΑΤΑ από το src/design/tokens.ts με "pnpm tokens".',
    ' * Μην το αλλάζεις με το χέρι: άλλαξε το tokens.ts και ξανατρέξε την εντολή.',
    ' */',
    '@theme {',
    '  /* Μόνο τα χρώματα της παλέτας: καμία έτοιμη απόχρωση του Tailwind. */',
    '  --color-*: initial;',
    ...lines,
    '',
    '  /* Άξονες της Commissioner για τίτλους και κείμενο. */',
    `  --font-heading-axes: ${font.headingAxes};`,
    `  --font-body-axes: ${font.bodyAxes};`,
    '}',
    '',
  ].join('\n')
}
