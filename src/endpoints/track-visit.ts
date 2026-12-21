/**
 * POST /api/visits/hit: μία μέτρηση από το script του browser.
 *
 * Απαντά πάντα γρήγορα και χωρίς περιεχόμενο (204). ΔΕΝ μετράει:
 *  - τους συνδεδεμένους στο CMS (η εταιρεία δεν "φουσκώνει" τους αριθμούς),
 *  - μηχανές αναζήτησης και εργαλεία (Lighthouse κ.λπ.),
 *  - ό,τι δεν μοιάζει ακριβώς με μέτρηση του δικού μας script (400),
 *  - πάνω από 60 μετρήσεις ανά λεπτό από την ίδια σύνδεση (429). Ο ίδιος
 *    ο υπολογιστής (localhost: ανάπτυξη, tests) εξαιρείται.
 */
import type { PayloadHandler } from 'payload'

import { env } from '../lib/env'
import { clientIp, hashIp } from '../lib/spam'
import { createRateLimiter, isBot, isLocalAddress, MAX_HIT_BYTES, parseHit } from '../lib/visits'
import { purgeOldVisits, recordHit } from '../lib/visits-db'
import { WIZARD_RESULTS } from '../lib/wizard'

const WIZARD_RESULT_IDS: ReadonlySet<string> = new Set(WIZARD_RESULTS.map((result) => result.id))

const allow = createRateLimiter(60, 60_000)

// Τα παλιά σύνολα σβήνονται μία φορά την ημέρα (ανά διεργασία του server).
let lastPurge = 0
const DAY_MS = 24 * 60 * 60 * 1000

const empty = (status: number) => new Response(null, { status })

export const trackVisit: PayloadHandler = async (req) => {
  if (req.user) return empty(204)
  if (isBot(req.headers.get('user-agent'))) return empty(204)

  // Το script στέλνει JSON ως απλό κείμενο (sendBeacon).
  let raw: unknown
  try {
    const text = (await req.text?.()) ?? ''
    if (text.length === 0 || text.length > MAX_HIT_BYTES) return empty(400)
    raw = JSON.parse(text)
  } catch {
    return empty(400)
  }
  const hit = parseHit(raw, WIZARD_RESULT_IDS)
  if (!hit) return empty(400)

  const ip = clientIp(req.headers)
  if (!isLocalAddress(ip) && !allow(hashIp(ip, env.PAYLOAD_SECRET))) return empty(429)

  const now = new Date()
  await recordHit(req.payload, hit, now)
  if (now.getTime() - lastPurge > DAY_MS) {
    lastPurge = now.getTime()
    await purgeOldVisits(req.payload, now)
  }
  return empty(204)
}
