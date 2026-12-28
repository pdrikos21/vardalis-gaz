/**
 * Έλεγχος υγείας του site (κύμα 9.1): απαντά αν ο server ζει ΚΑΙ μιλά με τη
 * βάση. Τον ρωτούν:
 *  - το Docker (HEALTHCHECK του Dockerfile), για να ξέρει αν το container
 *    είναι "healthy",
 *  - η υπηρεσία παρακολούθησης (κύμα 9.4), που στέλνει email αν πέσει το site.
 *
 * Είναι φτηνός (ένα "select 1") και δεν λέει τίποτα για το εσωτερικό του
 * server: μόνο "ok" ή "error", ώστε να μη βοηθά κάποιον που ψάχνει αδυναμίες.
 */
import type { PostgresAdapter } from '@payloadcms/db-postgres'
import { sql } from '@payloadcms/db-postgres/drizzle'
import type { Payload } from 'payload'

/** Αν η βάση δεν απαντήσει μέσα σε τόσο χρόνο, το site θεωρείται άρρωστο. */
export const HEALTH_TIMEOUT_MS = 3000

export type HealthStatus = 'ok' | 'error'

/** Τρέχει το check, αλλά τα παρατά μετά από timeoutMs (κρεμασμένη βάση = error). */
export async function withTimeout<T>(work: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), timeoutMs)
  })
  try {
    return await Promise.race([work, timeout])
  } finally {
    clearTimeout(timer)
  }
}

/** Ρωτά τη βάση ένα "select 1". Οποιοδήποτε σφάλμα ή καθυστέρηση = 'error'. */
export async function checkHealth(
  payload: Payload,
  timeoutMs: number = HEALTH_TIMEOUT_MS,
): Promise<HealthStatus> {
  try {
    const db = payload.db as unknown as PostgresAdapter
    await withTimeout(db.drizzle.execute(sql`select 1`), timeoutMs)
    return 'ok'
  } catch {
    return 'error'
  }
}

/** Η απάντηση του /api/health: 200 αν όλα καλά, 503 αν όχι, ποτέ από cache. */
export function healthResponse(status: HealthStatus): Response {
  return Response.json(
    { status },
    {
      status: status === 'ok' ? 200 : 503,
      headers: { 'Cache-Control': 'no-store' },
    },
  )
}
