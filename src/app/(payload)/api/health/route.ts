/**
 * GET /api/health: ζει το site και μιλά με τη βάση; (κύμα 9.1)
 * 200 {"status":"ok"} ή 503 {"status":"error"}. Η λογική είναι στο
 * src/lib/health.ts. Δεν περνά από το proxy.ts (το /api εξαιρείται).
 */
import config from '@payload-config'
import { getPayload } from 'payload'

import { checkHealth, healthResponse } from '@/lib/health'

// Κάθε φορά από την αρχή: ένα αποθηκευμένο "ok" δεν θα έλεγε τίποτα.
export const dynamic = 'force-dynamic'

export async function GET(): Promise<Response> {
  try {
    const payload = await getPayload({ config })
    return healthResponse(await checkHealth(payload))
  } catch {
    // Ούτε το Payload δεν ξεκίνησε (π.χ. η βάση είναι κάτω από την αρχή).
    return healthResponse('error')
  }
}
