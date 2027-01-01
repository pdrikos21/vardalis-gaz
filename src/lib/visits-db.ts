/**
 * Μετρήσεις επισκεψιμότητας: εγγραφή και σύνολα (ΜΟΝΟ για τον server).
 *
 * Η εγγραφή είναι ΕΝΑ ερώτημα στη βάση (upsert): "αν υπάρχει η γραμμή της
 * ημέρας για αυτή τη σελίδα, +1, αλλιώς νέα γραμμή με 1". Έτσι δύο
 * ταυτόχρονες επισκέψεις δεν χάνουν ποτέ μέτρηση, και ο πίνακας μένει
 * μικρός (μία γραμμή ανά ημέρα και σελίδα, όχι μία ανά επίσκεψη).
 *
 * Τα σύνολα (άθροισμα ανά σελίδα, ανά ημέρα) τα κάνει απευθείας η
 * PostgreSQL με GROUP BY, μέσω του Drizzle που χρησιμοποιεί το Payload.
 */
import type { PostgresAdapter } from '@payloadcms/db-postgres'
import { and, desc, eq, gte, lt, lte, ne, sql } from '@payloadcms/db-postgres/drizzle'
import type { Payload } from 'payload'

import {
  ACTION_TYPES,
  type ActionType,
  athensDay,
  type Hit,
  shiftDay,
  STATS_DAYS,
  VISIT_RETENTION_MONTHS,
} from './visits'
import { WIZARD_RESULTS } from './wizard'

/** Ο πίνακας "visits" όπως τον έφτιαξε το Payload, και η σύνδεση Drizzle. */
function visitsTable(payload: Payload) {
  const db = payload.db as unknown as PostgresAdapter
  // Οι πίνακες του Payload δεν έχουν στατικό τύπο (φτιάχνονται από το config).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const table = db.tables.visits as any
  return { drizzle: db.drizzle, table }
}

/** +1 στη μέτρηση της ημέρας (ώρα Ελλάδας). */
export async function recordHit(payload: Payload, hit: Hit, now: Date): Promise<void> {
  const { drizzle, table } = visitsTable(payload)
  await drizzle
    .insert(table)
    .values({ day: athensDay(now), type: hit.type, path: hit.path, label: hit.label, count: '1' })
    .onConflictDoUpdate({
      target: [table.day, table.type, table.path, table.label],
      set: { count: sql`${table.count} + 1`, updatedAt: sql`now()` },
    })
}

/** Σβήνει τα σύνολα παλαιότερα από 24 μήνες. */
export async function purgeOldVisits(payload: Payload, now: Date): Promise<void> {
  const { drizzle, table } = visitsTable(payload)
  const cutoff = new Date(now)
  cutoff.setMonth(cutoff.getMonth() - VISIT_RETENTION_MONTHS)
  try {
    await drizzle.delete(table).where(lt(table.day, athensDay(cutoff)))
  } catch (error) {
    payload.logger.error({ err: error, msg: 'Σφάλμα στη διαγραφή παλιών μετρήσεων.' })
  }
}

export interface Ranked {
  key: string
  label: string
  count: number
}

/** Ό,τι δείχνει το πλαίσιο "Επισκέψεις" του admin (τελευταίες 30 ημέρες). */
export interface VisitsSummary {
  from: string
  to: string
  /** Προβολές σελίδων ανά ημέρα, από την παλαιότερη (30 τιμές, και τα μηδενικά). */
  daily: Array<{ day: string; views: number }>
  views: number
  /** Οι προβολές των 30 ημερών ΠΡΙΝ, για σύγκριση. */
  previousViews: number
  calls: number
  emails: number
  wizard: number
  /** Κύμα 9.14: οι ενέργειες (προσφορά, υπολογιστής, έργο, gallery, hero, φόρμα). */
  actions: Record<ActionType, number>
  /** Αιτήματα από τη φόρμα (χωρίς τα spam). */
  inquiries: number
  topPages: Ranked[]
  sources: Ranked[]
  phones: Ranked[]
  wizardResults: Ranked[]
}

