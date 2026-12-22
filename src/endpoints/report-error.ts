/**
 * Αναφορές σφαλμάτων από τον browser (κύμα 7.3):
 *  - POST /api/error-logs/report: σφάλμα JavaScript (ErrorReporter),
 *  - POST /api/error-logs/csp: παραβίαση του Content-Security-Policy (ο
 *    browser τη στέλνει μόνος του, λόγω του "report-uri").
 *
 * Απαντούν πάντα χωρίς περιεχόμενο (204). Ό,τι δεν μοιάζει με αναφορά
 * απορρίπτεται (400) και πάνω από 30 αναφορές ανά λεπτό από την ίδια
 * σύνδεση αγνοούνται (429): κανείς δεν "γεμίζει" τη βάση με σκουπίδια.
 */
import type { PayloadHandler, PayloadRequest } from 'payload'

import { recordError } from '../lib/error-log'
import {
  type ErrorEntry,
  MAX_REPORT_BYTES,
  parseBrowserReport,
  parseCspReport,
} from '../lib/error-report'
import { env } from '../lib/env'
import { clientIp, hashIp } from '../lib/spam'
import { createRateLimiter, isLocalAddress } from '../lib/visits'

const allow = createRateLimiter(30, 60_000)

const empty = (status: number) => new Response(null, { status })

async function handle(
  req: PayloadRequest,
  parse: (raw: unknown) => ErrorEntry | null,
): Promise<Response> {
  let raw: unknown
  try {
    const text = (await req.text?.()) ?? ''
    if (text.length === 0 || text.length > MAX_REPORT_BYTES) return empty(400)
    raw = JSON.parse(text)
  } catch {
    return empty(400)
  }
  const entry = parse(raw)
  if (!entry) return empty(400)

  const ip = clientIp(req.headers)
  if (!isLocalAddress(ip) && !allow(hashIp(ip, env.PAYLOAD_SECRET))) return empty(429)

  await recordError(req.payload, entry)
  return empty(204)
}

export const reportBrowserError: PayloadHandler = (req) => handle(req, parseBrowserReport)

export const reportCspViolation: PayloadHandler = (req) => handle(req, parseCspReport)
