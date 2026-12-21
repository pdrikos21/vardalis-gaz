/**
 * GET /api/inquiries/export: τα αιτήματα πελατών σε αρχείο CSV (Excel).
 *
 * Μόνο για συνδεδεμένους χρήστες του CMS: η ανάγνωση γίνεται με τα δικά
 * τους δικαιώματα (overrideAccess: false), όπως στο admin. Με ?status=new
 * μόνο τα νέα (ή όποια άλλη κατάσταση). Το αρχείο δεν αποθηκεύεται σε
 * καμία cache (περιέχει προσωπικά δεδομένα).
 */
import type { PayloadHandler, Where } from 'payload'

import { INQUIRY_STATUSES, type InquiryStatus } from '../lib/inquiry'
import { csvFilename, inquiriesToCsv } from '../lib/inquiry-admin'

/** Όριο ασφαλείας: μια μικρή εταιρεία δεν έχει τόσα αιτήματα σε 24 μήνες. */
const MAX_ROWS = 10_000

export const exportInquiries: PayloadHandler = async (req) => {
  if (!req.user) {
    return Response.json({ message: 'Συνδεθείτε στο CMS για την εξαγωγή.' }, { status: 401 })
  }

  const status = new URL(req.url ?? '', 'http://localhost').searchParams.get('status')
  const where: Where | undefined = INQUIRY_STATUSES.includes(status as InquiryStatus)
    ? { status: { equals: status } }
    : undefined

  const { docs } = await req.payload.find({
    collection: 'inquiries',
    where,
    depth: 1,
    limit: MAX_ROWS,
    pagination: false,
    sort: '-createdAt',
    overrideAccess: false,
    user: req.user,
    req,
  })

  const csv = inquiriesToCsv(
    docs.map((doc) => ({
      id: doc.id,
      createdAt: doc.createdAt,
      kind: doc.kind,
      status: doc.status,
      name: doc.name,
      phone: doc.phone,
      email: doc.email,
      area: doc.area,
      service: typeof doc.service === 'object' ? (doc.service?.title ?? null) : null,
      message: doc.message,
      notes: doc.notes,
    })),
  )

  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${csvFilename()}"`,
      'Cache-Control': 'no-store',
    },
  })
}
