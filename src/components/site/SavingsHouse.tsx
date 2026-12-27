'use client'

/**
 * "Δείτε τη διαφορά" (κύμα 10.3): κάτω από τον υπολογιστή εξοικονόμησης,
 * το σπίτι του επισκέπτη σε θερμική κάμερα και δύο μετρητές ευρώ που
 * "τρέχουν" ζωντανά.
 *
 *  - Θερμική κάμερα: μια γραμμή που σέρνει ο επισκέπτης χωρίζει την εικόνα
 *    σε "πριν" (παλιός λέβητας πετρελαίου) και "μετά" (λέβητας αερίου
 *    συμπύκνωσης). Το σπίτι μεγαλώνει ή μικραίνει με τα τετραγωνικά, και
 *    οι τοίχοι "ζεσταίνονται" όσο χειρότερη είναι η μόνωση.
 *  - Μετρητές: τα έξοδα θέρμανσης μιας εποχής, μέρα με τη μέρα, με
 *    πετρέλαιο και με αέριο (10 δευτερόλεπτα όλη η εποχή).
 *
 * Ταχύτητα: η 3D σκηνή (three.js) κατεβαίνει ΜΟΝΟ όταν η ενότητα
 * πλησιάσει, και κινείται μόνο όσο φαίνεται. Μέχρι τότε, και σε όσους
 * έχουν ζητήσει μειωμένη κίνηση ή δεν έχουν WebGL, φαίνεται το ίδιο
 * σχέδιο σε δύο διαστάσεις (ThermalDiagram).
 *
 * Προσβασιμότητα: η γραμμή της σύγκρισης είναι κανονικό slider (και με
 * πλήκτρα), η κίνηση σταματά με το κουμπί "Παύση" και, με μειωμένη
 * κίνηση, οι μετρητές δείχνουν αμέσως τα σύνολα. Το τέλος κάθε εποχής
 * ανακοινώνεται στους αναγνώστες οθόνης.
 */
import React, { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'

import { Button, Icon } from '@/components/ui'
import { cn } from '@/lib/cn'
import { formatNumber } from '@/lib/format'
import {
  EURO,
  SQUARE_METRES,
  type SavingsInput,
  type SavingsResult,
  type SavingsSettings,
} from '@/lib/savings'
import {
  COUNTER_SECONDS,
  countersAt,
  HEATING_SEASONS,
  type HeatingSeason,
  houseArea,
  houseScale,
  SEASON_HINTS,
  SEASON_LABELS,
  SEASONS,
  seasonCosts,
  thermalGradient,
  thermalReading,
} from '@/lib/thermal'

import { whenEngaged } from './house/whenEngaged'
import type { ThermalScene } from './house/ThermalScene'
import { ThermalDiagram } from './ThermalDiagram'

/** Η προτίμηση "μειωμένη κίνηση" του συστήματος (ζωντανά, χωρίς setState σε effect). */
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'
function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}
function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  )
}

/** Μπορεί ο browser να ζωγραφίσει 3D; */
function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
  } catch {
    return false
  }
}

/** Ποσό σε ακέραια ευρώ, π.χ. "869 ευρώ" (με το σύμβολο του ευρώ). */
const euros = (value: number) => `${formatNumber(Math.round(value))} ${EURO}`

