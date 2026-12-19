/**
 * Ρυθμίσεις αποθήκευσης αρχείων: Cloudflare R2 ή τοπικός δίσκος.
 *
 * Το R2 είναι αποθήκευση αρχείων στο cloud, συμβατή με το Amazon S3, χωρίς
 * χρέωση για τη μεταφορά δεδομένων προς τους επισκέπτες. Στην παραγωγή οι
 * εικόνες ΔΕΝ πρέπει να ζουν μέσα στο container: σε κάθε νέα έκδοση του site
 * το container ξαναφτιάχνεται και ό,τι είχε μέσα του χάνεται.
 *
 * Καθαρή συνάρτηση (χωρίς Payload), ώστε να ελέγχεται με unit tests.
 */
import type { Env } from './env/schema'

export interface R2Settings {
  bucket: string
  endpoint: string
  accessKeyId: string
  secretAccessKey: string
}

/** Οι ρυθμίσεις του R2, ή null αν δεν έχει ρυθμιστεί (τότε: τοπικός δίσκος). */
export function r2Settings(env: Env): R2Settings | null {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_ENDPOINT } = env
  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET) return null
  return {
    bucket: R2_BUCKET,
    endpoint: R2_ENDPOINT ?? `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
  }
}
