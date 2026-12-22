/**
 * Το γράφημα του υπολογιστή εξοικονόμησης: τα ΣΥΝΟΛΙΚΑ έξοδα θέρμανσης
 * στα επόμενα 10 χρόνια, με πετρέλαιο και με φυσικό αέριο (μαζί με το
 * κόστος της μετατροπής). Εκεί που "κόβονται" οι δύο γραμμές, η μετατροπή
 * έχει αποσβεστεί. Από εκεί και πέρα, η πράσινη περιοχή είναι το κέρδος.
 *
 * Χωρίς βιβλιοθήκη: οι γραμμές είναι SVG που "τεντώνεται" στο πλάτος της
 * οθόνης (με σταθερό πάχος γραμμής), ενώ τα κείμενα και το σημείο της
 * απόσβεσης είναι κανονικό HTML. Έτσι τα γράμματα έχουν ΙΔΙΟ μέγεθος σε
 * κινητό και υπολογιστή, αντί να μικραίνουν μαζί με το σχέδιο.
 *
 * Προσβασιμότητα: το σχέδιο είναι διακοσμητικό για τους αναγνώστες οθόνης.
 * Τα ίδια νούμερα υπάρχουν σε κείμενο (λεζάντα) και σε κρυφό πίνακα.
 */
import React from 'react'

import { cn } from '@/lib/cn'
import { formatNumber } from '@/lib/format'
import { EURO, formatDecimal, type SavingsPoint } from '@/lib/savings'

/**
 * Ο άξονας των ποσών: ένας "στρογγυλός" μέγιστος αριθμός (π.χ. 13.800 ->
 * 15.000) και πόσα ίσα διαστήματα, ώστε κάθε γραμμή να πέφτει σε στρογγυλό
 * ποσό (15.000 σε 3 διαστήματα των 5000, όχι σε 4 των 3750).
 */
export function niceScale(value: number): { top: number; steps: number } {
  const options: Array<[number, number]> = [
    [1, 5],
    [1.5, 3],
    [2, 4],
    [2.5, 5],
    [3, 3],
    [4, 4],
    [5, 5],
    [6, 3],
    [8, 4],
    [10, 5],
  ]
  if (value <= 0) return { top: 1000, steps: 5 }
  const magnitude = 10 ** Math.floor(Math.log10(value))
  const [factor, steps] = options.find(([step]) => step * magnitude >= value)!
  return { top: factor * magnitude, steps }
}

/** Ομαλή αλλαγή των γραμμών (μόνο χωρίς "μειωμένη κίνηση"). */
const MORPH = 'motion-safe:transition-[d] motion-safe:duration-300'

