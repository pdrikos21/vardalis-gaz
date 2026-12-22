/**
 * Πλαίσιο "Σφάλματα" στην αρχική του admin (κύμα 7.3), μόνο για τον
 * Διαχειριστή: πόσα ανοιχτά σφάλματα συνέβησαν τις τελευταίες 7 ημέρες,
 * τα 3 πιο πρόσφατα και ένα κουμπί για όλη τη λίστα. Όταν δεν υπάρχει
 * κανένα, μία ήρεμη γραμμή: "όλα καλά".
 *
 * Server component: διαβάζει από τη βάση με τα δικαιώματα του χρήστη.
 */
import type { Payload, TypedUser } from 'payload'
import React from 'react'

import { ERROR_SOURCE_LABELS } from '@/lib/error-report'
import { timeAgo } from '@/lib/inquiry-admin'
import { isAdminUser } from '@/lib/roles'

type Props = { payload: Payload; user?: TypedUser | null }

const WEEK_MS = 7 * 24 * 60 * 60 * 1000

const box: React.CSSProperties = {
  marginBottom: 'calc(var(--base) * 2)',
  padding: 'calc(var(--base) * 1.25)',
  border: '1px solid var(--theme-elevation-150)',
  borderRadius: 'var(--style-radius-m)',
  background: 'var(--theme-elevation-0)',
}

export async function ErrorsDashboard({ payload, user }: Props) {
  if (!user || !isAdminUser(user)) return null

  const now = new Date()
  const { docs, totalDocs } = await payload.find({
    collection: 'error-logs',
    where: {
      and: [
        { resolved: { equals: false } },
        { lastSeen: { greater_than_equal: new Date(now.getTime() - WEEK_MS).toISOString() } },
      ],
    },
    sort: '-lastSeen',
    limit: 3,
    depth: 0,
    select: { message: true, source: true, path: true, count: true, lastSeen: true },
    overrideAccess: false,
    user,
  })

  const admin = payload.config.routes.admin
  const listHref = `${admin}/collections/error-logs?where%5Bresolved%5D%5Bequals%5D=false`

  return (
    <section aria-labelledby="errors-dashboard-title" style={box} data-testid="errors-dashboard">
      <h2 id="errors-dashboard-title" style={{ margin: 0, fontSize: '1.25rem' }}>
        {totalDocs === 0
          ? 'Σφάλματα: κανένα τις τελευταίες 7 ημέρες'
          : `Σφάλματα: ${totalDocs} ανοιχτά τις τελευταίες 7 ημέρες`}
      </h2>

      {docs.length > 0 ? (
        <>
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
                <a
                  href={`${admin}/collections/error-logs/${doc.id}`}
                  style={{ fontWeight: 600, wordBreak: 'break-word' }}
                >
                  {doc.message}
                </a>
                <span>{ERROR_SOURCE_LABELS[doc.source]}</span>
                <span>{doc.path}</span>
                <span style={{ color: 'var(--theme-elevation-500)' }}>
                  {doc.count > 1 ? `${doc.count} φορές, ` : ''}
                  {timeAgo(doc.lastSeen, now)}
                </span>
              </li>
            ))}
          </ul>
          <p style={{ margin: 'var(--base) 0 0' }}>
            <a href={listHref} style={{ fontWeight: 600 }}>
              Όλα τα ανοιχτά σφάλματα
            </a>
          </p>
        </>
      ) : (
        <p style={{ margin: 'calc(var(--base) / 2) 0 0', color: 'var(--theme-elevation-500)' }}>
          Το site λειτουργεί χωρίς προβλήματα. Αν συμβεί κάποιο σφάλμα, θα εμφανιστεί εδώ.
        </p>
      )}
    </section>
  )
}
