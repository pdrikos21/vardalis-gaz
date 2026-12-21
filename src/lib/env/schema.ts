/**
 * Σχήμα επικύρωσης (Zod) για τις μεταβλητές περιβάλλοντος του server.
 *
 * Γιατί υπάρχει:
 *  - Χωρίς έλεγχο, ένα κενό PAYLOAD_SECRET θα περνούσε σιωπηλά ως ''
 *    και τα login tokens θα υπογράφονταν με άδειο κλειδί (κενό ασφαλείας).
 *  - Με το σχήμα, η εφαρμογή σταματά ΑΜΕΣΩΣ στην εκκίνηση με καθαρό μήνυμα
 *    για το τι λείπει ή τι είναι λάθος (fail fast).
 *
 * Το αρχείο είναι "καθαρό": δεν διαβάζει μόνο του το process.env, ώστε να
 * ελέγχεται εύκολα με unit tests (βλ. tests/int/env.int.spec.ts).
 */
import { z } from 'zod'

/** Προαιρετική τιμή: το κενό ("R2_BUCKET=") θεωρείται ότι λείπει. */
const optionalText = z.preprocess(
  (value) => (value === '' ? undefined : value),
  z.string().trim().min(1).optional(),
)

/** Τα κλειδιά του Cloudflare R2: ή όλα μαζί, ή κανένα. */
export const R2_KEYS = [
  'R2_ACCOUNT_ID',
  'R2_ACCESS_KEY_ID',
  'R2_SECRET_ACCESS_KEY',
  'R2_BUCKET',
] as const

/** Τα στοιχεία σύνδεσης SMTP: ή όλα μαζί, ή κανένα (το SMTP_PORT έχει προεπιλογή). */
export const SMTP_KEYS = ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'EMAIL_FROM'] as const

