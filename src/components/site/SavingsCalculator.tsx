'use client'

/**
 * Ο υπολογιστής εξοικονόμησης (κύμα 10.1): ο επισκέπτης δίνει ό,τι ξέρει
 * (λίτρα, ευρώ ή τετραγωνικά) και την ηλικία του λέβητα, και βλέπει
 * ΖΩΝΤΑΝΑ πόσα θα γλίτωνε με φυσικό αέριο, σε πόσα χρόνια αποσβένεται η
 * μετατροπή και το γράφημα 10 ετών. Το κουμπί "Ζητήστε προσφορά" ανοίγει
 * τη φόρμα με τα στοιχεία του ήδη γραμμένα στο μήνυμα.
 *
 * Όλοι οι υπολογισμοί: lib/savings.ts (ίδιοι σε server και browser).
 * Οι τιμές: CMS, Ρυθμίσεις > Υπολογιστής εξοικονόμησης.
 *
 * Προσβασιμότητα:
 *  - Κάθε επιλογή είναι πραγματικό radio μέσα σε fieldset με legend.
 *  - Το ποσό γράφεται στο πεδίο ή ρυθμίζεται με το slider (ίδια τιμή).
 *  - Το αποτέλεσμα ανακοινώνεται στους αναγνώστες οθόνης μισό δευτερόλεπτο
 *    αφού σταματήσει η αλλαγή (όχι σε κάθε βήμα του slider).
 */
import dynamic from 'next/dynamic'
import React, { useEffect, useId, useRef, useState } from 'react'

import { ButtonLink } from '@/components/ui'
import { cn } from '@/lib/cn'
import { formatNumber } from '@/lib/format'
import { inquiryHref } from '@/lib/inquiry'
import {
  BASIS_LABELS,
  BASIS_LIMITS,
  BASIS_UNITS,
  BOILER_AGE_LABELS,
  BOILER_AGES,
  CO2,
  computeSavings,
  cumulativeCosts,
  encodeSavingsInput,
  EURO,
  formatDecimal,
  formatSettingsDate,
  INSULATION_LABELS,
  INSULATIONS,
  isValidAmount,
  parseAmount,
  roundMoney,
  SAVINGS_BASES,
  SAVINGS_PARAM,
  SQUARE_METRES,
  type SavingsBasis,
  type SavingsInput,
  type SavingsSettings,
} from '@/lib/savings'

import { SavingsChart } from './SavingsChart'
import { sendHit } from './VisitTracker'

/**
 * "Δείτε τη διαφορά" σε δικό του κομμάτι κώδικα, μόνο στον browser: ο
 * κώδικάς του κατεβαίνει και "ζωντανεύει" όταν ο επισκέπτης φτάσει κοντά
 * του (NearViewport), όχι με το άνοιγμα της σελίδας.
 */
const SavingsHouse = dynamic(() => import('./SavingsHouse').then((module) => module.SavingsHouse), {
  ssr: false,
})

/**
 * Δείχνει τα "παιδιά" του μόνο όταν η θέση του πλησιάσει στην οθόνη (μια
 * οθόνη πριν). Μέχρι τότε κρατά τον χώρο τους, για να μη "χοροπηδά" η σελίδα.
 */
function NearViewport({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        observer.disconnect()
        setNear(true)
      },
      { rootMargin: '100% 0px' },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return (
    <div
      ref={ref}
      className={near ? undefined : 'min-h-[52rem] lg:min-h-[44rem]'}
      data-testid="savings-house-slot"
    >
      {near ? children : null}
    </div>
  )
}

/** Η ερώτηση πάνω από το πεδίο, ανάλογα με το τι ξέρει ο επισκέπτης. */
const AMOUNT_QUESTIONS: Record<SavingsBasis, string> = {
  litra: 'Πόσα λίτρα πετρέλαιο καίτε τον χρόνο;',
  euro: 'Πόσα πληρώνετε για πετρέλαιο τον χρόνο;',
  tm: 'Πόσα τετραγωνικά είναι το σπίτι;',
}

