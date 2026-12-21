/**
 * Τα δύο email κάθε νέου αιτήματος:
 *  1. Ειδοποίηση στην εταιρεία, με όλα τα στοιχεία και link στο CMS.
 *     "Απάντηση" (Reply) στο email πηγαίνει κατευθείαν στον πελάτη.
 *  2. Επιβεβαίωση στον πελάτη (μόνο αν έδωσε email): λάβαμε το αίτημα,
 *     με τον αριθμό του και το τηλέφωνο για ό,τι επείγει.
 *
 * Καθαρές συναρτήσεις: φτιάχνουν μόνο το περιεχόμενο (θέμα, κείμενο, HTML).
 * Η αποστολή γίνεται στο submit-inquiry.ts. Κάθε email έχει ΚΑΙ απλό κείμενο
 * (για κάθε πρόγραμμα email) ΚΑΙ HTML. Όλα τα στοιχεία του πελάτη
 * "καθαρίζονται" (escape) πριν μπουν στο HTML: ένα όνομα σαν "<script>"
 * εμφανίζεται ως κείμενο, δεν εκτελείται.
 */
import { INQUIRY_KIND_LABELS, inquiryReference, type InquiryKind } from './inquiry'

export interface InquiryEmailData {
  id: number
  kind: InquiryKind
  name: string
  phone: string
  email: string | null
  area: string | null
  serviceTitle: string | null
  message: string
  /** Η σελίδα από όπου στάλθηκε (π.χ. "/epikoinonia"). */
  page: string | null
}

export interface EmailMessage {
  to: string
  subject: string
  text: string
  html: string
  replyTo?: string
}

/** Ασφαλές κείμενο μέσα σε HTML. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** Κείμενο πολλών γραμμών σε HTML: escape και <br> στις αλλαγές γραμμής. */
function htmlLines(value: string): string {
  return escapeHtml(value).replace(/\n/g, '<br>')
}

/** Απλό, ευανάγνωστο HTML: λειτουργεί σε Gmail, Outlook και κινητό. */
function layout(title: string, body: string): string {
  return [
    '<!doctype html><html lang="el"><body style="margin:0;padding:24px;background:#f4f6f8;',
    'font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#0c192c">',
    '<div style="max-width:560px;margin:0 auto;background:#ffffff;border-top:4px solid #103d77;padding:24px">',
    `<h1 style="margin:0 0 16px;font-size:20px;color:#103d77">${escapeHtml(title)}</h1>`,
    body,
    '</div></body></html>',
  ].join('')
}

function row(label: string, value: string): string {
  return (
    `<tr><th align="left" valign="top" style="padding:6px 12px 6px 0;color:#56677d;font-weight:normal;white-space:nowrap">${escapeHtml(label)}</th>` +
    `<td style="padding:6px 0">${value}</td></tr>`
  )
}

/** Τα στοιχεία του αιτήματος ως ζεύγη (ετικέτα, τιμή), χωρίς τα κενά. */
function details(data: InquiryEmailData): Array<[string, string]> {
  const pairs: Array<[string, string | null]> = [
    ['Είδος', INQUIRY_KIND_LABELS[data.kind]],
    ['Όνομα', data.name],
    ['Τηλέφωνο', data.phone],
    ['Email', data.email],
    ['Περιοχή', data.area],
    ['Υπηρεσία', data.serviceTitle],
  ]
  return pairs.filter((pair): pair is [string, string] => Boolean(pair[1]))
}

/** Ειδοποίηση προς την εταιρεία. */
export function companyEmail(
  data: InquiryEmailData,
  { to, siteUrl }: { to: string; siteUrl: string },
): EmailMessage {
  const reference = inquiryReference(data.id)
  const adminUrl = `${siteUrl.replace(/\/+$/, '')}/admin/collections/inquiries/${data.id}`
  const subject = `Νέο αίτημα ${reference}: ${INQUIRY_KIND_LABELS[data.kind]} από ${data.name}`
  const pairs = details(data)

  const text = [
    `Νέο αίτημα ${reference} από τη φόρμα του site.`,
    '',
    ...pairs.map(([label, value]) => `${label}: ${value}`),
    '',
    'Μήνυμα:',
    data.message,
    '',
    data.page ? `Σελίδα: ${data.page}` : null,
    `Στο CMS: ${adminUrl}`,
  ]
    .filter((line) => line !== null)
    .join('\n')

  const telHref = `tel:${data.phone.replace(/[^\d+]/g, '')}`
  const html = layout(
    `Νέο αίτημα ${reference}`,
    [
      '<table role="presentation" style="border-collapse:collapse;margin-bottom:16px">',
      ...pairs.map(([label, value]) =>
        label === 'Τηλέφωνο'
          ? row(label, `<a href="${escapeHtml(telHref)}">${escapeHtml(value)}</a>`)
          : row(label, escapeHtml(value)),
      ),
      '</table>',
      `<p style="margin:0 0 4px;color:#56677d">Μήνυμα</p>`,
      `<p style="margin:0 0 24px;padding:12px;background:#f4f6f8">${htmlLines(data.message)}</p>`,
      `<p style="margin:0"><a href="${escapeHtml(adminUrl)}" style="color:#103d77;font-weight:bold">Άνοιγμα στο CMS</a></p>`,
    ].join(''),
  )

  return { to, subject, text, html, ...(data.email ? { replyTo: data.email } : {}) }
}

/** Επιβεβαίωση προς τον πελάτη. null αν δεν έδωσε email. */
export function customerEmail(
  data: InquiryEmailData,
  { siteName, phone }: { siteName: string; phone: string | null },
): EmailMessage | null {
  if (!data.email) return null
  const reference = inquiryReference(data.id)
  const subject = `Λάβαμε το αίτημά σας ${reference} | ${siteName}`
  const intro = `Σας ευχαριστούμε, ${data.name}. Λάβαμε το αίτημά σας και θα επικοινωνήσουμε μαζί σας στο ${data.phone}.`
  const urgent = phone ? `Αν κάτι επείγει, καλέστε μας στο ${phone}.` : null

  const text = [
    intro,
    urgent,
    '',
    `Αριθμός αιτήματος: ${reference}`,
    `Είδος: ${INQUIRY_KIND_LABELS[data.kind]}`,
    data.serviceTitle ? `Υπηρεσία: ${data.serviceTitle}` : null,
    '',
    'Το μήνυμά σας:',
    data.message,
    '',
    siteName,
  ]
    .filter((line) => line !== null)
    .join('\n')

  const html = layout(
    'Λάβαμε το αίτημά σας',
    [
      `<p style="margin:0 0 12px">${escapeHtml(intro)}</p>`,
      urgent ? `<p style="margin:0 0 16px">${escapeHtml(urgent)}</p>` : '',
      '<table role="presentation" style="border-collapse:collapse;margin-bottom:16px">',
      row('Αριθμός αιτήματος', `<strong>${escapeHtml(reference)}</strong>`),
      row('Είδος', escapeHtml(INQUIRY_KIND_LABELS[data.kind])),
      data.serviceTitle ? row('Υπηρεσία', escapeHtml(data.serviceTitle)) : '',
      '</table>',
      `<p style="margin:0 0 4px;color:#56677d">Το μήνυμά σας</p>`,
      `<p style="margin:0 0 24px;padding:12px;background:#f4f6f8">${htmlLines(data.message)}</p>`,
      `<p style="margin:0;color:#56677d">${escapeHtml(siteName)}</p>`,
    ].join(''),
  )

  return { to: data.email, subject, text, html }
}
