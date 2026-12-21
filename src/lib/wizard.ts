/**
 * Ο οδηγός "Τι χρειάζομαι;": λίγες απλές ερωτήσεις που καταλήγουν στη
 * σωστή υπηρεσία και σε προσυμπληρωμένη αίτηση προσφοράς.
 *
 * Πώς είναι φτιαγμένος:
 *  - Ένα "δέντρο" ερωτήσεων: κάθε απάντηση οδηγεί σε επόμενη ερώτηση ή σε
 *    ένα αποτέλεσμα. Το δέντρο είναι εδώ, στον κώδικα, ελεγμένο με tests
 *    (καμία απάντηση δεν οδηγεί στο κενό, κανένας κύκλος).
 *  - Στο CMS, κάθε Υπηρεσία δηλώνει σε ποια αποτελέσματα ταιριάζει (πεδίο
 *    "Οδηγός"). Έτσι το αποτέλεσμα δείχνει πάντα τις πραγματικές υπηρεσίες
 *    της εταιρείας, όπως κι αν αλλάξουν.
 *  - Η θέση στον οδηγό είναι στη διεύθυνση (?odigos=aerio.oxi): λειτουργεί
 *    χωρίς JavaScript, με το "Πίσω" του browser, και μοιράζεται σε link.
 *
 * Καθαρές συναρτήσεις (χωρίς Payload): ελέγχονται με unit tests.
 */
import { inquiryHref, type InquiryKind } from './inquiry'

/** Η σελίδα του οδηγού. */
export const WIZARD_PATH = '/ti-xreiazomai'

/** Η παράμετρος της διεύθυνσης με τις απαντήσεις, π.χ. ?odigos=aerio.oxi.monokatoikia */
export const WIZARD_PARAM = 'odigos'

/** Όριο ασφαλείας: καμία διαδρομή του δέντρου δεν έχει τόσες απαντήσεις. */
const MAX_STEPS = 10

export interface WizardAnswer {
  /** Μέρος της διεύθυνσης: μικρά λατινικά και παύλες. */
  id: string
  label: string
  hint?: string
  /** Επόμενη ερώτηση ή αποτέλεσμα (το id τους). */
  next: string
}

export interface WizardQuestion {
  id: string
  question: string
  hint?: string
  answers: WizardAnswer[]
}

export interface WizardResult {
  id: string
  title: string
  text: string
  /** Το είδος του αιτήματος στη φόρμα (προσφορά ή βλάβη). */
  kind: InquiryKind
  /**
   * Επείγον (μυρωδιά αερίου): οδηγίες ασφαλείας και τηλέφωνο, ΟΧΙ φόρμα.
   * Κανείς δεν πρέπει να περιμένει απάντηση σε email σε τέτοια περίπτωση.
   */
  urgent?: boolean
}

/** Η πρώτη ερώτηση. */
export const WIZARD_START = 'arxi'

