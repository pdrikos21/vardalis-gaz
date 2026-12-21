/**
 * Πλαίσιο "Νέα αιτήματα" στην αρχική του admin (πάνω από τις συλλογές).
 *
 * Το πρώτο που βλέπει η εταιρεία όταν μπαίνει στο CMS: πόσα αιτήματα
 * περιμένουν απάντηση, τα 5 πιο πρόσφατα με τηλέφωνο για κλήση με ένα
 * πάτημα, και κουμπιά για όλη τη λίστα και την εξαγωγή σε Excel.
 *
 * Server component του Payload: διαβάζει απευθείας από τη βάση, με τα
 * δικαιώματα του συνδεδεμένου χρήστη. Τα στυλ χρησιμοποιούν τις μεταβλητές
 * του admin (--theme-*), ώστε να ταιριάζει και στο σκούρο θέμα.
 */
import type { Payload, TypedUser } from 'payload'
import React from 'react'

import { INQUIRY_KIND_LABELS } from '@/lib/inquiry'
import { timeAgo } from '@/lib/inquiry-admin'

type Props = { payload: Payload; user?: TypedUser | null }

const box: React.CSSProperties = {
  marginBottom: 'calc(var(--base) * 2)',
  padding: 'calc(var(--base) * 1.25)',
  border: '1px solid var(--theme-elevation-150)',
  borderRadius: 'var(--style-radius-m)',
  background: 'var(--theme-elevation-0)',
}

const button: React.CSSProperties = {
  display: 'inline-block',
  padding: '0.5rem 1rem',
  borderRadius: 'var(--style-radius-s)',
  border: '1px solid var(--theme-elevation-250)',
  color: 'var(--theme-text)',
  textDecoration: 'none',
  fontWeight: 600,
}

export async function InquiriesDashboard({ payload, user }: Props) {
  if (!user) return null

  const newOnly = { status: { equals: 'new' } } as const
  const [{ totalDocs }, { docs }] = await Promise.all([
    payload.count({ collection: 'inquiries', where: newOnly, overrideAccess: false, user }),
    payload.find({
      collection: 'inquiries',
      where: newOnly,
      sort: '-createdAt',
      limit: 5,
      depth: 0,
      select: { name: true, phone: true, kind: true, createdAt: true },
      overrideAccess: false,
      user,
    }),
  ])

  const admin = payload.config.routes.admin
  const api = payload.config.routes.api
  const listHref = `${admin}/collections/inquiries?where%5Bstatus%5D%5Bequals%5D=new`
  const now = new Date()

  return (
    <section
      aria-labelledby="inquiries-dashboard-title"
      style={box}
      data-testid="inquiries-dashboard"
    >
      <h2 id="inquiries-dashboard-title" style={{ margin: 0, fontSize: '1.25rem' }}>
        {totalDocs === 0
          ? 'Κανένα νέο αίτημα'
          : totalDocs === 1
            ? '1 νέο αίτημα'
            : `${totalDocs} νέα αιτήματα`}
      </h2>

      {docs.length > 0 ? (
        <ul style={{ listStyle: 'none', margin: 'var(--base) 0 0', padding: 0 }}>
          {docs.map((doc) => (
            <li
              key={doc.id}
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.25rem 1rem',
                alignItems: 'baseline',
                padding: '0.6rem 0',
                borderTop: '1px solid var(--theme-elevation-100)',
              }}
            >
              <a href={`${admin}/collections/inquiries/${doc.id}`} style={{ fontWeight: 600 }}>
                {doc.name}
              </a>
              <span>{INQUIRY_KIND_LABELS[doc.kind]}</span>
              <a href={`tel:${doc.phone.replace(/[^\d+]/g, '')}`}>{doc.phone}</a>
              <span style={{ color: 'var(--theme-elevation-500)' }}>
                {timeAgo(doc.createdAt, now)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p style={{ margin: 'calc(var(--base) / 2) 0 0', color: 'var(--theme-elevation-500)' }}>
          Όταν κάποιος στείλει τη φόρμα του site, το αίτημα θα εμφανιστεί εδώ.
        </p>
      )}

      <p style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', margin: 'var(--base) 0 0' }}>
        <a href={listHref} style={button}>
          Όλα τα νέα αιτήματα
        </a>
        {/* download: το αρχείο κατεβαίνει, δεν ανοίγει σε νέα σελίδα. */}
        <a href={`${api}/inquiries/export`} download style={button}>
          Εξαγωγή σε Excel (CSV)
        </a>
      </p>
    </section>
  )
}
