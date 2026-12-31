/**
 * Αιτήματα πελατών (φόρμα επικοινωνίας): τα είδη, τα πεδία και ο έλεγχος
 * εγκυρότητας.
 *
 * Καθαρές συναρτήσεις, χωρίς Payload και χωρίς Node: τις χρησιμοποιεί ο
 * server (ο ΜΟΝΟΣ που αποφασίζει τι είναι έγκυρο) και η φόρμα στον browser
 * (ετικέτες, όρια μήκους). Ελέγχονται με unit tests.
 */
import { isValidPhone } from './validators'

/** Τα είδη αιτήματος, με τη σειρά που εμφανίζονται στη φόρμα. */
export const INQUIRY_KINDS = ['quote', 'question', 'repair'] as const
export type InquiryKind = (typeof INQUIRY_KINDS)[number]

export const INQUIRY_KIND_LABELS: Record<InquiryKind, string> = {
  quote: 'Αίτηση προσφοράς',
  question: 'Ερώτηση',
  repair: 'Βλάβη ή επισκευή',
}

/** Η πορεία ενός αιτήματος μέσα στην εταιρεία. */
export const INQUIRY_STATUSES = ['new', 'in-progress', 'done', 'spam'] as const
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number]

export const INQUIRY_STATUS_LABELS: Record<InquiryStatus, string> = {
  new: 'Νέο',
  'in-progress': 'Σε εξέλιξη',
  done: 'Ολοκληρώθηκε',
  spam: 'Spam',
}

/** Τι έγινε με τα email του αιτήματος (το γράφει ο server, όχι ο χρήστης). */
export const EMAIL_STATUSES = ['pending', 'sent', 'partial', 'failed', 'skipped'] as const
export type EmailStatus = (typeof EMAIL_STATUSES)[number]

export const EMAIL_STATUS_LABELS: Record<EmailStatus, string> = {
  pending: 'Σε αναμονή',
  sent: 'Στάλθηκαν',
  partial: 'Στάλθηκε μόνο ένα από τα δύο',
  failed: 'Απέτυχαν',
  skipped: 'Δεν στάλθηκαν (spam ή χωρίς email στο CMS)',
}

/** Μικρή εξήγηση κάτω από κάθε επιλογή της φόρμας. */
export const INQUIRY_KIND_HINTS: Record<InquiryKind, string> = {
  quote: 'Νέα εγκατάσταση, αντικατάσταση ή έργο',
  question: 'Πληροφορίες για υπηρεσία ή κόστος',
  repair: 'Κάτι δεν λειτουργεί σωστά',
}

/**
 * Το είδος στη διεύθυνση της σελίδας, με ελληνικά (greeklish) λόγια, π.χ.
 * /epikoinonia?eidos=prosfora&ypiresia=lebites (προσυμπληρωμένη φόρμα).
 */
export const INQUIRY_KIND_PARAMS: Record<InquiryKind, string> = {
  quote: 'prosfora',
  question: 'erotisi',
  repair: 'vlavi',
}

/** Η διαδρομή της σελίδας επικοινωνίας (και της φόρμας). */
export const CONTACT_PATH = '/epikoinonia'

/** Το είδος από την παράμετρο "eidos" της διεύθυνσης (ή null, αν είναι άγνωστο). */
export function kindFromParam(value: string | null | undefined): InquiryKind | null {
  const match = INQUIRY_KINDS.find((kind) => INQUIRY_KIND_PARAMS[kind] === value)
  return match ?? null
}

/** Link προς τη φόρμα, προσυμπληρωμένη με είδος και (προαιρετικά) υπηρεσία. */
export function inquiryHref(kind: InquiryKind, serviceSlug?: string | null): string {
  const params = new URLSearchParams({ eidos: INQUIRY_KIND_PARAMS[kind] })
  if (serviceSlug) params.set('ypiresia', serviceSlug)
  return `${CONTACT_PATH}?${params.toString()}`
}

