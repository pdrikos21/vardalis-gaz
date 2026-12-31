/**
 * Η καταχώριση ενός αιτήματος από τη φόρμα του site, σε δύο χρόνους:
 *
 *  1. submitInquiry: έλεγχοι (στοιχεία, spam, όριο) και αποθήκευση στο CMS.
 *     Γρήγορο: ο επισκέπτης βλέπει αμέσως "Λάβαμε το αίτημά σας".
 *  2. deliverInquiryEmails: τα email (εταιρεία, πελάτης), ΜΕΤΑ την απάντηση
 *     στον επισκέπτη. Αν ο server email αργεί ή πέσει, το αίτημα έχει ήδη
 *     σωθεί: δεν χάνεται ποτέ πελάτης. Το αποτέλεσμα γράφεται στο αίτημα
 *     ("Email: Στάλθηκαν / Απέτυχαν"), ώστε η εταιρεία να το βλέπει.
 *
 * Το αίτημα γράφεται με overrideAccess: ο επισκέπτης δεν έχει δικαίωμα
 * εγγραφής στη συλλογή. Μόνο αυτός ο κώδικας, μετά τους ελέγχους.
 *
 * Διπλή αποστολή (κύμα 9.12): η φόρμα στέλνει έναν κωδικό αποστολής
 * (requestId), ίδιο σε κάθε ξαναπάτημα του ίδιου αιτήματος. Αν υπάρχει ήδη
 * αίτημα με αυτόν τον κωδικό (π.χ. διπλό κλικ, επανάληψη μετά από timeout),
 * δεν σώζεται δεύτερο: ο επισκέπτης βλέπει την ίδια επιβεβαίωση και τα email
 * ΔΕΝ ξαναφεύγουν. Ο μοναδικός περιορισμός της βάσης πιάνει και τις δύο
 * αποστολές που φτάνουν ταυτόχρονα.
 * ΜΟΝΟ για τον server.
 */
import type { Payload } from 'payload'

import { companyEmail, customerEmail, type InquiryEmailData } from './inquiry-email'
import {
  inquiryReference,
  parseInquiry,
  parseRequestId,
  REQUEST_ID_FIELD,
  type InquiryErrors,
  type InquiryValues,
} from './inquiry'
import { safePreviewPath } from './preview'
import { checkFormToken, hashIp, HONEYPOT_FIELD, looksLikeSpam, RATE_LIMIT } from './spam'

type FormLike = { get(name: string): FormDataEntryValue | null }

export interface SubmitContext {
  payload: Payload
  /** Το μυστικό του server (υπογραφή εισιτηρίου, αποτύπωμα IP). */
  secret: string
  ip: string
  now?: number
}

export type SubmitResult =
  /** Αποθηκεύτηκε: στείλε τα email με το deliverInquiryEmails. */
  | { status: 'ok'; id: number; reference: string; phone: string; email: string | null }
  /** Το ίδιο αίτημα είχε ήδη σωθεί: ίδια επιβεβαίωση, ΧΩΡΙΣ νέα email. */
  | { status: 'duplicate'; id: number; reference: string; phone: string; email: string | null }
  /** Spam: ο επισκέπτης βλέπει "επιτυχία", αλλά δεν ειδοποιείται κανείς. */
  | { status: 'spam' }
  | { status: 'invalid'; errors: InquiryErrors; values: InquiryValues }
  /** Πρόβλημα με το εισιτήριο της φόρμας: ξαναπατά "Αποστολή" (νέο εισιτήριο). */
  | { status: 'retry'; message: string; values: InquiryValues }
  | { status: 'limited'; message: string; values: InquiryValues }

export const RETRY_MESSAGE = 'Το αίτημα δεν στάλθηκε ακόμα. Πατήστε ξανά "Αποστολή".'
export const EXPIRED_MESSAGE =
  'Η σελίδα έμεινε ανοιχτή πολλή ώρα. Τα στοιχεία σας είναι στη θέση τους: πατήστε ξανά "Αποστολή".'
export const LIMITED_MESSAGE =
  'Λάβαμε ήδη αρκετά μηνύματα από αυτή τη σύνδεση. Δοκιμάστε ξανά σε λίγα λεπτά ή καλέστε μας.'

