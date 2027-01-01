/**
 * Πλαίσιο "Επισκέψεις" στην αρχική του admin, κάτω από τα "Νέα αιτήματα".
 *
 * Τι φέρνει το site τις τελευταίες 30 ημέρες, με μια ματιά:
 *  - 4 αριθμοί: προβολές σελίδων (και πώς πάνε σε σχέση με τις 30 ημέρες
 *    πριν), πατήματα "Κλήση", αιτήματα από τη φόρμα, αποτελέσματα του οδηγού,
 *  - μικρό γράφημα με τις προβολές ανά ημέρα,
 *  - οι δημοφιλέστερες σελίδες, από πού έρχονται οι επισκέπτες, ποια
 *    τηλέφωνα πατιούνται και τι βρίσκουν στον οδηγό.
 *
 * Server component: διαβάζει τα σύνολα απευθείας από τη βάση (lib/visits-db).
 * Τα στυλ με τις μεταβλητές του admin (--theme-*), όπως τα "Νέα αιτήματα".
 */
import type { Payload, TypedUser } from 'payload'
import React from 'react'

import { ACTION_TYPES, HIT_TYPE_LABELS } from '@/lib/visits'
import { getVisitsSummary, type Ranked } from '@/lib/visits-db'

type Props = { payload: Payload; user?: TypedUser | null }

const box: React.CSSProperties = {
  marginBottom: 'calc(var(--base) * 2)',
  padding: 'calc(var(--base) * 1.25)',
  border: '1px solid var(--theme-elevation-150)',
  borderRadius: 'var(--style-radius-m)',
  background: 'var(--theme-elevation-0)',
}

const muted: React.CSSProperties = { color: 'var(--theme-elevation-500)' }

const number = new Intl.NumberFormat('el-GR')