export const WIZARD_QUESTIONS: WizardQuestion[] = [
  {
    id: WIZARD_START,
    question: 'Τι σας απασχολεί;',
    answers: [
      {
        id: 'aerio',
        label: 'Θέλω φυσικό αέριο',
        hint: 'Νέα σύνδεση ή μετατροπή',
        next: 'aerio-ktirio',
      },
      {
        id: 'thermansi',
        label: 'Θέρμανση και λέβητας',
        hint: 'Αντικατάσταση, συντήρηση ή βλάβη',
        next: 'thermansi-ti',
      },
      {
        id: 'ydravlika',
        label: 'Υδραυλικά',
        hint: 'Διαρροή, ανακαίνιση, ζεστό νερό',
        next: 'ydravlika-ti',
      },
      {
        id: 'myrodia',
        label: 'Μυρίζει αέριο',
        hint: 'Επείγον: δείτε τι να κάνετε τώρα',
        next: 'epeigon',
      },
    ],
  },
  {
    id: 'aerio-ktirio',
    question: 'Το κτίριο έχει ήδη φυσικό αέριο;',
    hint: 'Π.χ. άλλα διαμερίσματα της πολυκατοικίας έχουν ήδη σύνδεση.',
    answers: [
      { id: 'nai', label: 'Ναι, έχει ήδη', next: 'aerio-diamerisma' },
      { id: 'oxi', label: 'Όχι', next: 'aerio-xoros' },
      { id: 'den-xero', label: 'Δεν ξέρω', next: 'aerio-xoros' },
    ],
  },
  {
    id: 'aerio-xoros',
    question: 'Για τι χώρο πρόκειται;',
    answers: [
      {
        id: 'polykatoikia',
        label: 'Πολυκατοικία',
        hint: 'Όλο το κτίριο ή ένα διαμέρισμα',
        next: 'aerio-polykatoikia',
      },
      { id: 'monokatoikia', label: 'Μονοκατοικία', next: 'aerio-monokatoikia' },
      {
        id: 'epaggelmatikos',
        label: 'Επαγγελματικός χώρος',
        hint: 'Κατάστημα, εστιατόριο, γραφείο',
        next: 'aerio-epaggelmatikos',
      },
    ],
  },
  {
    id: 'thermansi-ti',
    question: 'Τι χρειάζεστε για τη θέρμανση;',
    answers: [
      { id: 'neos-levitas', label: 'Νέος λέβητας ή αντικατάσταση', next: 'thermansi-simera' },
      {
        id: 'syntirisi',
        label: 'Ετήσια συντήρηση',
        hint: 'Καθαρισμός και έλεγχος καύσης',
        next: 'syntirisi',
      },
      {
        id: 'vlavi',
        label: 'Κάτι δεν λειτουργεί',
        hint: 'Δεν ανάβει, δεν ζεσταίνει, βγάζει σφάλμα',
        next: 'vlavi-thermansis',
      },
    ],
  },
  {
    id: 'thermansi-simera',
    question: 'Τι θέρμανση έχετε σήμερα;',
    answers: [
      { id: 'petrelaio', label: 'Πετρέλαιο', next: 'metatropi' },
      { id: 'aerio', label: 'Φυσικό αέριο', hint: 'Παλιός λέβητας', next: 'antikatastasi' },
      {
        id: 'kamia',
        label: 'Ηλεκτρική ή καμία',
        hint: 'Κλιματιστικά, θερμοσυσσωρευτές',
        next: 'nea-thermansi',
      },
    ],
  },
  {
    id: 'ydravlika-ti',
    question: 'Τι χρειάζεστε;',
    answers: [
      { id: 'diarroi', label: 'Διαρροή ή βούλωμα', next: 'vlavi-ydravlikon' },
      { id: 'anakainisi', label: 'Ανακαίνιση μπάνιου ή κουζίνας', next: 'anakainisi' },
      {
        id: 'zesto-nero',
        label: 'Ζεστό νερό',
        hint: 'Θερμοσίφωνας, ταχυθερμαντήρας',
        next: 'zesto-nero',
      },
    ],
  },
]

