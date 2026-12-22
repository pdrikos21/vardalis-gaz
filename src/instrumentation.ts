/**
 * Instrumentation του Next.js: κώδικας που τρέχει μαζί με τον server.
 *
 * onRequestError: το Next.js το καλεί για ΚΑΘΕ σφάλμα του server (σελίδα,
 * Server Action, API). Το σφάλμα γράφεται στη συλλογή "Σφάλματα" του admin
 * (lib/error-log.ts), ώστε να το βλέπουμε χωρίς να ψάχνουμε στα logs.
 * Το "δεν βρέθηκε" (404) και οι ανακατευθύνσεις δεν είναι σφάλματα: δεν
 * φτάνουν εδώ.
 */
import type { Instrumentation } from 'next'

export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  // Μόνο στον Node.js server (όχι στο edge runtime, όπου δεν υπάρχει βάση).
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  try {
    const [{ getPayload }, { default: config }, { reportServerError }] = await Promise.all([
      import('payload'),
      import('@payload-config'),
      import('./lib/error-log'),
    ])
    await reportServerError(await getPayload({ config }), error, request, context)
  } catch (failure) {
    // Π.χ. η βάση δεν απαντά: τουλάχιστον στο log του server.
    console.error('[error-log] Το σφάλμα δεν καταγράφηκε.', failure)
  }
}
