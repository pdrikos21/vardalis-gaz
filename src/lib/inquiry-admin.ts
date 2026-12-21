/**
 * Τα αιτήματα πελατών στην καθημερινή δουλειά της εταιρείας:
 *  - εξαγωγή σε CSV, που ανοίγει σωστά στο ελληνικό Excel,
 *  - "πριν από 2 ώρες" για το πλαίσιο "Νέα αιτήματα" του admin,
 *  - αυτόματη διαγραφή παλιών αιτημάτων (GDPR: τα προσωπικά δεδομένα δεν
 *    κρατιούνται περισσότερο απ' όσο χρειάζεται).
 *
 * Οι μετατροπές είναι καθαρές συναρτήσεις (ελέγχονται με unit tests). Μόνο
 * το purgeOldInquiries μιλά με τη βάση.
 */
import type { Payload } from 'payload'

import {
  INQUIRY_KIND_LABELS,
  INQUIRY_STATUS_LABELS,
  type InquiryKind,
  type InquiryStatus,
} from './inquiry'

/** Πόσο κρατιέται ένα αίτημα. Το λέει και η Πολιτική απορρήτου του site. */
export const INQUIRY_RETENTION_MONTHS = 24

/** Τα spam δεν έχουν λόγο να μένουν: 30 ημέρες, για τυχόν έλεγχο. */
export const SPAM_RETENTION_DAYS = 30

const DAY_MS = 24 * 60 * 60 * 1000

/** Από πότε και πίσω σβήνονται τα αιτήματα (όλα) και τα spam. */
export function retentionCutoffs(now: Date): { all: Date; spam: Date } {
  const all = new Date(now)
  all.setMonth(all.getMonth() - INQUIRY_RETENTION_MONTHS)
  return { all, spam: new Date(now.getTime() - SPAM_RETENTION_DAYS * DAY_MS) }
}

/**
 * Σβήνει τα αιτήματα που πέρασαν το όριο διατήρησης. Τρέχει μετά από κάθε
 * νέο αίτημα (στο παρασκήνιο), οπότε δεν χρειάζεται χρονοπρογραμματιστής.
 * Δεν πετά ποτέ σφάλμα: ό,τι πάει στραβά γράφεται στο log του server.
 */
export async function purgeOldInquiries(payload: Payload, now = new Date()): Promise<number> {
  const { all, spam } = retentionCutoffs(now)
  try {
    const { docs } = await payload.delete({
      collection: 'inquiries',
      where: {
        or: [
          { createdAt: { less_than: all.toISOString() } },
          {
            and: [{ status: { equals: 'spam' } }, { createdAt: { less_than: spam.toISOString() } }],
          },
        ],
      },
      overrideAccess: true,
    })
    if (docs.length > 0) {
      payload.logger.info(`Διαγράφηκαν ${docs.length} παλιά αιτήματα (όριο διατήρησης).`)
    }
    return docs.length
  } catch (error) {
    payload.logger.error({ err: error, msg: 'Σφάλμα στη διαγραφή παλιών αιτημάτων.' })
    return 0
  }
}

/** Ημερομηνία και ώρα Ελλάδας, π.χ. "21/12/2026 13:40" (όπου κι αν τρέχει ο server). */
export function formatAthensDateTime(value: string | Date): string {
  const parts = new Intl.DateTimeFormat('el-GR', {
    timeZone: 'Europe/Athens',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(value))
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? ''
  return `${part('day')}/${part('month')}/${part('year')} ${part('hour')}:${part('minute')}`
}

/** "πριν από 5 λεπτά", "πριν από 2 ώρες", "χθες", "πριν από 3 ημέρες". */
export function timeAgo(value: string | Date, now = new Date()): string {
  const seconds = Math.round((new Date(value).getTime() - now.getTime()) / 1000)
  const format = new Intl.RelativeTimeFormat('el', { numeric: 'auto' })
  const minutes = Math.round(seconds / 60)
  if (Math.abs(minutes) < 1) return 'μόλις τώρα'
  if (Math.abs(minutes) < 60) return format.format(minutes, 'minute')
  const hours = Math.round(minutes / 60)
  if (Math.abs(hours) < 24) return format.format(hours, 'hour')
  return format.format(Math.round(hours / 24), 'day')
}

/** Μία γραμμή του CSV: ένα αίτημα, με ό,τι χρειάζεται η εταιρεία. */
export interface InquiryCsvRow {
  id: number
  createdAt: string
  kind: InquiryKind
  status: InquiryStatus
  name: string
  phone: string
  email?: string | null
  area?: string | null
  service?: string | null
  message: string
  notes?: string | null
}

const CSV_COLUMNS: Array<[string, (row: InquiryCsvRow) => string]> = [
  ['Αρ.', (row) => String(row.id)],
  ['Ημερομηνία', (row) => formatAthensDateTime(row.createdAt)],
  ['Είδος', (row) => INQUIRY_KIND_LABELS[row.kind]],
  ['Κατάσταση', (row) => INQUIRY_STATUS_LABELS[row.status]],
  ['Όνομα', (row) => row.name],
  ['Τηλέφωνο', (row) => row.phone],
  ['Email', (row) => row.email ?? ''],
  ['Περιοχή', (row) => row.area ?? ''],
  ['Υπηρεσία', (row) => row.service ?? ''],
  ['Μήνυμα', (row) => row.message],
  ['Σημειώσεις', (row) => row.notes ?? ''],
]

/**
 * Ένα κελί του CSV, ασφαλές:
 *  - σε εισαγωγικά, με τα εισαγωγικά του κειμένου διπλά (πρότυπο CSV),
 *  - κείμενο που ξεκινά με = + - @ (ή tab) παίρνει μπροστά ένα ' ώστε το
 *    Excel να μην το εκτελέσει ως τύπο (CSV/formula injection: ένας
 *    "πελάτης" θα μπορούσε να γράψει =HYPERLINK(...) στο μήνυμα).
 */
export function csvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return `"${safe.replace(/"/g, '""')}"`
}

/**
 * Το αρχείο CSV για το ελληνικό Excel: BOM στην αρχή (για να διαβαστούν
 * σωστά τα ελληνικά), ";" ανάμεσα στα πεδία (η ελληνική ρύθμιση του Excel)
 * και αλλαγή γραμμής Windows (\r\n).
 */
export function inquiriesToCsv(rows: InquiryCsvRow[]): string {
  const lines = [
    CSV_COLUMNS.map(([title]) => csvCell(title)).join(';'),
    ...rows.map((row) => CSV_COLUMNS.map(([, value]) => csvCell(value(row))).join(';')),
  ]
  return `\uFEFF${lines.join('\r\n')}\r\n`
}

/** Το όνομα του αρχείου, π.χ. "aitimata-2026-12-21.csv" (ημερομηνία Ελλάδας). */
export function csvFilename(now = new Date()): string {
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Athens' }).format(now)
  return `aitimata-${date}.csv`
}
