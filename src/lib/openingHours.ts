/**
 * Ωράριο λειτουργίας: ημέρες, και η λογική "Ανοιχτά τώρα" για το site.
 * Οι ώρες υπολογίζονται ΠΑΝΤΑ σε ώρα Ελλάδας, όποια ώρα κι αν έχει ο server
 * (στο cloud οι servers τρέχουν συνήθως σε UTC) ή ο επισκέπτης.
 */
import { timeToMinutes } from './validators'

export const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const
export type Day = (typeof DAYS)[number]

export const DAY_LABELS: Record<Day, string> = {
  mon: 'Δευτέρα',
  tue: 'Τρίτη',
  wed: 'Τετάρτη',
  thu: 'Πέμπτη',
  fri: 'Παρασκευή',
  sat: 'Σάββατο',
  sun: 'Κυριακή',
}

export const DAY_OPTIONS = DAYS.map((value) => ({ label: DAY_LABELS[value], value }))

export const BUSINESS_TIME_ZONE = 'Europe/Athens'

/** Μία γραμμή ωραρίου, π.χ. Δευτέρα-Παρασκευή 08:00-17:00. */
export interface OpeningHoursRow {
  days?: Day[] | null
  closed?: boolean | null
  open?: string | null
  close?: string | null
}

/** Ημέρα και λεπτά από τα μεσάνυχτα, σε ώρα Ελλάδας, για μια στιγμή. */
export function athensClock(date: Date): { day: Day; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: BUSINESS_TIME_ZONE,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  const day = get('weekday').toLowerCase().slice(0, 3) as Day
  return { day, minutes: Number(get('hour')) * 60 + Number(get('minute')) }
}

/** Είναι ανοιχτά η εταιρεία αυτή τη στιγμή (σε ώρα Ελλάδας); */
export function isOpenAt(rows: OpeningHoursRow[] | null | undefined, date: Date): boolean {
  const { day, minutes } = athensClock(date)
  return (rows ?? []).some((row) => {
    if (row.closed || !row.open || !row.close || !row.days?.includes(day)) return false
    return minutes >= timeToMinutes(row.open) && minutes < timeToMinutes(row.close)
  })
}

/** Η ημέρα σε αιτιατική, για φράσεις όπως "ανοίγουμε τη Δευτέρα". */
const DAY_ACCUSATIVE: Record<Day, string> = {
  mon: 'τη Δευτέρα',
  tue: 'την Τρίτη',
  wed: 'την Τετάρτη',
  thu: 'την Πέμπτη',
  fri: 'την Παρασκευή',
  sat: 'το Σάββατο',
  sun: 'την Κυριακή',
}

/** Πότε ανοίγει ξανά: σήμερα, αύριο ή αργότερα μέσα στην εβδομάδα. */
export interface NextOpening {
  day: Day
  time: string
  when: 'today' | 'tomorrow' | 'later'
}

export type OpenStatus =
  { open: true; closesAt: string } | { open: false; next: NextOpening | null }

/** Η γραμμή ωραρίου μιας ημέρας, αν είναι ανοιχτά εκείνη την ημέρα. */
function hoursFor(rows: OpeningHoursRow[], day: Day): { open: string; close: string } | null {
  const row = rows.find((r) => !r.closed && r.open && r.close && r.days?.includes(day))
  return row?.open && row.close ? { open: row.open, close: row.close } : null
}

/**
 * Η κατάσταση "Ανοιχτά τώρα" για μια στιγμή (σε ώρα Ελλάδας): αν είναι
 * ανοιχτά, μέχρι πότε, και αν όχι, πότε ανοίγει ξανά (έως 7 ημέρες μπροστά).
 * null = δεν έχει οριστεί ωράριο, οπότε το site δεν δείχνει τίποτα.
 */
export function openStatus(
  rows: OpeningHoursRow[] | null | undefined,
  date: Date,
): OpenStatus | null {
  const list = rows ?? []
  if (!list.some((r) => r.days?.length)) return null

  const { day, minutes } = athensClock(date)
  const today = DAYS.indexOf(day)

  // Σήμερα και οι επόμενες 7 ημέρες (η 7η είναι ξανά η σημερινή, την άλλη εβδομάδα).
  for (let offset = 0; offset <= 7; offset++) {
    const candidate = DAYS[(today + offset) % 7]
    const hours = hoursFor(list, candidate)
    if (!hours) continue

    if (offset === 0) {
      const open = timeToMinutes(hours.open)
      const close = timeToMinutes(hours.close)
      if (minutes >= open && minutes < close) return { open: true, closesAt: hours.close }
      if (minutes < open) {
        return { open: false, next: { day: candidate, time: hours.open, when: 'today' } }
      }
      // Έκλεισε για σήμερα: ψάχνουμε τις επόμενες ημέρες.
      continue
    }
    const when = offset === 1 ? 'tomorrow' : 'later'
    return { open: false, next: { day: candidate, time: hours.open, when } }
  }
  return { open: false, next: null }
}

/**
 * Το κείμενο της κατάστασης, σε δύο κομμάτια: σύντομο (χωρά παντού, και
 * στο κινητό) και λεπτομέρεια (δίπλα του, όπου υπάρχει χώρος).
 *   { short: 'Ανοιχτά τώρα', detail: 'έως 17:00' }
 *   { short: 'Κλειστά', detail: 'ανοίγουμε αύριο στις 08:00' }
 */
export function describeOpenStatus(status: OpenStatus): { short: string; detail?: string } {
  if (status.open) return { short: 'Ανοιχτά τώρα', detail: `έως ${status.closesAt}` }
  const { next } = status
  if (!next) return { short: 'Κλειστά' }
  const when =
    next.when === 'today'
      ? ''
      : next.when === 'tomorrow'
        ? 'αύριο '
        : `${DAY_ACCUSATIVE[next.day]} `
  return { short: 'Κλειστά', detail: `ανοίγουμε ${when}στις ${next.time}` }
}

/**
 * Οι ημέρες μιας γραμμής ωραρίου σε φυσικά ελληνικά: τρεις ή περισσότερες
 * συνεχόμενες ημέρες γίνονται διάστημα ("Δευτέρα έως Παρασκευή"), οι
 * υπόλοιπες γράφονται μία μία ("Σάββατο, Κυριακή").
 */
export function formatDays(days: readonly Day[]): string {
  const sorted = DAYS.filter((day) => days.includes(day))
  const runs: Day[][] = []
  for (const day of sorted) {
    const last = runs[runs.length - 1]
    const previous = last?.[last.length - 1]
    if (previous && DAYS.indexOf(day) === DAYS.indexOf(previous) + 1) last.push(day)
    else runs.push([day])
  }
  return runs
    .map((run) =>
      run.length >= 3
        ? `${DAY_LABELS[run[0]]} έως ${DAY_LABELS[run[run.length - 1]]}`
        : run.map((day) => DAY_LABELS[day]).join(', '),
    )
    .join(', ')
}

/**
 * Το ωράριο για εμφάνιση (footer, σελίδα επικοινωνίας), μία γραμμή ανά
 * γραμμή του CMS, π.χ. { days: 'Δευτέρα έως Παρασκευή', hours: '08:00 - 17:00' }.
 */
export function formatOpeningHours(
  rows: OpeningHoursRow[] | null | undefined,
): Array<{ days: string; hours: string }> {
  return (rows ?? []).flatMap((row) => {
    if (!row.days?.length) return []
    const hours = row.closed || !row.open || !row.close ? 'Κλειστά' : `${row.open} - ${row.close}`
    return [{ days: formatDays(row.days), hours }]
  })
}
