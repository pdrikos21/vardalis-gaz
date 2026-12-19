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
