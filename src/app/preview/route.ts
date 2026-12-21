/**
 * /preview?path=/etaireia: ανοίγει την προεπισκόπηση (draft mode) και πάει
 * στη σελίδα. Το χρησιμοποιεί το Live Preview του admin.
 *
 * - Μόνο για συνδεδεμένους χρήστες του CMS (αλλιώς 401).
 * - Μόνο διαδρομές του ίδιου site (αλλιώς 400): κανείς δεν μπορεί να
 *   χρησιμοποιήσει τον σύνδεσμο για να στείλει κάποιον σε ξένο site.
 */
import config from '@payload-config'
import { draftMode } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'

import { safePreviewPath } from '@/lib/preview'

export async function GET(request: Request) {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!user) {
    return new Response('Η προεπισκόπηση είναι μόνο για συνδεδεμένους χρήστες του CMS.', {
      status: 401,
    })
  }
  const path = safePreviewPath(new URL(request.url).searchParams.get('path'))
  if (!path) return new Response('Μη έγκυρη διαδρομή προεπισκόπησης.', { status: 400 })

  ;(await draftMode()).enable()
  redirect(path)
}