export function SavingsHouse({
  result,
  settings,
  input,
  headingLevel = 'h3',
}: {
  result: SavingsResult
  settings: SavingsSettings
  input: SavingsInput
  headingLevel?: 'h2' | 'h3'
}) {
  const id = useId().replace(/:/g, '')
  const Heading = headingLevel
  const reduced = usePrefersReducedMotion()

  const sectionRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<ThermalScene | null>(null)
  const [mode, setMode] = useState<'static' | 'loading' | 'webgl'>('static')
  const [visible, setVisible] = useState(false)
  const [season, setSeason] = useState<HeatingSeason>('xeimonas')
  const [split, setSplit] = useState(50)
  // null: οι μετρητές δεν έχουν ξεκινήσει ακόμη. Όσο "τρέχουν", ο χρόνος
  // μένει στο elapsedRef και οι αριθμοί γράφονται κατευθείαν στη σελίδα
  // (χωρίς React σε κάθε frame): έτσι η σελίδα μένει ελαφριά και μια
  // αλλαγή σελίδας (link) δεν "κολλάει" πίσω από τους μετρητές.
  const [elapsed, setElapsed] = useState<number | null>(null)
  const elapsedRef = useRef(0)
  const paintRef = useRef<(seconds: number) => void>(() => {})
  const oilRef = useRef<HTMLElement>(null)
  const gasRef = useRef<HTMLElement>(null)
  const savingRef = useRef<HTMLElement>(null)
  const dayRef = useRef<HTMLParagraphElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const [paused, setPaused] = useState(false)

  // ---------------- Οι αριθμοί ----------------
  const intensity = SEASONS[season].intensity
  const before = thermalReading('prin', input.insulation, intensity)
  const after = thermalReading('meta', input.insulation, intensity)
  const area = houseArea(input, result, settings)
  const scale = houseScale(area)
  const costs = seasonCosts(result, settings, season)
  // Με μειωμένη κίνηση οι μετρητές δείχνουν αμέσως τα σύνολα.
  const shownSeconds = elapsed ?? (reduced ? COUNTER_SECONDS : 0)
  const counters = countersAt(costs, shownSeconds)
  const running = visible && !paused && elapsed !== null && elapsed < COUNTER_SECONDS
  const done = counters.done

  // ---------------- Πότε φαίνεται η ενότητα ----------------
  useEffect(() => {
    const section = sectionRef.current
    if (!section) return
    const observer = new IntersectionObserver(([entry]) => {
      const isVisible = Boolean(entry?.isIntersecting)
      setVisible(isVisible)
      // Φεύγοντας από την οθόνη, ο χρόνος των μετρητών "κρατιέται" και στο React.
      if (!isVisible) setElapsed((current) => (current === null ? null : elapsedRef.current))
      // Οι μετρητές ξεκινούν μόνοι τους την πρώτη φορά (όχι με μειωμένη κίνηση).
      if (isVisible && !window.matchMedia(REDUCED_MOTION).matches) {
        setElapsed((current) => current ?? 0)
      }
    })
    observer.observe(section)
    return () => observer.disconnect()
  }, [])

  // ---------------- Οι μετρητές ----------------
  // Το "ζωγράφισμα" των αριθμών, με τα τρέχοντα ποσά της εποχής.
  useEffect(() => {
    paintRef.current = (seconds) => {
      const now = countersAt(costs, seconds)
      if (oilRef.current) oilRef.current.textContent = euros(now.oil)
      if (gasRef.current) gasRef.current.textContent = euros(now.gas)
      if (savingRef.current) savingRef.current.textContent = euros(Math.abs(now.oil - now.gas))
      if (dayRef.current) dayRef.current.textContent = `Μέρα ${now.day} από ${costs.days}`
      if (barRef.current) barRef.current.style.width = `${(seconds / COUNTER_SECONDS) * 100}%`
    }
  })
  useEffect(() => {
    if (!running) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const step = Math.min(0.1, (now - last) / 1000)
      last = now
      elapsedRef.current = Math.min(COUNTER_SECONDS, elapsedRef.current + step)
      paintRef.current(elapsedRef.current)
      // Στο τέλος της εποχής: τα σύνολα περνούν στο React (κουμπί, ανακοίνωση).
      if (elapsedRef.current >= COUNTER_SECONDS) {
        setElapsed(COUNTER_SECONDS)
        return
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [running])

  // ---------------- Η 3D σκηνή ----------------
  useEffect(() => {
    const section = sectionRef.current
    const canvas = canvasRef.current
    if (!section || !canvas || reduced || !supportsWebGL()) return

    let cancelled = false
    let stopWaiting = () => {}
    let scene: ThermalScene | null = null
    const resize = new ResizeObserver(([entry]) => {
      if (entry) scene?.resize(entry.contentRect.width, entry.contentRect.height)
    })
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        near.disconnect()
        // Η σκηνή κατεβαίνει με την πρώτη κίνηση του επισκέπτη (scroll,
        // άγγιγμα, πλήκτρο), όχι με το άνοιγμα της σελίδας (whenEngaged.ts).
        stopWaiting = whenEngaged(() => {
          if (cancelled) return
          setMode('loading')
          import('./house/ThermalScene')
            .then(({ createThermalScene }) => {
              if (cancelled) return
              scene = createThermalScene(canvas, {
                // Χάθηκε το WebGL: πίσω στο στατικό σχέδιο, χωρίς μαύρη οθόνη.
                onLost: () => {
                  resize.disconnect()
                  scene?.dispose()
                  scene = null
                  sceneRef.current = null
                  setMode('static')
                },
              })
              sceneRef.current = scene
              const box = canvas.getBoundingClientRect()
              scene.resize(box.width, box.height)
              resize.observe(canvas)
              setMode('webgl')
            })
            .catch(() => {
              if (!cancelled) setMode('static')
            })
        })
      },
      // Λίγο πριν φτάσει στην οθόνη (όχι νωρίτερα: η σελίδα φορτώνει πρώτα).
      { rootMargin: '50% 0px' },
    )
    near.observe(section)
    return () => {
      cancelled = true
      stopWaiting()
      near.disconnect()
      resize.disconnect()
      scene?.dispose()
      sceneRef.current = null
    }
  }, [reduced])

  // Τα νούμερα στη σκηνή, όταν αλλάζουν.
  useEffect(() => {
    if (mode !== 'webgl') return
    sceneRef.current?.setState({
      before: thermalReading('prin', input.insulation, SEASONS[season].intensity),
      after: thermalReading('meta', input.insulation, SEASONS[season].intensity),
      scale,
    })
  }, [mode, input.insulation, season, scale])
  useEffect(() => {
    if (mode === 'webgl') sceneRef.current?.setSplit(split / 100)
  }, [mode, split])
  // Κίνηση μόνο όσο φαίνεται και δεν έχει πατηθεί "Παύση".
  useEffect(() => {
    if (mode !== 'webgl') return
    if (visible && !paused) sceneRef.current?.start()
    else sceneRef.current?.stop()
  }, [mode, visible, paused])

  // ---------------- Χειρισμοί ----------------
  const chooseSeason = (next: HeatingSeason) => {
    setSeason(next)
    setPaused(false)
    elapsedRef.current = 0
    setElapsed(reduced ? null : 0)
  }
  const restart = () => {
    setPaused(false)
    elapsedRef.current = 0
    setElapsed(0)
  }
  const pause = () => {
    setElapsed(elapsedRef.current)
    setPaused(true)
  }
  const control =
    elapsed === null
      ? { label: 'Παίξτε τους μετρητές', icon: 'play' as const, onClick: restart }
      : done
        ? { label: 'Ξανά από την αρχή', icon: 'refresh' as const, onClick: restart }
        : paused
          ? { label: 'Συνέχεια', icon: 'play' as const, onClick: () => setPaused(false) }
          : { label: 'Παύση', icon: 'pause' as const, onClick: pause }

  const saving = counters.oil - counters.gas
  const summary = `${SEASON_LABELS[season]}, ${costs.days} μέρες: με πετρέλαιο περίπου ${formatNumber(Math.round(costs.oil))} ευρώ, με φυσικό αέριο περίπου ${formatNumber(Math.round(costs.gas))} ευρώ.`

  return (
    <section
      ref={sectionRef}
      aria-labelledby={`${id}-title`}
      className="on-night rounded-card p-6 sm:p-8"
      data-testid="savings-house"
      data-mode={mode}
    >
      <Heading id={`${id}-title`} className="text-2xl">
        Δείτε τη διαφορά
      </Heading>
      <p className="mt-2 max-w-(--container-measure) text-steel-night">
        Η ίδια ζέστη στο σπίτι, με λιγότερα χρήματα. Σύρετε τη γραμμή για να συγκρίνετε, σαν με
        θερμική κάμερα, και δείτε τα έξοδα να τρέχουν μέρα με τη μέρα.
      </p>

      <div className="mt-7 grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10">
        {/* ---------------- Η θερμική κάμερα ---------------- */}
        <figure>
          <div
            className="relative aspect-[4/3] overflow-hidden rounded-control"
            data-testid="savings-house-view"
            data-split={split}
          >
            {/* Το σχέδιο: "μετά" από κάτω, "πριν" από πάνω, κομμένο στη γραμμή. */}
            <div
              className={cn(
                'absolute inset-0 transition-opacity duration-700',
                mode === 'webgl' && 'opacity-0',
              )}
            >
              <div className="absolute inset-0">
                <ThermalDiagram reading={after} />
              </div>
              <div
                className="absolute inset-0"
                style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
                data-testid="savings-house-diagram"
              >
                <ThermalDiagram reading={before} />
              </div>
            </div>
            <canvas
              ref={canvasRef}
              className={cn(
                'absolute inset-0 size-full transition-opacity duration-700',
                mode === 'webgl' ? 'opacity-100' : 'opacity-0',
              )}
              aria-hidden
              data-testid="savings-house-canvas"
            />

            {/* Ετικέτες των δύο πλευρών. */}
            <p className="pointer-events-none absolute top-3 left-3 rounded-control bg-night/85 px-2.5 py-1 text-xs font-semibold sm:text-sm">
              Πριν: πετρέλαιο
            </p>
            <p className="pointer-events-none absolute top-3 right-3 rounded-control bg-night/85 px-2.5 py-1 text-xs font-semibold sm:text-sm">
              Μετά: φυσικό αέριο
            </p>

            {/* Η γραμμή: ένα κανονικό slider σε όλη την εικόνα (ποντίκι, αφή, πλήκτρα). */}
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={split}
              onChange={(event) => setSplit(Number(event.target.value))}
              aria-label="Σύγκριση: πριν (πετρέλαιο) και μετά (φυσικό αέριο)"
              aria-valuetext={`${split}% της εικόνας δείχνει το πριν`}
              className="peer absolute inset-0 z-10 size-full cursor-ew-resize opacity-0"
              data-testid="savings-house-split"
            />
            <div
              className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white/90"
              style={{ left: `${split}%` }}
              aria-hidden
            />
            {/* Η "λαβή" της γραμμής: με εστίαση από πληκτρολόγιο παίρνει περίγραμμα. */}
            <span
              className={cn(
                'pointer-events-none absolute top-1/2 grid size-10 -translate-1/2 place-items-center rounded-full',
                'bg-white text-night shadow-lg',
                'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-(--focus-color)',
              )}
              style={{ left: `${split}%` }}
              aria-hidden
            >
              <Icon name="split" size={20} />
            </span>
          </div>

          {/* Η κλίμακα: από κρύο σε ζεστό. */}
          <div className="mt-3 flex items-center gap-3 text-sm text-steel-night" aria-hidden>
            <span>Κρύο</span>
            <span className="h-2 flex-1 rounded-full" style={{ background: thermalGradient() }} />
            <span>Ζεστό</span>
          </div>

          <figcaption className="mt-4 grid gap-2 text-sm text-steel-night">
            <span>
              <strong className="text-white">Πριν:</strong> ο παλιός λέβητας πετρελαίου στέλνει
              μεγάλο μέρος της ζέστης στην καμινάδα, με τα καυσαέρια. Ανάβει και σβήνει, οπότε η
              ζέστη στα δωμάτια είναι πιο άνιση.
            </span>
            <span>
              <strong className="text-white">Μετά:</strong> ο λέβητας αερίου συμπύκνωσης κρατά τη
              ζέστη στο σπίτι: τα καυσαέρια βγαίνουν σχεδόν χλιαρά.
            </span>
            <span>
              Τοίχοι, στέγη και τζάμια δείχνουν το ίδιο και στις δύο πλευρές: εξαρτώνται από τη
              μόνωση, όχι από τον λέβητα. Το σπίτι της εικόνας είναι περίπου{' '}
              <span data-testid="savings-house-area">
                {formatNumber(Math.round(area / 5) * 5)} {SQUARE_METRES}
              </span>
              . Ενδεικτική απεικόνιση, όχι πραγματική θερμογράφηση.
            </span>
          </figcaption>
        </figure>

        {/* ---------------- Οι μετρητές ---------------- */}
        <div className="grid content-start gap-7">
          <fieldset>
            <legend className="font-semibold">Εποχή</legend>
            <div className="mt-3 grid gap-2">
              {HEATING_SEASONS.map((option) => (
                <label
                  key={option}
                  className={cn(
                    'flex min-h-11 cursor-pointer items-center gap-3 rounded-control border px-3.5 py-2.5',
                    'border-white/20 has-checked:border-gasline has-checked:shadow-[inset_0_0_0_1px_var(--color-gasline)]',
                    'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--focus-color)',
                  )}
                >
                  <input
                    type="radio"
                    name={`${id}-season`}
                    value={option}
                    checked={season === option}
                    onChange={() => chooseSeason(option)}
                    className="size-5 shrink-0 accent-gasline"
                  />
                  <span className="grid leading-snug">
                    <span className="font-semibold">{SEASON_LABELS[option]}</span>
                    <span className="text-sm text-steel-night">{SEASON_HINTS[option]}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <dl className="grid gap-4">
              <div className="grid grid-cols-[1fr_auto] items-baseline gap-x-4">
                <dt className="text-steel-night">Με πετρέλαιο</dt>
                <dd
                  ref={oilRef}
                  className="text-xl font-semibold tabular-nums"
                  data-testid="savings-house-oil"
                >
                  {euros(counters.oil)}
                </dd>
              </div>
              <div className="grid grid-cols-[1fr_auto] items-baseline gap-x-4">
                <dt className="text-steel-night">Με φυσικό αέριο</dt>
                <dd
                  ref={gasRef}
                  className="text-xl font-semibold tabular-nums"
                  data-testid="savings-house-gas"
                >
                  {euros(counters.gas)}
                </dd>
              </div>
              <div className="grid grid-cols-[1fr_auto] items-baseline gap-x-4 border-t border-white/15 pt-4">
                <dt className="font-semibold">{saving >= 0 ? 'Γλιτώνετε' : 'Επιπλέον κόστος'}</dt>
                <dd
                  className="font-heading text-[2.25rem] leading-none text-gasline tabular-nums [font-variation-settings:var(--font-heading-axes)]"
                  ref={savingRef}
                  data-testid="savings-house-saving"
                >
                  {euros(Math.abs(saving))}
                </dd>
              </div>
            </dl>

            {/* Πόσες μέρες της εποχής έχουν "περάσει". */}
            <p
              className="mt-5 text-sm text-steel-night tabular-nums"
              ref={dayRef}
              data-testid="savings-house-day"
            >
              Μέρα {counters.day} από {costs.days}
            </p>
            <div className="mt-2 h-1.5 bg-white/10" aria-hidden>
              <div
                ref={barRef}
                className="h-full bg-gasline"
                style={{ width: `${(shownSeconds / COUNTER_SECONDS) * 100}%` }}
              />
            </div>

            <div className="mt-5">
              <Button
                type="button"
                variant="inverse"
                icon={control.icon}
                onClick={control.onClick}
                data-testid="savings-house-control"
              >
                {control.label}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Για τους αναγνώστες οθόνης: τα σύνολα, όταν τελειώσει η εποχή. */}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {done && elapsed !== null ? summary : ''}
      </p>
    </section>
  )
}
