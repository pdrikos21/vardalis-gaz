/**
 * Ποιος βλέπει πρόχειρα: ΜΟΝΟ συνδεδεμένος χρήστης του CMS, και ΜΟΝΟ όταν
 * έχει ανοίξει την προεπισκόπηση (draft mode του Next.js, από το /preview).
 * Οι επισκέπτες βλέπουν πάντα μόνο τα δημοσιευμένα.
 *
 * Διπλός έλεγχος: το cookie του draft mode από μόνο του ΔΕΝ αρκεί, γιατί
 * σε κάθε αίτημα επιβεβαιώνεται και η σύνδεση στο CMS (cookie του Payload).
 */
import config from '@payload-config'
import { draftMode, headers } from 'next/headers'
import { getPayload } from 'payload'
import { cache } from 'react'

/** Ο χρήστης της προεπισκόπησης, ή null για κανονικό επισκέπτη. */
export const getPreviewUser = cache(async () => {
  const { isEnabled } = await draftMode()
  if (!isEnabled) return null
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  return user ?? null
})
