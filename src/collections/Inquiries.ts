import type { CollectionConfig } from 'payload'

import { authenticated } from '../access/authenticated'
import { isAdmin } from '../access/isAdmin'
import { exportInquiries } from '../endpoints/export-inquiries'
import {
  EMAIL_STATUS_LABELS,
  EMAIL_STATUSES,
  INQUIRY_KIND_LABELS,
  INQUIRY_KINDS,
  INQUIRY_LIMITS,
  INQUIRY_STATUS_LABELS,
  INQUIRY_STATUSES,
} from '../lib/inquiry'

/**
 * Αιτήματα πελατών από τη φόρμα του site (προσφορά, ερώτηση, βλάβη).
 *
 * Ασφάλεια και προσωπικά δεδομένα (GDPR):
 *  - Ο επισκέπτης ΔΕΝ γράφει απευθείας εδώ (ούτε μέσα από το API): το
 *    αίτημα δημιουργείται μόνο από τον server, ΑΦΟΥ περάσει τους ελέγχους
 *    εγκυρότητας και spam (src/lib/submit-inquiry.ts).
 *  - Τα αιτήματα τα βλέπουν μόνο οι συνδεδεμένοι χρήστες του CMS. Διαγραφή
 *    μόνο από τον Διαχειριστή (π.χ. όταν ο πελάτης ζητήσει να σβηστούν τα
 *    στοιχεία του).
 *  - Η διεύθυνση IP δεν αποθηκεύεται: μόνο ένα μη αναστρέψιμο αποτύπωμά της
 *    για το όριο αιτημάτων, κρυφό από το admin.
 */
export const Inquiries: CollectionConfig = {
  slug: 'inquiries',
  labels: {
    singular: 'Αίτημα',
    plural: 'Αιτήματα πελατών',
  },
  admin: {
    group: 'Πελάτες',
    useAsTitle: 'name',
    defaultColumns: ['name', 'kind', 'phone', 'status', 'createdAt'],
    description:
      'Ό,τι στέλνουν οι επισκέπτες από τη φόρμα επικοινωνίας. Αλλάξτε την "Κατάσταση" όσο προχωρά το αίτημα. Τα αιτήματα σβήνονται αυτόματα μετά από 24 μήνες (τα spam μετά από 30 ημέρες).',
    listSearchableFields: ['name', 'phone', 'email', 'area', 'message'],
  },
  // Τα νεότερα πρώτα.
  defaultSort: '-createdAt',
  // GET /api/inquiries/export: τα αιτήματα σε αρχείο CSV (ανοίγει στο Excel),
  // μόνο για συνδεδεμένους. Με ?status=new μόνο τα νέα.
  endpoints: [{ path: '/export', method: 'get', handler: exportInquiries }],
  access: {
    read: authenticated,
    // Ένα τηλεφωνικό αίτημα μπορεί να το καταχωρίσει και ο συντάκτης.
    create: authenticated,
    update: authenticated,
    delete: isAdmin,
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'kind',
          label: 'Είδος',
          type: 'select',
          required: true,
          defaultValue: 'quote',
          options: INQUIRY_KINDS.map((value) => ({ label: INQUIRY_KIND_LABELS[value], value })),
          admin: { width: '50%' },
        },
        {
          name: 'service',
          label: 'Υπηρεσία',
          type: 'relationship',
          relationTo: 'services',
          admin: { width: '50%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'name',
          label: 'Όνομα',
          type: 'text',
          required: true,
          maxLength: INQUIRY_LIMITS.name.max,
          admin: { width: '50%' },
        },
        {
          name: 'phone',
          label: 'Τηλέφωνο',
          type: 'text',
          required: true,
          maxLength: 40,
          admin: { width: '50%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'email',
          label: 'Email',
          type: 'email',
          admin: { width: '50%' },
        },
        {
          name: 'area',
          label: 'Περιοχή',
          type: 'text',
          maxLength: INQUIRY_LIMITS.area.max,
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'message',
      label: 'Μήνυμα',
      type: 'textarea',
      required: true,
      maxLength: INQUIRY_LIMITS.message.max,
    },
    {
      name: 'notes',
      label: 'Εσωτερικές σημειώσεις',
      type: 'textarea',
      admin: {
        description:
          'Μόνο για την εταιρεία, π.χ. "Ραντεβού Τρίτη 10:00". Ο πελάτης δεν τις βλέπει.',
      },
    },

    // ---- Στήλη στο πλάι ----
    {
      name: 'status',
      label: 'Κατάσταση',
      type: 'select',
      required: true,
      defaultValue: 'new',
      index: true,
      options: INQUIRY_STATUSES.map((value) => ({ label: INQUIRY_STATUS_LABELS[value], value })),
      admin: { position: 'sidebar' },
    },
    {
      name: 'emailStatus',
      label: 'Email',
      type: 'select',
      options: EMAIL_STATUSES.map((value) => ({ label: EMAIL_STATUS_LABELS[value], value })),
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: 'Αν στάλθηκαν η ειδοποίηση στην εταιρεία και η επιβεβαίωση στον πελάτη.',
      },
    },
    {
      name: 'page',
      label: 'Σελίδα αποστολής',
      type: 'text',
      maxLength: 300,
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      // Κύμα 9.12: ο κωδικός της αποστολής, που φτιάχνει η φόρμα στον browser.
      // Μοναδικός στη βάση: αν το ίδιο αίτημα φτάσει δύο φορές (διπλό κλικ,
      // επανάληψη μετά από timeout), σώζεται και ειδοποιεί ΜΙΑ φορά. Κρυφό.
      name: 'requestId',
      type: 'text',
      unique: true,
      index: true,
      maxLength: 64,
      admin: { hidden: true },
    },
    {
      // Αποτύπωμα της IP (όχι η IP): μόνο για το όριο αιτημάτων. Κρυφό.
      name: 'ipHash',
      type: 'text',
      index: true,
      maxLength: 64,
      admin: { hidden: true },
    },
  ],
  timestamps: true,
}
