'use server'

/**
 * Server Action της φόρμας επικοινωνίας: τρέχει ΜΟΝΟ στον server.
 *
 * Καταχωρίζει το αίτημα (submitInquiry) και απαντά αμέσως στον επισκέπτη.
 * Τα email φεύγουν ΜΕΤΑ την απάντηση (after), ώστε ένας αργός server email
 * να μην καθυστερεί ποτέ τον πελάτη.
 */
import config from '@payload-config'
import { headers } from 'next/headers'
import { after } from 'next/server'
import { getPayload } from 'payload'

import { env } from '@/lib/env'
import type { InquiryState } from '@/lib/inquiry'
import { purgeOldInquiries } from '@/lib/inquiry-admin'
import { clientIp, createFormToken, MIN_FILL_MS } from '@/lib/spam'
import { deliverInquiryEmails, submitInquiry } from '@/lib/submit-inquiry'

export async function sendInquiry(
  previous: InquiryState,
  formData: FormData,
): Promise<InquiryState> {
  const payload = await getPayload({ config })
  const result = await submitInquiry(formData, {
    payload,
    secret: env.PAYLOAD_SECRET,
    ip: clientIp(await headers()),
  })

  const now = Date.now()
  const attempt = previous.attempt + 1
  // Νέο εισιτήριο σε κάθε απάντηση. Μετά από πρόβλημα με το εισιτήριο, το
  // νέο ισχύει αμέσως: ο άνθρωπος που ξαναπατά "Αποστολή" δεν περιμένει.
  const token = createFormToken(
    env.PAYLOAD_SECRET,
    result.status === 'retry' ? now - MIN_FILL_MS : now,
  )

  switch (result.status) {
    case 'ok':
      // Μετά την απάντηση: τα email, και η διαγραφή αιτημάτων που πέρασαν το
      // όριο διατήρησης (GDPR). Έτσι δεν χρειάζεται χρονοπρογραμματιστής.
      after(async () => {
        await deliverInquiryEmails(payload, result.id, { siteUrl: env.SITE_URL })
        await purgeOldInquiries(payload)
      })
      return {
        status: 'success',
        token,
        attempt,
        reference: result.reference,
        phone: result.phone,
        email: result.email,
      }
    case 'duplicate':
      // Το ίδιο αίτημα είχε ήδη σωθεί (διπλό κλικ, επανάληψη): η ίδια
      // επιβεβαίωση, ΧΩΡΙΣ νέα email.
      return {
        status: 'success',
        token,
        attempt,
        reference: result.reference,
        phone: result.phone,
        email: result.email,
      }
    case 'spam':
      // Το bot βλέπει "επιτυχία" και δεν ξαναδοκιμάζει.
      return { status: 'success', token, attempt }
    case 'invalid':
      return { status: 'error', token, attempt, errors: result.errors, values: result.values }
    default:
      return { status: 'error', token, attempt, message: result.message, values: result.values }
  }
}