export function SavingsChart({
  points,
  paybackYears,
}: {
  points: SavingsPoint[]
  paybackYears: number | null
}) {
  const years = points.length - 1
  const { top, steps } = niceScale(
    Math.max(...points.map((point) => Math.max(point.oil, point.gas))),
  )
  // Συντεταγμένες 0-100 (το SVG τεντώνεται, βλ. preserveAspectRatio="none").
  const x = (year: number) => (year / years) * 100
  const y = (euros: number) => (1 - euros / top) * 100
  const line = (key: 'oil' | 'gas') =>
    points
      .map((point, index) => `${index === 0 ? 'M' : 'L'}${x(point.year)},${y(point[key])}`)
      .join(' ')

  // Η απόσβεση μέσα στα 10 χρόνια: σημείο τομής και πράσινη περιοχή μετά.
  const payback = paybackYears !== null && paybackYears <= years ? paybackYears : null
  const gasPerYear = points[1].gas - points[0].gas
  const crossEuros = payback !== null ? points[0].gas + gasPerYear * payback : 0
  const gain =
    payback !== null
      ? (() => {
          const after = points.filter((point) => point.year > payback)
          const upper = after.map((point) => `L${x(point.year)},${y(point.oil)}`)
          const lower = [...after].reverse().map((point) => `L${x(point.year)},${y(point.gas)}`)
          return `M${x(payback)},${y(crossEuros)} ${upper.join(' ')} ${lower.join(' ')} Z`
        })()
      : null

  const ticks = Array.from({ length: steps + 1 }, (_, index) => (top / steps) * index)
  const last = points[years]
  // Η ετικέτα της απόσβεσης χωρά δεξιά από το σημείο μόνο αν δεν είναι κοντά στο τέλος.
  const labelLeft = payback !== null && payback > years * 0.6

  return (
    <figure className="m-0">
      <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-steel-night" aria-hidden>
        <span className="flex items-center gap-2">
          <span className="inline-block w-6 border-t-2 border-dashed border-steel-night" />
          Πετρέλαιο
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-block h-[3px] w-6 bg-meter" />
          Φυσικό αέριο (μαζί με τη μετατροπή)
        </span>
      </div>

      {/* Αριστερά χώρος για τα ποσά, κάτω για τα χρόνια. */}
      <div className="relative mt-4 pb-7 pl-16" aria-hidden data-testid="savings-chart">
        <div className="relative h-52 sm:h-60">
          {/* Οριζόντιες γραμμές και ποσά του άξονα. */}
          {ticks.map((value) => (
            <div
              key={value}
              className="absolute inset-x-0 border-t border-white/12"
              style={{ top: `${y(value)}%` }}
            >
              <span className="absolute -top-2.5 right-full w-16 pr-2 text-right text-xs leading-5 text-steel-night tabular-nums">
                {formatNumber(value)} {EURO}
              </span>
            </div>
          ))}

          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible"
            focusable="false"
          >
            {gain ? <path d={gain} className={`fill-meter/20 ${MORPH}`} /> : null}
            <path
              d={line('oil')}
              fill="none"
              className={`stroke-steel-night ${MORPH}`}
              strokeWidth={2}
              strokeDasharray="6 5"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={line('gas')}
              fill="none"
              className={`stroke-meter ${MORPH}`}
              strokeWidth={3}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>

          {payback !== null ? (
            <>
              {/* Γραμμή από το σημείο τομής ως τον άξονα, σαν γραμμή διάστασης. */}
              <div
                className="absolute bottom-0 border-l border-dashed border-gasline"
                style={{ left: `${x(payback)}%`, top: `${y(crossEuros)}%` }}
              />
              <div
                data-testid="savings-payback-mark"
                className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gasline"
                style={{ left: `${x(payback)}%`, top: `${y(crossEuros)}%` }}
              />
              {/* Οι δύο γραμμές ανεβαίνουν: κάτω δεξιά και πάνω αριστερά από το σημείο
                  δεν περνά ποτέ γραμμή. Κοντά στο τέλος, η ετικέτα πάει πάνω αριστερά. */}
              <span
                className={cn(
                  'absolute text-xs font-semibold whitespace-nowrap text-gasline',
                  labelLeft ? '-mt-2 -translate-y-full' : 'mt-3',
                )}
                style={
                  labelLeft
                    ? { right: `${100 - x(payback)}%`, top: `${y(crossEuros)}%`, marginRight: 10 }
                    : { left: `${x(payback)}%`, top: `${y(crossEuros)}%`, marginLeft: 10 }
                }
              >
                Απόσβεση: {formatDecimal(payback)} χρόνια
              </span>
            </>
          ) : null}

          {/* Τα χρόνια, κάτω από τον άξονα. */}
          {points
            .filter((point) => point.year % 2 === 0)
            .map((point) => (
              <span
                key={point.year}
                className="absolute top-full mt-2 -translate-x-1/2 text-xs text-steel-night tabular-nums"
                style={{ left: `${x(point.year)}%` }}
              >
                {point.year === 0 ? 'σήμερα' : `${point.year}ο`}
              </span>
            ))}
        </div>
      </div>

      <figcaption className="mt-3 text-sm text-steel-night">
        Συνολικά έξοδα θέρμανσης σε {years} χρόνια: πετρέλαιο {formatNumber(last.oil)} {EURO},
        φυσικό αέριο {formatNumber(last.gas)} {EURO} μαζί με τη μετατροπή.
        {payback === null && paybackYears !== null
          ? ` Η μετατροπή αποσβένεται σε περίπου ${formatDecimal(paybackYears)} χρόνια.`
          : null}
      </figcaption>

      {/* Τα νούμερα του γραφήματος για τους αναγνώστες οθόνης. */}
      <table className="sr-only">
        <caption>Συνολικά έξοδα θέρμανσης ανά χρόνο</caption>
        <thead>
          <tr>
            <th scope="col">Χρόνος</th>
            <th scope="col">Πετρέλαιο</th>
            <th scope="col">Φυσικό αέριο</th>
          </tr>
        </thead>
        <tbody>
          {points
            .filter((point) => point.year > 0)
            .map((point) => (
              <tr key={point.year}>
                <th scope="row">{point.year}ος</th>
                <td>
                  {formatNumber(point.oil)} {EURO}
                </td>
                <td>
                  {formatNumber(point.gas)} {EURO}
                </td>
              </tr>
            ))}
        </tbody>
      </table>
    </figure>
  )
}
