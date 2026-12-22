'use client'

/**
 * Στέλνει στον server τα σφάλματα JavaScript που συμβαίνουν στον browser
 * του επισκέπτη (κύμα 7.3), ώστε να τα βλέπουμε στο admin ("Σφάλματα").
 *
 *  - Μόνο σφάλματα των ΔΙΚΩΝ μας αρχείων: ένα σφάλμα από επέκταση του
 *    browser (π.χ. ad blocker) ή άλλο site δεν μας αφορά.
 *  - Το πολύ 5 ανά σελίδα: ένα σφάλμα σε βρόχο δεν "πλημμυρίζει" τον server.
 *  - Μόνο η σελίδα (χωρίς ?παραμέτρους), το μήνυμα και η θέση στον κώδικα.
 *    Ό,τι μοιάζει με email ή τηλέφωνο σβήνεται (lib/error-report.ts).
 */
import { useEffect } from 'react'

import { ERROR_REPORT_ENDPOINT } from '@/lib/error-report'

const MAX_REPORTS = 5
let sent = 0

/** Στέλνει ένα σφάλμα στο παρασκήνιο. Δεν πετά ποτέ (θα έφτιαχνε νέο σφάλμα). */
export function reportError(message: string, detail = ''): void {
  try {
    if (sent >= MAX_REPORTS) return
    sent += 1
    const body = JSON.stringify({ message, path: window.location.pathname, detail })
    if (navigator.sendBeacon?.(ERROR_REPORT_ENDPOINT, new Blob([body], { type: 'text/plain' }))) {
      return
    }
    void fetch(ERROR_REPORT_ENDPOINT, { method: 'POST', body, keepalive: true }).catch(() => {})
  } catch {
    // Τίποτα: η αναφορά είναι "καλό να υπάρχει", όχι απαραίτητη.
  }
}

/** Είναι από τα δικά μας αρχεία; (ή χωρίς αρχείο, π.χ. inline) */
function isOwnScript(filename: string | undefined): boolean {
  if (!filename) return true
  try {
    return new URL(filename).origin === window.location.origin
  } catch {
    return false
  }
}

export function ErrorReporter() {
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      if (!isOwnScript(event.filename)) return
      const where = event.filename
        ? `${new URL(event.filename).pathname}:${event.lineno}:${event.colno}`
        : ''
      const stack = event.error instanceof Error ? (event.error.stack ?? '') : ''
      reportError(event.message, [where, stack].filter(Boolean).join('\n'))
    }
    const onRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason
      const message = reason instanceof Error ? reason.message : String(reason)
      const stack = reason instanceof Error ? (reason.stack ?? '') : ''
      reportError(`Unhandled promise: ${message}`, stack)
    }
    window.addEventListener('error', onError)
    window.addEventListener('unhandledrejection', onRejection)
    return () => {
      window.removeEventListener('error', onError)
      window.removeEventListener('unhandledrejection', onRejection)
    }
  }, [])

  return null
}
