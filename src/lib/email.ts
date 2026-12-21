/**
 * Αποστολή email του CMS (π.χ. οι ειδοποιήσεις για νέα αιτήματα πελατών).
 *
 *  - Με SMTP στο .env: τα email φεύγουν πραγματικά, μέσω του παρόχου email
 *    της εταιρείας (nodemailer). Θύρα 465 = SSL από την αρχή, οποιαδήποτε
 *    άλλη (587) = STARTTLS. Η σύνδεση ελέγχεται μία φορά στην εκκίνηση.
 *  - Χωρίς SMTP (ανάπτυξη, tests, CI): ΔΕΝ ορίζεται adapter, και το Payload
 *    γράφει κάθε email στην κονσόλα του server αντί να το στείλει. Έτσι
 *    κανένα δοκιμαστικό email δεν φτάνει ποτέ σε πραγματικό πελάτη.
 */
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'

import type { Env } from './env/schema'

/** Το όνομα του αποστολέα όπως το βλέπει ο παραλήπτης. */
export const EMAIL_FROM_NAME = 'Vardalis Gaz'

/** Η θύρα SMTP αν δεν δοθεί: 587 (STARTTLS), η συνηθισμένη. */
export const DEFAULT_SMTP_PORT = 587

/** Είναι ρυθμισμένη η αποστολή; (Το σχήμα εγγυάται: ή όλα, ή κανένα.) */
export function isEmailConfigured(env: Env): boolean {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS && env.EMAIL_FROM)
}

/** Ο email adapter του Payload, ή undefined (= email στην κονσόλα). */
export function emailAdapter(env: Env) {
  if (!isEmailConfigured(env)) return undefined
  const port = env.SMTP_PORT ?? DEFAULT_SMTP_PORT
  return nodemailerAdapter({
    defaultFromAddress: env.EMAIL_FROM!,
    defaultFromName: EMAIL_FROM_NAME,
    transportOptions: {
      host: env.SMTP_HOST,
      port,
      // 465: κρυπτογράφηση από την αρχή. 587: ξεκινά απλή και αναβαθμίζεται
      // (STARTTLS), και με requireTLS δεν στέλνει ποτέ χωρίς κρυπτογράφηση.
      secure: port === 465,
      requireTLS: port !== 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    },
  })
}