export const envSchema = z
  .object({
    // Σύνδεση με την PostgreSQL, π.χ. postgres://user:pass@127.0.0.1:5433/db
    DATABASE_URL: z
      .string({ error: 'Λείπει το DATABASE_URL' })
      .regex(
        /^postgres(ql)?:\/\//,
        'Το DATABASE_URL πρέπει να ξεκινά με postgres:// ή postgresql://',
      ),

    // Μυστικό του Payload για την υπογραφή των tokens. Τουλάχιστον 32 χαρακτήρες,
    // ώστε να μην μπορεί να μαντευτεί.
    PAYLOAD_SECRET: z
      .string({ error: 'Λείπει το PAYLOAD_SECRET' })
      .min(32, 'Το PAYLOAD_SECRET πρέπει να έχει τουλάχιστον 32 χαρακτήρες'),

    // Η δημόσια διεύθυνση του site, χωρίς "/" στο τέλος, π.χ. https://www.vardalisgaz.gr
    // Χρησιμοποιείται για πλήρη URL (προεπισκόπηση Google, sitemap, κοινοποιήσεις).
    // Προαιρετικό σε ανάπτυξη: αν λείπει, θεωρείται το http://localhost:3000.
    SITE_URL: z
      .url({ protocol: /^https?$/, error: 'Το SITE_URL πρέπει να είναι πλήρης διεύθυνση http(s)' })
      .default('http://localhost:3000')
      .transform((url) => url.replace(/\/+$/, '')),

    // Ευρετηρίαση από τις μηχανές αναζήτησης (Google). ΜΟΝΟ στο τελικό, δημόσιο
    // site: ALLOW_INDEXING=true. Σε κάθε άλλη περίπτωση (ανάπτυξη, δοκιμαστικός
    // server, site υπό κατασκευή) το robots.txt απαγορεύει την ευρετηρίαση και
    // κάθε σελίδα έχει "noindex", ώστε να μη βγει στη Google κάτι μισό.
    ALLOW_INDEXING: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z
        .stringbool({ error: 'Το ALLOW_INDEXING δέχεται μόνο true ή false' })
        .optional()
        .transform((value) => value ?? false),
    ),

    // Cloudflare R2 (αποθήκευση εικόνων στο cloud). ΟΛΑ προαιρετικά: αν λείπουν,
    // οι εικόνες μένουν στον δίσκο (φάκελος media). Τα κλειδιά τα φτιάχνεις στο
    // Cloudflare (R2 > Manage API tokens) και μπαίνουν ΜΟΝΟ στο .env, ποτέ στο git.
    R2_ACCOUNT_ID: optionalText.refine(
      (value) => value === undefined || /^[a-f0-9]{32}$/.test(value),
      'Το R2_ACCOUNT_ID είναι 32 χαρακτήρες (0-9, a-f), όπως φαίνεται στο Cloudflare',
    ),
    R2_ACCESS_KEY_ID: optionalText,
    R2_SECRET_ACCESS_KEY: optionalText,
    R2_BUCKET: optionalText,
    // Προαιρετικό: άλλο endpoint, π.χ. για bucket στην ΕΕ (EU jurisdiction):
    // https://<account>.eu.r2.cloudflarestorage.com
    R2_ENDPOINT: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z
        .url({ protocol: /^https?$/, error: 'Το R2_ENDPOINT πρέπει να είναι διεύθυνση http(s)' })
        .optional(),
    ),

    // Αποστολή email (SMTP), π.χ. οι ειδοποιήσεις για νέα αιτήματα πελατών.
    // ΟΛΑ προαιρετικά: αν λείπουν, τα email δεν φεύγουν αλλά γράφονται στην
    // κονσόλα του server (ανάπτυξη, tests). Ο κωδικός μπαίνει ΜΟΝΟ στο .env.
    SMTP_HOST: optionalText,
    // 587 (STARTTLS, η συνηθισμένη) ή 465 (SSL). Χωρίς τιμή: 587.
    SMTP_PORT: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.coerce
        .number({ error: 'Το SMTP_PORT είναι αριθμός θύρας, π.χ. 587' })
        .int()
        .min(1)
        .max(65535)
        .optional(),
    ),
    SMTP_USER: optionalText,
    SMTP_PASS: optionalText,
    // Ο αποστολέας των email, π.χ. no-reply@vardalisgaz.gr. Πρέπει να ανήκει
    // στο domain του SMTP, αλλιώς τα email πάνε στα spam.
    EMAIL_FROM: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.email({ error: 'Το EMAIL_FROM πρέπει να είναι διεύθυνση email' }).optional(),
    ),
  })
  // Μισή ρύθμιση του R2 είναι σχεδόν σίγουρα λάθος (π.χ. ξεχάστηκε ένα κλειδί):
  // σταματάμε με καθαρό μήνυμα, αντί να αποτύχει αργότερα το ανέβασμα εικόνων.
  .superRefine((env, ctx) => {
    const missing = R2_KEYS.filter((key) => !env[key])
    if (missing.length > 0 && missing.length < R2_KEYS.length) {
      ctx.addIssue({
        code: 'custom',
        path: [missing[0]],
        message: `Για το Cloudflare R2 χρειάζονται και τα 4 κλειδιά. Λείπουν: ${missing.join(', ')}`,
      })
    }

    // Το ίδιο για το SMTP: ή όλα τα στοιχεία σύνδεσης, ή κανένα.
    const smtpMissing = SMTP_KEYS.filter((key) => !env[key])
    if (smtpMissing.length > 0 && smtpMissing.length < SMTP_KEYS.length) {
      ctx.addIssue({
        code: 'custom',
        path: [smtpMissing[0]],
        message: `Για την αποστολή email χρειάζονται τα ${SMTP_KEYS.join(', ')}. Λείπουν: ${smtpMissing.join(', ')}`,
      })
    }
  })

/** Ο τύπος TypeScript που προκύπτει αυτόματα από το σχήμα. */
export type Env = z.infer<typeof envSchema>

/**
 * Επικυρώνει ένα αντικείμενο μεταβλητών περιβάλλοντος.
 * Αν κάτι λείπει ή είναι λάθος, πετά Error με ΟΛΑ τα προβλήματα μαζί
 * (ένα ανά γραμμή), ώστε να διορθωθούν με μία προσπάθεια.
 */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source)

  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n')
    throw new Error(`Μη έγκυρες μεταβλητές περιβάλλοντος:\n${problems}\nΔες το .env.example.`)
  }

  return result.data
}
