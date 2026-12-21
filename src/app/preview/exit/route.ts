/**
 * /preview/exit: κλείνει την προεπισκόπηση και γυρίζει στην ίδια σελίδα
 * (από το Referer), όπως τη βλέπουν οι επισκέπτες. Σε κάθε άλλη περίπτωση,
 * στην αρχική.
 */
import { draftMode } from 'next/headers'
import { redirect } from 'next/navigation'

import { safePreviewPath } from '@/lib/preview'

export async function GET(request: Request) {
  ;(await draftMode()).disable()
  const referer = request.headers.get('referer')
  let path: string | null = null
  if (referer) {
    try {
      const from = new URL(referer)
      // Μόνο αν ο σύνδεσμος πατήθηκε στο ίδιο site.
      if (from.host === new URL(request.url).host) path = safePreviewPath(from.pathname)
    } catch {
      // Άκυρο Referer: απλώς στην αρχική.
    }
  }
  redirect(path ?? '/')
}
