/**
 * Κεντρική καταγραφή σφαλμάτων: εγγραφή στη βάση (ΜΟΝΟ για τον server).
 *
 * Το ίδιο σφάλμα (ίδια πηγή, μήνυμα και σελίδα) δεν γράφεται 1000 φορές:
 * έχει ένα "αποτύπωμα" και κάθε επανάληψη αυξάνει το "Πόσες φορές" της
 * ίδιας γραμμής και ενημερώνει το "Τελευταία φορά" (upsert, ένα ερώτημα).
 * Αν ξανασυμβεί κάτι που είχε σημειωθεί "Διορθώθηκε", ξαναγίνεται ανοιχτό.
 *
 * Τίποτα εδώ δεν πετά σφάλμα: η καταγραφή ενός σφάλματος δεν πρέπει ΠΟΤΕ
 * να προκαλέσει δεύτερο.
 */
import { createHash } from 'node:crypto'

import type { PostgresAdapter } from '@payloadcms/db-postgres'
import { lt, sql } from '@payloadcms/db-postgres/drizzle'
import type { Payload } from 'payload'

import { ERROR_RETENTION_DAYS, type ErrorEntry, toEntry } from './error-report'

/** Ο πίνακας "error_logs" όπως τον έφτιαξε το Payload, και η σύνδεση Drizzle. */
function errorTable(payload: Payload) {
  const db = payload.db as unknown as PostgresAdapter
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const table = db.tables.error_logs as any
  return { drizzle: db.drizzle, table }
}

/** Το "αποτύπωμα" ενός σφάλματος: ίδιο για την ίδια πηγή, μήνυμα και σελίδα. */
export function errorFingerprint(entry: Pick<ErrorEntry, 'source' | 'message' | 'path'>): string {
  return createHash('sha256')
    .update(`${entry.source}\n${entry.message}\n${entry.path}`)
    .digest('hex')
    .slice(0, 32)
}

// Τα παλιά σφάλματα σβήνονται μία φορά την ημέρα (ανά διεργασία του server).
let lastPurge = 0
const DAY_MS = 24 * 60 * 60 * 1000

/** Γράφει (ή μετρά ξανά) ένα σφάλμα. Επιστρέφει false αν η εγγραφή απέτυχε. */
export async function recordError(
  payload: Payload,
  entry: ErrorEntry,
  now = new Date(),
): Promise<boolean> {
  try {
    const { drizzle, table } = errorTable(payload)
    await drizzle
      .insert(table)
      .values({
        fingerprint: errorFingerprint(entry),
        source: entry.source,
        message: entry.message,
        path: entry.path,
        detail: entry.detail,
        count: '1',
        firstSeen: now,
        lastSeen: now,
        resolved: false,
      })
      .onConflictDoUpdate({
        target: table.fingerprint,
        set: {
          count: sql`${table.count} + 1`,
          lastSeen: now,
          detail: entry.detail,
          resolved: false,
          updatedAt: sql`now()`,
        },
      })
    if (now.getTime() - lastPurge > DAY_MS) {
      lastPurge = now.getTime()
      await purgeOldErrors(payload, now)
    }
    return true
  } catch (error) {
    // Τουλάχιστον στο log του server (π.χ. αν πέσει η βάση).
    payload.logger.error({ err: error, msg: '[error-log] Η καταγραφή σφάλματος απέτυχε.' })
    return false
  }
}

/** Σβήνει τα σφάλματα που δεν ξανασυνέβησαν τις τελευταίες 30 ημέρες. */
export async function purgeOldErrors(payload: Payload, now = new Date()): Promise<void> {
  const { drizzle, table } = errorTable(payload)
  const cutoff = new Date(now.getTime() - ERROR_RETENTION_DAYS * DAY_MS)
  await drizzle.delete(table).where(lt(table.lastSeen, cutoff))
}

/** Τα στοιχεία του αιτήματος που δίνει το Next.js στο onRequestError. */
export interface FailedRequest {
  path: string
  method: string
}

/** Τα στοιχεία της διαδρομής που δίνει το Next.js στο onRequestError. */
export interface FailedContext {
  routerKind: string
  routePath: string
  routeType: string
}

/**
 * Ένα σφάλμα του server (src/instrumentation.ts). Το "digest" είναι ο
 * κωδικός που βλέπει και ο επισκέπτης στη σελίδα σφάλματος: έτσι μια
 * αναφορά πελάτη ("μου έβγαλε σφάλμα 12345") βρίσκεται αμέσως.
 */
export async function reportServerError(
  payload: Payload,
  error: unknown,
  request: FailedRequest,
  context: FailedContext,
): Promise<boolean> {
  const err = error instanceof Error ? error : new Error(String(error))
  const digest = (err as Error & { digest?: string }).digest
  const detail = [
    `${request.method} ${context.routeType} ${context.routePath}`,
    digest ? `Κωδικός (digest): ${digest}` : '',
    err.stack?.split('\n').slice(0, 12).join('\n') ?? '',
  ]
    .filter(Boolean)
    .join('\n')
  return recordError(payload, toEntry('server', err.message, request.path, detail))
}