/** Το αίτημα που έχει ήδη σωθεί με αυτόν τον κωδικό αποστολής, ως "duplicate". */
async function findDuplicate(
  payload: Payload,
  requestId: string,
): Promise<Extract<SubmitResult, { status: 'duplicate' }> | null> {
  const { docs } = await payload.find({
    collection: 'inquiries',
    where: { requestId: { equals: requestId } },
    limit: 1,
    depth: 0,
    select: { phone: true, email: true },
    overrideAccess: true,
  })
  const doc = docs[0]
  if (!doc) return null
  return {
    status: 'duplicate',
    id: doc.id,
    reference: inquiryReference(doc.id),
    phone: doc.phone,
    email: doc.email ?? null,
  }
}

/** Το slug υπηρεσίας σε υπηρεσία του CMS (μόνο δημοσιευμένη), ή null. */
async function findServiceId(payload: Payload, slug: string | null): Promise<number | null> {
  if (!slug) return null
  const { docs } = await payload.find({
    collection: 'services',
    where: { slug: { equals: slug } },
    limit: 1,
    depth: 0,
    select: { slug: true },
    overrideAccess: false,
    draft: false,
  })
  return docs[0]?.id ?? null
}

/** Πόσα αιτήματα έστειλε το ίδιο αποτύπωμα IP μέσα στο παράθυρο του ορίου. */
async function recentCount(payload: Payload, ipHash: string, now: number): Promise<number> {
  const { totalDocs } = await payload.count({
    collection: 'inquiries',
    where: {
      and: [
        { ipHash: { equals: ipHash } },
        { createdAt: { greater_than: new Date(now - RATE_LIMIT.windowMs).toISOString() } },
      ],
    },
    overrideAccess: true,
  })
  return totalDocs
}

export async function submitInquiry(form: FormLike, ctx: SubmitContext): Promise<SubmitResult> {
  const { payload, secret, ip } = ctx
  const now = ctx.now ?? Date.now()

  // 1. Παγίδα: μόνο ένα bot συμπληρώνει το κρυφό πεδίο. Δεν σώζεται τίποτα.
  const honeypot = form.get(HONEYPOT_FIELD)
  if (typeof honeypot === 'string' && honeypot.trim() !== '') return { status: 'spam' }

  // 2. Τα στοιχεία: πρώτα αυτά, ώστε ο άνθρωπος να δει όλα τα λάθη μαζί.
  const parsed = parseInquiry(form)
  if (!parsed.ok) return { status: 'invalid', errors: parsed.errors, values: parsed.values }
  const { data } = parsed
  const values: InquiryValues = {
    kind: data.kind,
    name: data.name,
    phone: data.phone,
    email: data.email ?? '',
    area: data.area ?? '',
    service: data.serviceSlug ?? '',
    message: data.message,
  }

  // 3. Το εισιτήριο: γνήσιο, όχι "αστραπιαίο" και όχι πολύ παλιό.
  const token = form.get('token')
  const check = checkFormToken(typeof token === 'string' ? token : null, secret, now)
  if (check === 'expired') return { status: 'retry', message: EXPIRED_MESSAGE, values }
  if (check !== 'ok') return { status: 'retry', message: RETRY_MESSAGE, values }

  // 4. Το ίδιο αίτημα ξανά (διπλό κλικ, επανάληψη): η ίδια επιβεβαίωση.
  //    Πριν από το όριο: ένα ξαναπάτημα δεν "τρώει" αιτήματα από το όριο.
  const requestId = parseRequestId(form.get(REQUEST_ID_FIELD))
  if (requestId) {
    const duplicate = await findDuplicate(payload, requestId)
    if (duplicate) return duplicate
  }

  // 5. Όριο ανά σύνδεση (μετρά και όσα κρίθηκαν spam).
  const ipHash = hashIp(ip, secret)
  if ((await recentCount(payload, ipHash, now)) >= RATE_LIMIT.max) {
    return { status: 'limited', message: LIMITED_MESSAGE, values }
  }

  // 6. Αποθήκευση. Ύποπτο περιεχόμενο: σώζεται ως "spam", χωρίς email.
  const spam = looksLikeSpam(data.message)
  const page = safePreviewPath(form.get('page'))
  let doc
  try {
    doc = await payload.create({
      collection: 'inquiries',
      data: {
        kind: data.kind,
        name: data.name,
        phone: data.phone,
        email: data.email,
        area: data.area,
        service: await findServiceId(payload, data.serviceSlug),
        message: data.message,
        page: page ? page.slice(0, 300) : null,
        status: spam ? 'spam' : 'new',
        emailStatus: spam ? 'skipped' : 'pending',
        requestId,
        ipHash,
      },
      overrideAccess: true,
    })
  } catch (error) {
    // Δύο αποστολές του ίδιου αιτήματος ταυτόχρονα: η δεύτερη "σκοντάφτει"
    // στον μοναδικό κωδικό. Αν το αίτημα υπάρχει πια, είναι επανάληψη.
    const duplicate = requestId ? await findDuplicate(payload, requestId) : null
    if (duplicate) return duplicate
    throw error
  }

  if (spam) return { status: 'spam' }
  return {
    status: 'ok',
    id: doc.id,
    reference: inquiryReference(doc.id),
    phone: data.phone,
    email: data.email,
  }
}