export const WIZARD_RESULTS: WizardResult[] = [
  {
    id: 'epeigon',
    title: 'Μυρίζει αέριο: τι κάνετε τώρα',
    text: 'Μη στείλετε φόρμα, μην περιμένετε απάντηση. Ακολουθήστε τα βήματα και τηλεφωνήστε.',
    kind: 'repair',
    urgent: true,
  },
  {
    id: 'aerio-diamerisma',
    title: 'Φυσικό αέριο σε διαμέρισμα',
    text: 'Αφού το κτίριο έχει ήδη φυσικό αέριο, χρειάζεται μόνο η εγκατάσταση του διαμερίσματος: μελέτη, σωληνώσεις, λέβητας και τα χαρτιά για την ενεργοποίηση.',
    kind: 'quote',
  },
  {
    id: 'aerio-polykatoikia',
    title: 'Φυσικό αέριο σε πολυκατοικία',
    text: 'Γίνεται κεντρική εγκατάσταση για όλο το κτίριο ή αυτόνομη για ένα διαμέρισμα. Θα δούμε μαζί ποια λύση σας συμφέρει.',
    kind: 'quote',
  },
  {
    id: 'aerio-monokatoikia',
    title: 'Φυσικό αέριο σε μονοκατοικία',
    text: 'Ελέγχουμε αν υπάρχει δίκτυο στον δρόμο σας και αναλαμβάνουμε μελέτη, εγκατάσταση και αδειοδότηση.',
    kind: 'quote',
  },
  {
    id: 'aerio-epaggelmatikos',
    title: 'Φυσικό αέριο σε επαγγελματικό χώρο',
    text: 'Για κουζίνα, θέρμανση και ζεστό νερό σε κατάστημα, εστιατόριο ή γραφείο, με μελέτη για τις ανάγκες του χώρου.',
    kind: 'quote',
  },
  {
    id: 'syntirisi',
    title: 'Ετήσια συντήρηση λέβητα',
    text: 'Καθαρισμός, έλεγχος στεγανότητας και μέτρηση καύσης: για ασφάλεια και χαμηλότερη κατανάλωση.',
    kind: 'quote',
  },
  {
    id: 'vlavi-thermansis',
    title: 'Βλάβη στη θέρμανση',
    text: 'Γράψτε μας τι κάνει ο λέβητας (π.χ. κωδικό σφάλματος, μάρκα και μοντέλο), για να έρθουμε προετοιμασμένοι.',
    kind: 'repair',
  },
  {
    id: 'metatropi',
    title: 'Από πετρέλαιο σε φυσικό αέριο',
    text: 'Αντικαθιστούμε τον λέβητα πετρελαίου με λέβητα αερίου και κρατάμε τα καλοριφέρ σας. Χωρίς δεξαμενή, χωρίς παραγγελίες καυσίμου.',
    kind: 'quote',
  },
  {
    id: 'antikatastasi',
    title: 'Αντικατάσταση λέβητα αερίου',
    text: 'Ένας νέος λέβητας συμπύκνωσης καίει λιγότερο από έναν παλιό. Σας προτείνουμε μοντέλο στο μέγεθος του σπιτιού σας.',
    kind: 'quote',
  },
  {
    id: 'nea-thermansi',
    title: 'Νέο σύστημα θέρμανσης',
    text: 'Λέβητας με καλοριφέρ ή ενδοδαπέδια θέρμανση: σας προτείνουμε τη λύση που ταιριάζει στον χώρο σας.',
    kind: 'quote',
  },
  {
    id: 'vlavi-ydravlikon',
    title: 'Βλάβη στα υδραυλικά',
    text: 'Αν τρέχει νερό, κλείστε τον γενικό διακόπτη νερού και καλέστε μας. Για ό,τι άλλο, στείλτε μας λίγα λόγια.',
    kind: 'repair',
  },
  {
    id: 'anakainisi',
    title: 'Υδραυλικά ανακαίνισης',
    text: 'Νέες σωληνώσεις, είδη υγιεινής και σύνδεση συσκευών για μπάνιο ή κουζίνα, σε συνεννόηση με τον υπόλοιπο τεχνικό σας.',
    kind: 'quote',
  },
  {
    id: 'zesto-nero',
    title: 'Ζεστό νερό χρήσης',
    text: 'Θερμοσίφωνας, ταχυθερμαντήρας αερίου ή ζεστό νερό από τον λέβητα: σας λέμε τι συμφέρει στο σπίτι σας.',
    kind: 'quote',
  },
]

/**
 * Τι κάνετε όταν μυρίζει αέριο. Η σειρά μετρά (αριθμημένη λίστα): πρώτα
 * τίποτα που κάνει σπίθα, μετά αέρας, βάνα, έξοδος, τηλέφωνο από έξω.
 */