/** Ένα "κουμπί-επιλογή": radio με ετικέτα, στο ύφος της φόρμας επικοινωνίας. */
function Choice({
  name,
  value,
  checked,
  onSelect,
  children,
}: {
  name: string
  value: string
  checked: boolean
  onSelect: () => void
  children: React.ReactNode
}) {
  return (
    <label
      className={cn(
        'flex min-h-11 cursor-pointer items-center gap-2.5 rounded-control border bg-white px-3.5 py-2.5',
        'font-semibold text-night transition-[border-color,box-shadow] duration-150 ease-precise',
        // Επιλεγμένο: μπλε, πιο παχύ περίγραμμα (όχι μόνο χρώμα).
        'border-rule-strong has-checked:border-pipe has-checked:shadow-[inset_0_0_0_1px_var(--color-pipe)]',
        'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--focus-color)',
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onSelect}
        className="size-5 shrink-0 accent-pipe"
      />
      <span className="leading-snug">{children}</span>
    </label>
  )
}

/**
 * Ένας αριθμός που "κυλά" ομαλά στη νέα τιμή (250ms). Με μειωμένη κίνηση,
 * ή στην πρώτη εμφάνιση, αλλάζει αμέσως (ίδιος σε server και browser).
 */
function useTweened(target: number): number {
  const [value, setValue] = useState(target)
  const current = useRef(target)
  useEffect(() => {
    const from = current.current
    if (from === target) return
    // Με μειωμένη κίνηση: διάρκεια 0, η νέα τιμή στο επόμενο frame.
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 250
    const start = performance.now()
    let frame = 0
    const step = (now: number) => {
      const progress = duration === 0 ? 1 : Math.min(1, (now - start) / duration)
      const eased = 1 - (1 - progress) ** 3
      current.current = from + (target - from) * eased
      setValue(current.current)
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target])
  return value
}

export function SavingsCalculator({
  settings,
  initial,
  serviceSlug = null,
  headingLevel = 'h3',
}: {
  settings: SavingsSettings
  initial: SavingsInput
  /** Η υπηρεσία που προεπιλέγεται στη φόρμα ("Ζητήστε προσφορά"). */
  serviceSlug?: string | null
  /** h2 στη δική του σελίδα, h3 μέσα σε ενότητα του Page Builder. */
  headingLevel?: 'h2' | 'h3'
}) {
  const id = useId().replace(/:/g, '')
  const [basis, setBasis] = useState<SavingsBasis>(initial.basis)
  const [amountText, setAmountText] = useState(String(initial.amount))
  const [age, setAge] = useState(initial.age)
  const [insulation, setInsulation] = useState(initial.insulation)

  const amount = parseAmount(amountText)
  const limits = BASIS_LIMITS[basis]
  const valid = isValidAmount(basis, amount)
  const input: SavingsInput = { basis, amount, age, insulation }

  // Οι υπολογισμοί είναι ελαφριοί: γίνονται σε κάθε αλλαγή (το React
  // Compiler κρατά ό,τι δεν άλλαξε).
  const result = valid ? computeSavings(input, settings) : null
  const points = result ? cumulativeCosts(result, settings) : null
  const saving = result ? Math.max(0, roundMoney(result.saving)) : 0
  const shownSaving = useTweened(saving)

  // Η ανακοίνωση για τους αναγνώστες οθόνης, όταν "κάτσει" η τιμή.
  const summary = result
    ? result.saving > 0
      ? `Εξοικονόμηση περίπου ${formatNumber(saving)} ευρώ τον χρόνο. Η μετατροπή αποσβένεται σε περίπου ${formatDecimal(result.paybackYears!)} χρόνια.`
      : 'Με αυτά τα στοιχεία το φυσικό αέριο δεν φέρνει εξοικονόμηση.'
    : `Γράψτε έναν αριθμό από ${formatNumber(limits.min)} έως ${formatNumber(limits.max)}.`
  const [announced, setAnnounced] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setAnnounced(summary), 500)
    return () => clearTimeout(timer)
  }, [summary])

  // Κύμα 9.14: μέτρηση "χρήση του υπολογιστή", ΜΙΑ φορά, όταν ο επισκέπτης
  // αλλάξει κάτι και "κάτσει" η τιμή (όχι με το άνοιγμα της σελίδας).
  const touched = useRef(false)
  const counted = useRef(false)
  useEffect(() => {
    if (!touched.current) {
      touched.current = true
      return
    }
    if (counted.current) return
    const timer = setTimeout(() => {
      counted.current = true
      sendHit('calculator')
    }, 1200)
    return () => clearTimeout(timer)
  }, [basis, amountText, age, insulation])

  /** Αλλαγή του "τι ξέρω": το ποσό ξεκινά από μια τυπική τιμή του νέου πεδίου. */
  const chooseBasis = (next: SavingsBasis) => {
    setBasis(next)
    setAmountText(String(BASIS_LIMITS[next].start))
  }

  const Heading = headingLevel
  const quoteHref = valid
    ? `${inquiryHref('quote', serviceSlug)}&${SAVINGS_PARAM}=${encodeSavingsInput(input)}`
    : inquiryHref('quote', serviceSlug)
  const date = formatSettingsDate(settings.updatedOn)
  const sliderValue = valid
    ? Math.min(limits.sliderMax, Math.max(limits.sliderMin, amount))
    : limits.sliderMin
  const errorId = `${id}-amount-error`
  const hintId = `${id}-amount-hint`

  return (
    <div className="grid gap-10 lg:gap-12" data-testid="savings-calculator">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12">
        {/* ---------------- Τα στοιχεία του επισκέπτη ---------------- */}
        <div className="grid content-start gap-8">
          <fieldset>
            <legend className="font-semibold">Τι ξέρετε για τη θέρμανσή σας;</legend>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-3 lg:grid-cols-1">
              {SAVINGS_BASES.map((option) => (
                <Choice
                  key={option}
                  name={`${id}-basis`}
                  value={option}
                  checked={basis === option}
                  onSelect={() => chooseBasis(option)}
                >
                  {BASIS_LABELS[option]}
                </Choice>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor={`${id}-amount`} className="block font-semibold">
              {AMOUNT_QUESTIONS[basis]}
            </label>
            <p id={hintId} className="mt-1 text-sm text-steel">
              {basis === 'litra'
                ? `Ένα τυπικό διαμέρισμα 100 ${SQUARE_METRES} καίει 1000 με 1500 λίτρα.`
                : basis === 'euro'
                  ? 'Το σύνολο των παραγγελιών πετρελαίου για έναν χειμώνα.'
                  : 'Η επιφάνεια που θερμαίνεται.'}
            </p>
            <div className="mt-3 flex items-stretch">
              <input
                id={`${id}-amount`}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={amountText}
                onChange={(event) => setAmountText(event.target.value)}
                aria-invalid={!valid}
                aria-describedby={valid ? hintId : `${hintId} ${errorId}`}
                className={cn(
                  'block w-full min-w-0 rounded-l-control border bg-white px-3.5 py-3 text-lg font-semibold text-night tabular-nums',
                  valid
                    ? 'border-rule-strong'
                    : 'border-error shadow-[inset_0_0_0_1px_var(--color-error)]',
                )}
              />
              <span className="flex items-center rounded-r-control border border-l-0 border-rule-strong bg-paper px-4 text-steel">
                {BASIS_UNITS[basis]}
              </span>
            </div>
            {!valid ? (
              <p id={errorId} className="mt-2 text-sm font-semibold text-error">
                Γράψτε έναν αριθμό από {formatNumber(limits.min)} έως {formatNumber(limits.max)}.
              </p>
            ) : null}
            <input
              type="range"
              min={limits.sliderMin}
              max={limits.sliderMax}
              step={limits.step}
              value={sliderValue}
              onChange={(event) => setAmountText(event.target.value)}
              aria-label={`${AMOUNT_QUESTIONS[basis]} (ρυθμιστικό)`}
              aria-valuetext={`${formatNumber(sliderValue)} ${BASIS_UNITS[basis]}`}
              // h-11: στόχος αφής 44 px (κύμα 9.11), με τη γραμμή στη μέση.
              className="mt-2 block h-11 w-full cursor-pointer accent-pipe"
            />
          </div>

          {basis === 'tm' ? (
            <fieldset>
              <legend className="font-semibold">Πώς είναι η μόνωση του σπιτιού;</legend>
              <div className="mt-3 grid gap-2.5">
                {INSULATIONS.map((option) => (
                  <Choice
                    key={option}
                    name={`${id}-insulation`}
                    value={option}
                    checked={insulation === option}
                    onSelect={() => setInsulation(option)}
                  >
                    {INSULATION_LABELS[option]}
                  </Choice>
                ))}
              </div>
            </fieldset>
          ) : null}

          <fieldset>
            <legend className="font-semibold">Πόσο παλιός είναι ο λέβητας πετρελαίου;</legend>
            <div className="mt-3 grid gap-2.5">
              {BOILER_AGES.map((option) => (
                <Choice
                  key={option}
                  name={`${id}-age`}
                  value={option}
                  checked={age === option}
                  onSelect={() => setAge(option)}
                >
                  {BOILER_AGE_LABELS[option]}
                </Choice>
              ))}
            </div>
          </fieldset>
        </div>

        {/* ---------------- Το αποτέλεσμα ---------------- */}
        <div
          className="on-night blueprint-grid rounded-card p-6 sm:p-8"
          data-testid="savings-result"
        >
          <Heading className="text-base font-semibold text-steel-night [font-variation-settings:var(--font-body-axes)]">
            Εξοικονόμηση με φυσικό αέριο
          </Heading>
          <p className="mt-2 flex items-baseline gap-3">
            <span
              className="font-heading text-[clamp(3rem,2rem+4vw,4.5rem)] leading-none text-gasline tabular-nums [font-variation-settings:var(--font-heading-axes)]"
              data-testid="savings-amount"
            >
              {result ? `${formatNumber(roundMoney(shownSaving))} ${EURO}` : '-'}
            </span>
            <span className="text-lg text-steel-night">τον χρόνο</span>
          </p>
          {result && result.saving > 0 ? (
            <p className="mt-2 text-steel-night">
              {formatNumber(result.savingPercent)}% λιγότερα στη θέρμανση, χωρίς παραγγελίες και
              δεξαμενή.
            </p>
          ) : result ? (
            <p className="mt-2 text-steel-night">
              Με αυτά τα στοιχεία το φυσικό αέριο δεν φέρνει εξοικονόμηση. Μιλήστε μας: ίσως
              ταιριάζει άλλη λύση.
            </p>
          ) : (
            <p className="mt-2 text-steel-night">
              Συμπληρώστε το ποσό για να δείτε τον υπολογισμό.
            </p>
          )}

          {result ? (
            <>
              {/* Οι δύο λογαριασμοί, δίπλα δίπλα. */}
              <dl className="mt-7 grid gap-4">
                {(
                  [
                    ['Σήμερα, με πετρέλαιο', result.oilCost, 'bg-steel-night'],
                    ['Με φυσικό αέριο', result.gasCost, 'bg-meter'],
                  ] as const
                ).map(([label, cost, color]) => (
                  // Μέσα σε <dl> επιτρέπονται μόνο dt/dd: η μπάρα μπαίνει σε δικό της dd.
                  <div key={label} className="grid grid-cols-[1fr_auto] items-baseline gap-x-4">
                    <dt className="text-steel-night">{label}</dt>
                    <dd className="font-semibold tabular-nums">
                      {formatNumber(roundMoney(cost))} {EURO} / χρόνο
                    </dd>
                    <dd className="col-span-2 mt-2 h-2.5 bg-white/10" aria-hidden>
                      <div
                        className={cn(
                          'h-full motion-safe:transition-[width] motion-safe:duration-300',
                          color,
                        )}
                        style={{
                          width: `${Math.max(2, (cost / Math.max(result.oilCost, result.gasCost)) * 100)}%`,
                        }}
                      />
                    </dd>
                  </div>
                ))}
              </dl>

              <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-white/15 pt-6">
                <div>
                  <dt className="text-sm text-steel-night">Απόσβεση μετατροπής</dt>
                  <dd className="mt-1 text-xl font-semibold" data-testid="savings-payback">
                    {result.paybackYears !== null
                      ? `${formatDecimal(result.paybackYears)} χρόνια`
                      : 'δεν αποσβένεται'}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-steel-night">Λιγότερο {CO2}</dt>
                  <dd className="mt-1 text-xl font-semibold">
                    {formatDecimal(Math.max(0, result.co2SavedKg) / 1000)} τόνοι τον χρόνο
                  </dd>
                </div>
              </dl>

              <div className="mt-8">
                <SavingsChart points={points!} paybackYears={result.paybackYears} />
              </div>
            </>
          ) : null}

          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href={quoteHref} variant="primary" size="lg" icon="mail">
              Ζητήστε προσφορά
            </ButtonLink>
          </div>

          <p className="mt-6 text-sm text-steel-night">
            Ενδεικτικός υπολογισμός{date ? ` με τιμές της ${date}` : ''}: πετρέλαιο{' '}
            {formatDecimal(settings.oilPrice, 2)} {EURO} το λίτρο, φυσικό αέριο{' '}
            {formatDecimal(settings.gasPrice, 3)} {EURO} την kWh, μετατροπή περίπου{' '}
            {formatNumber(settings.conversionCost)} {EURO}. Την ακριβή προσφορά τη δίνουμε μετά από
            αυτοψία στον χώρο σας.
          </p>

          <p className="sr-only" aria-live="polite" aria-atomic="true">
            {announced}
          </p>
        </div>
      </div>

      {/* "Δείτε τη διαφορά": θερμική κάμερα και ζωντανοί μετρητές (κύμα 10.3). */}
      {result ? (
        <NearViewport>
          <SavingsHouse
            result={result}
            settings={settings}
            input={input}
            headingLevel={headingLevel}
          />
        </NearViewport>
      ) : null}
    </div>
  )
}