/** Το πρώτο κείμενο που δεν είναι κενό. */
function firstText(...values: Array<string | null | undefined>): string | null {
  for (const value of values) if (value?.trim()) return value.trim()
  return null
}

/**
 * Στέλνει τα email ενός αποθηκευμένου αιτήματος και γράφει το αποτέλεσμα.
 * Δεν πετά ποτέ σφάλμα: ό,τι πάει στραβά καταγράφεται στο log του server.
 */
export async function deliverInquiryEmails(
  payload: Payload,
  id: number,
  { siteUrl }: { siteUrl: string },
): Promise<'sent' | 'partial' | 'failed' | 'skipped'> {
  let outcome: 'sent' | 'partial' | 'failed' | 'skipped' = 'failed'
  try {
    const [inquiry, contact, settings] = await Promise.all([
      payload.findByID({ collection: 'inquiries', id, depth: 1, overrideAccess: true }),
      payload.findGlobal({ slug: 'contact', depth: 0, overrideAccess: true }),
      payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true }),
    ])

    const service = typeof inquiry.service === 'object' ? inquiry.service : null
    const data: InquiryEmailData = {
      id: inquiry.id,
      kind: inquiry.kind,
      name: inquiry.name,
      phone: inquiry.phone,
      email: inquiry.email ?? null,
      area: inquiry.area ?? null,
      serviceTitle: service?.title ?? null,
      message: inquiry.message,
      page: inquiry.page ?? null,
    }
    // Παραλήπτης: το ΠΡΩΤΟ email στο CMS (Επικοινωνία & ωράριο).
    const companyTo = firstText(contact.emails?.[0]?.email)
    const phone = firstText(contact.phones?.[0]?.number)
    const siteName = firstText(settings.siteName) ?? 'Vardalis Gaz'

    const messages = [
      companyTo ? { role: 'company', email: companyEmail(data, { to: companyTo, siteUrl }) } : null,
      { role: 'customer', email: customerEmail(data, { siteName, phone }) },
    ].filter((item) => item?.email) as Array<{
      role: 'company' | 'customer'
      email: NonNullable<ReturnType<typeof customerEmail>>
    }>

    if (messages.length === 0) {
      outcome = 'skipped'
    } else {
      const results = await Promise.allSettled(
        messages.map(({ email }) => payload.sendEmail(email)),
      )
      results.forEach((result, index) => {
        if (result.status === 'rejected') {
          payload.logger.error({
            err: result.reason,
            msg: `Αίτημα ${id}: απέτυχε το email (${messages[index].role}).`,
          })
        }
      })
      const failed = results.filter((result) => result.status === 'rejected').length
      // Όλα στάλθηκαν ΚΑΙ ειδοποιήθηκε η εταιρεία: "sent". Κανένα: "failed".
      // Οτιδήποτε ενδιάμεσο (ή χωρίς email εταιρείας στο CMS): "partial".
      if (failed === results.length) outcome = 'failed'
      else if (failed === 0 && companyTo) outcome = 'sent'
      else outcome = 'partial'
    }
  } catch (error) {
    payload.logger.error({ err: error, msg: `Αίτημα ${id}: σφάλμα στην αποστολή των email.` })
    outcome = 'failed'
  }

  try {
    await payload.update({
      collection: 'inquiries',
      id,
      data: { emailStatus: outcome },
      overrideAccess: true,
    })
  } catch (error) {
    payload.logger.error({ err: error, msg: `Αίτημα ${id}: δεν γράφτηκε η κατάσταση των email.` })
  }
  return outcome
}