/** Τα μεσάνυχτα (ώρα Ελλάδας) μιας ημέρας: +03:00 το καλοκαίρι, +02:00 τον χειμώνα. */
export function athensMidnight(day: string): Date {
  const summer = new Date(`${day}T00:00:00+03:00`)
  return athensDay(summer) === day ? summer : new Date(`${day}T00:00:00+02:00`)
}

const WIZARD_TITLES = new Map(WIZARD_RESULTS.map((result) => [result.id, result.title]))

export async function getVisitsSummary(payload: Payload, now: Date): Promise<VisitsSummary> {
  const { drizzle, table } = visitsTable(payload)
  const to = athensDay(now)
  const from = shiftDay(to, -(STATS_DAYS - 1))
  const previousFrom = shiftDay(from, -STATS_DAYS)
  const total = sql<string>`sum(${table.count})`
  const inRange = (start: string, end: string) => and(gte(table.day, start), lte(table.day, end))

  /** Οι πρώτες 5 ετικέτες/σελίδες ενός είδους, με τα περισσότερα. */
  const top = async (type: Hit['type'], column: 'path' | 'label', skipEmpty = false) => {
    const rows: Array<{ key: string; count: string }> = await drizzle
      .select({ key: table[column], count: total })
      .from(table)
      .where(
        and(eq(table.type, type), inRange(from, to), skipEmpty ? ne(table.label, '') : undefined),
      )
      .groupBy(table[column])
      .orderBy(desc(total), table[column])
      .limit(5)
    return rows.map((row) => ({ key: row.key, label: row.key, count: Number(row.count) }))
  }

  // Τα ερωτήματα ένα-ένα (είναι μικρά): ένα πλαίσιο στο admin δεν χρειάζεται
  // να δεσμεύσει πολλές συνδέσεις της βάσης ταυτόχρονα.
  const byDayType: Array<{ day: string; type: string; count: string }> = await drizzle
    .select({ day: table.day, type: table.type, count: total })
    .from(table)
    .where(inRange(from, to))
    .groupBy(table.day, table.type)
  const previous: Array<{ count: string | null }> = await drizzle
    .select({ count: total })
    .from(table)
    .where(and(eq(table.type, 'pageview'), inRange(previousFrom, shiftDay(from, -1))))
  const topPages = await top('pageview', 'path')
  const sources = await top('pageview', 'label', true)
  const phones = await top('call', 'label')
  const wizardRows = await top('wizard', 'label')
  const inquiries = await payload.count({
    collection: 'inquiries',
    where: {
      and: [
        { createdAt: { greater_than_equal: athensMidnight(from).toISOString() } },
        { status: { not_equals: 'spam' } },
      ],
    },
    overrideAccess: true,
  })

  const totals = { pageview: 0, call: 0, email: 0, wizard: 0 } as Record<string, number>
  const viewsByDay = new Map<string, number>()
  for (const row of byDayType) {
    const count = Number(row.count)
    totals[row.type] = (totals[row.type] ?? 0) + count
    if (row.type === 'pageview') viewsByDay.set(row.day, count)
  }

  return {
    from,
    to,
    daily: Array.from({ length: STATS_DAYS }, (_, index) => {
      const day = shiftDay(from, index)
      return { day, views: viewsByDay.get(day) ?? 0 }
    }),
    views: totals.pageview ?? 0,
    previousViews: Number(previous[0]?.count ?? 0),
    calls: totals.call ?? 0,
    emails: totals.email ?? 0,
    wizard: totals.wizard ?? 0,
    actions: Object.fromEntries(ACTION_TYPES.map((type) => [type, totals[type] ?? 0])) as Record<
      ActionType,
      number
    >,
    inquiries: inquiries.totalDocs,
    topPages,
    sources,
    phones,
    wizardResults: wizardRows.map((row) => ({
      ...row,
      label: WIZARD_TITLES.get(row.key) ?? row.key,
    })),
  }
}