export const GAS_SAFETY_STEPS = [
  'Μην ανάβετε και μη σβήνετε φώτα ή ηλεκτρικές συσκευές, και μην ανάβετε φλόγα.',
  'Ανοίξτε πόρτες και παράθυρα.',
  'Κλείστε τη βάνα του αερίου, αν μπορείτε με ασφάλεια.',
  'Βγείτε από τον χώρο και τηλεφωνήστε από έξω.',
] as const

/** Οι επιλογές του πεδίου "Οδηγός" στις Υπηρεσίες (όλα εκτός από το επείγον). */
export const WIZARD_RESULT_OPTIONS = WIZARD_RESULTS.filter((result) => !result.urgent).map(
  (result) => ({ label: result.title, value: result.id }),
)

const questionsById = new Map(WIZARD_QUESTIONS.map((item) => [item.id, item]))
const resultsById = new Map(WIZARD_RESULTS.map((item) => [item.id, item]))

export function wizardQuestion(id: string): WizardQuestion | undefined {
  return questionsById.get(id)
}

export function wizardResult(id: string): WizardResult | undefined {
  return resultsById.get(id)
}

/** Μία απάντηση που έχει ήδη δοθεί, με link για να την αλλάξει κανείς. */
export interface WizardStep {
  question: string
  answer: string
  /** Η διαδρομή ΠΡΙΝ από αυτή την απάντηση: εκεί πηγαίνει το "Αλλαγή". */
  changeHref: string
}

export type WizardState =
  | { status: 'question'; question: WizardQuestion; path: string[]; trail: WizardStep[] }
  | { status: 'result'; result: WizardResult; path: string[]; trail: WizardStep[] }

/** Η διεύθυνση ενός σημείου του οδηγού (κενή διαδρομή = η αρχή). */
export function wizardHref(path: readonly string[]): string {
  return path.length > 0 ? `${WIZARD_PATH}?${WIZARD_PARAM}=${path.join('.')}` : WIZARD_PATH
}

/**
 * Από τη διεύθυνση (?odigos=aerio.oxi) στο σημείο του οδηγού. Ό,τι δεν
 * ταιριάζει (π.χ. πειραγμένη διεύθυνση) απλώς σταματά στην τελευταία
 * σωστή ερώτηση: ο επισκέπτης δεν βλέπει ποτέ σφάλμα.
 */
export function resolveWizard(param: string | null | undefined): WizardState {
  const ids = (param ?? '').split('.').filter(Boolean).slice(0, MAX_STEPS)
  const path: string[] = []
  const trail: WizardStep[] = []
  let question = questionsById.get(WIZARD_START)!

  for (const id of ids) {
    const answer = question.answers.find((item) => item.id === id)
    if (!answer) break
    trail.push({ question: question.question, answer: answer.label, changeHref: wizardHref(path) })
    path.push(answer.id)
    const result = resultsById.get(answer.next)
    if (result) return { status: 'result', result, path, trail }
    question = questionsById.get(answer.next)!
  }
  return { status: 'question', question, path, trail }
}

/** Οι απαντήσεις ως κείμενο, για το μήνυμα της αίτησης ("Από τον οδηγό: ..."). */
export function wizardSummary(trail: readonly WizardStep[]): string {
  return [
    'Από τον οδηγό "Τι χρειάζομαι;":',
    ...trail.map((step) => `- ${step.question} ${step.answer}`),
  ].join('\n')
}

/** Η αίτηση για ένα αποτέλεσμα: προσυμπληρωμένη με είδος, υπηρεσία και απαντήσεις. */
export function wizardInquiryHref(
  state: Extract<WizardState, { status: 'result' }>,
  serviceSlug?: string | null,
): string {
  return `${inquiryHref(state.result.kind, serviceSlug)}&${WIZARD_PARAM}=${state.path.join('.')}`
}