/** Τα όρια μήκους κάθε πεδίου (ίδια στον browser και στον server). */
/**
 * Κωδικός αποστολής (κύμα 9.12): η φόρμα τον φτιάχνει στην πρώτη αποστολή
 * και τον ξαναστέλνει ίδιο σε κάθε ξαναπάτημα του ίδιου αιτήματος, ώστε ο
 * server να σώσει το αίτημα ΜΙΑ φορά (lib/submit-inquiry.ts).
 */
export const REQUEST_ID_FIELD = 'requestId'

/**
 * Ο κωδικός αποστολής, αν είναι έγκυρος (8-64 χαρακτήρες: γράμματα, αριθμοί,
 * παύλες, π.χ. ένα UUID). Κάθε άλλη τιμή αγνοείται: το αίτημα σώζεται
 * κανονικά, απλώς χωρίς προστασία από διπλή αποστολή.
 */
export function parseRequestId(value: FormDataEntryValue | null | undefined): string | null {
  if (typeof value !== 'string') return null
  const id = value.trim()
  return /^[A-Za-z0-9-]{8,64}$/.test(id) ? id : null
}

/** Νέος κωδικός αποστολής: UUID, ή (σε παλιό browser) τυχαίο κείμενο. */
export function newRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `r-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
}

export const INQUIRY_LIMITS = {
  name: { min: 2, max: 80 },
  email: { max: 120 },
  area: { max: 80 },
  message: { min: 10, max: 2000 },
} as const

/** Τα πεδία που συμπληρώνει ο επισκέπτης. */
export type InquiryField = 'kind' | 'name' | 'phone' | 'email' | 'area' | 'service' | 'message'

/** Τα στοιχεία ενός έγκυρου αιτήματος, καθαρισμένα. */
export interface InquiryInput {
  kind: InquiryKind
  name: string
  phone: string
  email: string | null
  area: string | null
  /** Το slug της υπηρεσίας (ο server το μετατρέπει σε υπηρεσία του CMS). */
  serviceSlug: string | null
  message: string
}

/** Ό,τι έγραψε ο επισκέπτης (για να ξαναγεμίσει η φόρμα μετά από σφάλμα). */
export type InquiryValues = Partial<Record<InquiryField, string>>

export type InquiryErrors = Partial<Record<InquiryField, string>>

export type ParsedInquiry =
  { ok: true; data: InquiryInput } | { ok: false; errors: InquiryErrors; values: InquiryValues }

/** Οτιδήποτε μοιάζει με FormData ή απλό αντικείμενο (για τα tests). */
type FormLike = { get(name: string): FormDataEntryValue | null } | Record<string, unknown>

function read(form: FormLike, name: string): string {
  const value =
    typeof (form as { get?: unknown }).get === 'function'
      ? (form as { get(name: string): FormDataEntryValue | null }).get(name)
      : (form as Record<string, unknown>)[name]
  return typeof value === 'string' ? value : ''
}

/**
 * Πεδίο μίας γραμμής: χωρίς κενά στις άκρες και με ΕΝΑ κενό ανάμεσα στις
 * λέξεις. Έτσι δεν περνά ποτέ αλλαγή γραμμής σε θέμα email ή κεφαλίδα
 * (header injection).
 */
export function singleLine(value: string): string {
  return value.replace(/\s+/g, ' ').trim()
}

/** Κείμενο πολλών γραμμών: ενιαίες αλλαγές γραμμής, το πολύ μία κενή γραμμή στη σειρά. */
export function multiLine(value: string): string {
  return value
    .replace(/\r\n?/g, '\n')
    .replace(/[^\S\n]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** Απλός, ανεκτικός έλεγχος email: κάτι@κάτι.κατάληξη, χωρίς κενά. */
export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)
}

/** Slug υπηρεσίας: μικρά λατινικά, ψηφία και παύλες (όπως τα φτιάχνει το CMS). */
function isSlug(value: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 120
}

/**
 * Ελέγχει τα στοιχεία της φόρμας. Τα μηνύματα λένε τι λείπει ΚΑΙ πώς
 * διορθώνεται, όπως όλα τα μηνύματα του site.
 */
export function parseInquiry(form: FormLike): ParsedInquiry {
  const values: InquiryValues = {
    kind: read(form, 'kind'),
    name: singleLine(read(form, 'name')),
    phone: singleLine(read(form, 'phone')),
    email: singleLine(read(form, 'email')),
    area: singleLine(read(form, 'area')),
    service: singleLine(read(form, 'service')),
    message: multiLine(read(form, 'message')),
  }
  const errors: InquiryErrors = {}
  const { name, email, area, message } = INQUIRY_LIMITS

  const kind = INQUIRY_KINDS.find((item) => item === values.kind)
  if (!kind) errors.kind = 'Διαλέξτε τι χρειάζεστε.'

  if (!values.name) errors.name = 'Γράψτε το όνομά σας.'
  else if (values.name.length < name.min) errors.name = 'Γράψτε ολόκληρο το όνομά σας.'
  else if (values.name.length > name.max) errors.name = `Το όνομα έχει έως ${name.max} χαρακτήρες.`

  if (!values.phone) errors.phone = 'Γράψτε ένα τηλέφωνο, για να σας καλέσουμε.'
  else if (!isValidPhone(values.phone))
    errors.phone = 'Το τηλέφωνο δεν φαίνεται σωστό. Παράδειγμα: 690 123 4567.'

  if (values.email && (values.email.length > email.max || !isValidEmail(values.email)))
    errors.email = 'Το email δεν φαίνεται σωστό. Παράδειγμα: onoma@gmail.com. Ή αφήστε το κενό.'

  if (values.area && values.area.length > area.max)
    errors.area = `Η περιοχή έχει έως ${area.max} χαρακτήρες.`

  // Άγνωστη υπηρεσία (π.χ. πειραγμένη φόρμα): απλώς αγνοείται.
  const serviceSlug = values.service && isSlug(values.service) ? values.service : null

  if (!values.message) errors.message = 'Γράψτε λίγα λόγια για το τι χρειάζεστε.'
  else if (values.message.length < message.min)
    errors.message = 'Γράψτε λίγο περισσότερα, για να σας απαντήσουμε σωστά.'
  else if (values.message.length > message.max)
    errors.message = `Το μήνυμα έχει έως ${message.max} χαρακτήρες. Τα υπόλοιπα θα τα πούμε στο τηλέφωνο.`

  if (Object.keys(errors).length > 0 || !kind) return { ok: false, errors, values }

  return {
    ok: true,
    data: {
      kind,
      name: values.name!,
      phone: values.phone!,
      email: values.email || null,
      area: values.area || null,
      serviceSlug,
      message: values.message!,
    },
  }
}

/** Ο αριθμός αιτήματος που βλέπει ο πελάτης, π.χ. 42 -> "#42". */
export function inquiryReference(id: number | string): string {
  return `#${id}`
}

/**
 * Η κατάσταση της φόρμας (useActionState): τι επιστρέφει ο server μετά από
 * κάθε αποστολή. Απλό αντικείμενο, ώστε να περνά από server σε browser.
 */
export interface InquiryState {
  status: 'idle' | 'error' | 'success'
  /** Το "εισιτήριο" της φόρμας (προστασία από spam), νέο μετά από κάθε σφάλμα. */
  token: string
  /** Μετρητής αποστολών: αλλάζει κάθε φορά, ώστε η φόρμα να ξαναγεμίσει. */
  attempt: number
  /** Γενικό μήνυμα (π.χ. "έμεινε ανοιχτή πολλή ώρα"). */
  message?: string
  errors?: InquiryErrors
  values?: InquiryValues
  /** Μετά την επιτυχία: αριθμός αιτήματος και πού θα απαντήσουμε. */
  reference?: string
  phone?: string
  email?: string | null
}