/** "21/12" από "2026-12-21". */
const shortDate = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`

function Stat({ value, label, note }: { value: number; label: string; note?: string }) {
  return (
    <div style={{ minWidth: '9rem' }}>
      <p style={{ margin: 0, fontSize: '2rem', fontWeight: 700, lineHeight: 1.1 }}>
        {number.format(value)}
      </p>
      <p style={{ margin: '0.25rem 0 0', fontWeight: 600 }}>{label}</p>
      {note ? <p style={{ margin: '0.15rem 0 0', ...muted, fontSize: '0.85rem' }}>{note}</p> : null}
    </div>
  )
}

function RankedList({ title, items, empty }: { title: string; items: Ranked[]; empty: string }) {
  return (
    <div>
      <h3 style={{ margin: 0, fontSize: '1rem' }}>{title}</h3>
      {items.length === 0 ? (
        <p style={{ margin: '0.5rem 0 0', ...muted }}>{empty}</p>
      ) : (
        <ol style={{ margin: '0.5rem 0 0', paddingLeft: '1.25rem' }}>
          {items.map((item) => (
            <li key={item.key} style={{ padding: '0.15rem 0' }}>
              <span style={{ wordBreak: 'break-word' }}>{item.label}</span>{' '}
              <span style={muted}>({number.format(item.count)})</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

/** Μπάρες: μία ανά ημέρα. Πάνω σε κάθε μπάρα (hover) η ημερομηνία και ο αριθμός. */
function DailyChart({ daily }: { daily: Array<{ day: string; views: number }> }) {
  const max = Math.max(1, ...daily.map((entry) => entry.views))
  const width = 600
  const height = 80
  const slot = width / daily.length
  const total = daily.reduce((sum, entry) => sum + entry.views, 0)
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`Προβολές σελίδων ανά ημέρα, ${shortDate(daily[0]?.day ?? '')} έως ${shortDate(daily.at(-1)?.day ?? '')}: σύνολο ${total}`}
      style={{ display: 'block', width: '100%', height: '5rem', marginTop: 'var(--base)' }}
      preserveAspectRatio="none"
    >
      {/* Γραμμή βάσης: φαίνεται και όταν όλες οι μέρες είναι μηδέν. */}
      <line
        x1={0}
        x2={width}
        y1={height - 0.5}
        y2={height - 0.5}
        stroke="var(--theme-elevation-150)"
      />
      {daily.map((entry, index) => {
        const barHeight = entry.views === 0 ? 0 : Math.max(2, (entry.views / max) * (height - 4))
        return (
          <rect
            key={entry.day}
            x={index * slot + slot * 0.15}
            y={height - barHeight}
            width={slot * 0.7}
            height={barHeight}
            rx={1.5}
            // Το πράσινο του "μετρητή" από την παλέτα του site.
            fill="#80b62e"
          >
            <title>{`${shortDate(entry.day)}: ${entry.views}`}</title>
          </rect>
        )
      })}
    </svg>
  )
}

export async function VisitsDashboard({ payload, user }: Props) {
  if (!user) return null

  const summary = await getVisitsSummary(payload, new Date())

  // Σύγκριση με τις 30 ημέρες πριν (μόνο αν υπάρχουν δεδομένα για σύγκριση).
  let trend: string | undefined
  if (summary.previousViews > 0) {
    const change = Math.round(
      ((summary.views - summary.previousViews) / summary.previousViews) * 100,
    )
    trend =
      change === 0
        ? 'ίδιες με τις 30 ημέρες πριν'
        : `${change > 0 ? '+' : ''}${change}% από τις 30 ημέρες πριν`
  }
  const conversion =
    summary.views > 0 && summary.inquiries > 0
      ? `${((summary.inquiries / summary.views) * 100).toLocaleString('el-GR', { maximumFractionDigits: 1 })} ανά 100 προβολές`
      : undefined

  return (
    <section aria-labelledby="visits-dashboard-title" style={box} data-testid="visits-dashboard">
      <h2 id="visits-dashboard-title" style={{ margin: 0, fontSize: '1.25rem' }}>
        Επισκέψεις: τελευταίες 30 ημέρες
      </h2>
      <p style={{ margin: '0.25rem 0 0', ...muted }}>
        {shortDate(summary.from)} έως {shortDate(summary.to)}. Χωρίς cookies και χωρίς προσωπικά
        δεδομένα. Οι επισκέψεις όσων είναι συνδεδεμένοι στο CMS δεν μετράνε.
      </p>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 'var(--base) calc(var(--base) * 2)',
          marginTop: 'var(--base)',
        }}
      >
        <Stat value={summary.views} label="Προβολές σελίδων" note={trend} />
        <Stat value={summary.calls} label='Πατήματα "Κλήση"' />
        <Stat value={summary.inquiries} label="Αιτήματα (φόρμα)" note={conversion} />
        <Stat value={summary.wizard} label='Αποτελέσματα "Τι χρειάζομαι;"' />
      </div>

      {/* Κύμα 9.14: τι κάνουν οι επισκέπτες στο site (ενέργειες). */}
      <h3 style={{ margin: 'calc(var(--base) * 1.5) 0 0', fontSize: '1rem' }}>Ενέργειες</h3>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 'var(--base) calc(var(--base) * 2)',
          marginTop: 'calc(var(--base) * 0.5)',
        }}
      >
        {ACTION_TYPES.map((type) => (
          <Stat key={type} value={summary.actions[type]} label={HIT_TYPE_LABELS[type]} />
        ))}
      </div>

      <DailyChart daily={summary.daily} />

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(14rem, 1fr))',
          gap: 'calc(var(--base) * 1.5)',
          marginTop: 'calc(var(--base) * 1.5)',
        }}
      >
        <RankedList
          title="Δημοφιλείς σελίδες"
          items={summary.topPages}
          empty="Καμία προβολή ακόμα."
        />
        <RankedList
          title="Από πού έρχονται"
          items={summary.sources}
          empty="Όλοι ήρθαν απευθείας (ή δεν υπάρχουν ακόμα επισκέψεις)."
        />
        <RankedList title="Τηλέφωνα που πατήθηκαν" items={summary.phones} empty="Κανένα ακόμα." />
        <RankedList
          title='Τι βρήκαν στο "Τι χρειάζομαι;"'
          items={summary.wizardResults}
          empty="Κανένα αποτέλεσμα ακόμα."
        />
      </div>
    </section>
  )
}
