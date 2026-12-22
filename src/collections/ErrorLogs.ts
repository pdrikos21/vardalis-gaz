import type { CollectionConfig } from 'payload'

import { isAdmin } from '../access/isAdmin'
import { reportBrowserError, reportCspViolation } from '../endpoints/report-error'
import { ERROR_SOURCE_LABELS, ERROR_SOURCES } from '../lib/error-report'
import { isAdminUser } from '../lib/roles'

/**
 * Σφάλματα του site (κύμα 7.3): server, browser επισκεπτών, CSP.
 *
 * Μία γραμμή ανά διαφορετικό σφάλμα, με "Πόσες φορές" και "Τελευταία φορά".
 * Τα γράφει ΜΟΝΟ ο server (lib/error-log.ts). Τα βλέπει μόνο ο Διαχειριστής.
 * Όταν διορθωθεί κάτι, σημειώνεται "Διορθώθηκε": αν ξανασυμβεί, ξανανοίγει.
 */
export const ErrorLogs: CollectionConfig = {
  slug: 'error-logs',
  labels: { singular: 'Σφάλμα', plural: 'Σφάλματα' },
  admin: {
    group: 'Διαχείριση',
    useAsTitle: 'message',
    defaultColumns: ['message', 'source', 'path', 'count', 'lastSeen', 'resolved'],
    description:
      'Σφάλματα του site, αυτόματα. Το ίδιο σφάλμα γράφεται μία φορά και μετρά τις επαναλήψεις. Όσα δεν ξανασυμβούν για 30 ημέρες σβήνονται.',
    // Μόνο ο Διαχειριστής βλέπει τη συλλογή στο μενού.
    hidden: ({ user }) => !isAdminUser(user as { role?: string | null }),
  },
  defaultSort: '-lastSeen',
  endpoints: [
    // POST /api/error-logs/report: σφάλμα JavaScript από τον browser.
    { path: '/report', method: 'post', handler: reportBrowserError },
    // POST /api/error-logs/csp: ο browser μπλόκαρε κάτι (Content-Security-Policy).
    { path: '/csp', method: 'post', handler: reportCspViolation },
  ],
  access: {
    read: isAdmin,
    // Μόνο το "Διορθώθηκε" αλλάζει από το admin (και διαγραφή).
    update: isAdmin,
    delete: isAdmin,
    create: () => false,
  },
  fields: [
    {
      name: 'fingerprint',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { hidden: true },
    },
    {
      name: 'message',
      label: 'Μήνυμα',
      type: 'text',
      required: true,
      admin: { readOnly: true },
    },
    {
      name: 'source',
      label: 'Πηγή',
      type: 'select',
      required: true,
      options: ERROR_SOURCES.map((value) => ({ label: ERROR_SOURCE_LABELS[value], value })),
      admin: { readOnly: true },
    },
    { name: 'path', label: 'Σελίδα', type: 'text', admin: { readOnly: true } },
    {
      name: 'detail',
      label: 'Τεχνικές λεπτομέρειες',
      type: 'textarea',
      admin: { readOnly: true },
    },
    {
      name: 'count',
      label: 'Πόσες φορές',
      type: 'number',
      required: true,
      defaultValue: 1,
      admin: { readOnly: true, position: 'sidebar' },
    },
    {
      name: 'firstSeen',
      label: 'Πρώτη φορά',
      type: 'date',
      required: true,
      admin: {
        readOnly: true,
        position: 'sidebar',
        date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd/MM/yyyy HH:mm' },
      },
    },
    {
      name: 'lastSeen',
      label: 'Τελευταία φορά',
      type: 'date',
      required: true,
      index: true,
      admin: {
        readOnly: true,
        position: 'sidebar',
        date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd/MM/yyyy HH:mm' },
      },
    },
    {
      name: 'resolved',
      label: 'Διορθώθηκε',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'Σημειώστε το όταν διορθωθεί. Αν ξανασυμβεί, ξανανοίγει μόνο του.',
      },
    },
  ],
  timestamps: true,
}
