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

export const envSchema = z.object({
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
