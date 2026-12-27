'use client'

/**
 * "Η διαδρομή του αερίου" (κύμα 10.2): η 3D τομή σπιτιού σε cinema mode.
 *
 * Καθώς ο επισκέπτης κάνει scroll, η 3D σκηνή μένει "καρφωμένη" στην οθόνη
 * (sticky) και τα κείμενα των 5 σταθμών περνούν από πάνω της. Το πόσο
 * έχει προχωρήσει το scroll (0 έως 1) κινεί την κάμερα, το αέριο, τη φλόγα
 * και τη ζέστη (lib/gas-journey.ts). Scroll προς τα πίσω: η ταινία γυρίζει
 * πίσω.
 *
 * Ταχύτητα: ο κώδικας της 3D σκηνής (three.js) κατεβαίνει ΜΟΝΟ όταν η
 * ενότητα πλησιάσει στην οθόνη, και η σκηνή "ζωντανεύει" μόνο όσο φαίνεται.
 * Μέχρι τότε φαίνεται το στατικό σχέδιο (καμία μετατόπιση της σελίδας).
 *
 * Προσβασιμότητα:
 *  - Το περιεχόμενο είναι τα κείμενα των σταθμών (λίστα με αριθμούς, τίτλους
 *    και links), όχι η εικόνα: η σκηνή και το σχέδιο είναι διακοσμητικά.
 *  - Με "μειωμένη κίνηση" ή χωρίς WebGL δεν φορτώνει καθόλου 3D: φαίνεται
 *    το στατικό σχέδιο, με τον τρέχοντα σταθμό φωτισμένο.
 */
import Link from 'next/link'
import React, { useEffect, useId, useRef, useState } from 'react'

import { Container, Icon } from '@/components/ui'
import { cn } from '@/lib/cn'
import { activeStation, type JourneyStationView, scrollProgress } from '@/lib/gas-journey'

import { GasJourneyDiagram } from './GasJourneyDiagram'
import { whenEngaged } from './house/whenEngaged'
import type { HouseScene } from './house/HouseScene'

/** static: σχέδιο, loading: κατεβαίνει η σκηνή, webgl: η 3D σκηνή παίζει. */
type Mode = 'static' | 'loading' | 'webgl'

/** Μπορεί ο browser να ζωγραφίσει 3D; */
function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
  } catch {
    return false
  }
}

export function GasJourney({
  title,
  intro,
  stations,
}: {
  title: string
  intro?: string | null
  stations: JourneyStationView[]
}) {
  const headingId = `${useId().replace(/:/g, '')}-title`
  const trackRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<HouseScene | null>(null)
  const [mode, setMode] = useState<Mode>('static')
  const [active, setActive] = useState(0)

  // Το scroll: πόσο έχει προχωρήσει η ταινία, και ποιος σταθμός είναι μπροστά.
  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    let frame = 0
    const update = () => {
      frame = 0
      const rect = track.getBoundingClientRect()
      const progress = scrollProgress(rect.top, rect.height, window.innerHeight)
      sceneRef.current?.setProgress(progress)
      setActive(activeStation(progress))
    }
    // Ένας υπολογισμός ανά frame, όσο γρήγορα κι αν κυλά η σελίδα.
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    schedule()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [])

  // Η 3D σκηνή: κατεβαίνει όταν η ενότητα πλησιάσει, παίζει όσο φαίνεται.
  useEffect(() => {
    const track = trackRef.current
    const canvas = canvasRef.current
    if (!track || !canvas) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !supportsWebGL()) return

    let cancelled = false
    let stopWaiting = () => {}
    let scene: HouseScene | null = null
    let visible = false

    const resize = new ResizeObserver(([entry]) => {
      if (entry) scene?.resize(entry.contentRect.width, entry.contentRect.height)
    })
    const inView = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting)
      if (visible) scene?.start()
      else scene?.stop()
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
          import('./house/HouseScene')
            .then(({ createHouseScene }) => {
              if (cancelled) return
              scene = createHouseScene(canvas, {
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
              const rect = track.getBoundingClientRect()
              scene.setProgress(scrollProgress(rect.top, rect.height, window.innerHeight))
              resize.observe(canvas)
              if (visible) scene.start()
              setMode('webgl')
            })
            .catch(() => {
              // Π.χ. χάθηκε η σύνδεση: μένει το στατικό σχέδιο.
              if (!cancelled) setMode('static')
            })
        })
      },
      // Ξεκινά να κατεβαίνει λίγο πριν φτάσει η ενότητα στην οθόνη.
      { rootMargin: '150% 0px' },
    )
    near.observe(track)
    inView.observe(track)

    return () => {
      cancelled = true
      stopWaiting()
      near.disconnect()
      inView.disconnect()
      resize.disconnect()
      scene?.dispose()
      sceneRef.current = null
    }
  }, [])

  return (
    <section
      aria-labelledby={headingId}
      className="on-night"
      data-testid="gas-journey"
      data-mode={mode}
      data-active={active}
    >
      <Container className="pt-16 pb-4 sm:pt-24">
        <h2 id={headingId} className="max-w-[20ch]">
          {title}
        </h2>
        {intro ? (
          <p className="mt-4 max-w-(--container-measure) text-lg text-steel-night">{intro}</p>
        ) : null}
      </Container>

      <div ref={trackRef} className="relative">
        {/* Η "οθόνη" της ταινίας: μένει σταθερή όσο περνούν οι σταθμοί. */}
        <div className="sticky top-0 h-svh overflow-hidden" aria-hidden>
          <div
            className={cn(
              'absolute inset-0 flex items-start justify-center px-5 pt-24 transition-opacity duration-700',
              'lg:items-center lg:pt-0 lg:pr-8 lg:pl-[38%]',
              mode === 'webgl' && 'opacity-0',
            )}
          >
            <GasJourneyDiagram
              active={active}
              className="max-h-[56svh] max-w-4xl lg:max-h-[72svh]"
            />
          </div>
          <canvas
            ref={canvasRef}
            className={cn(
              'absolute inset-0 size-full transition-opacity duration-700',
              mode === 'webgl' ? 'opacity-100' : 'opacity-0',
            )}
            data-testid="gas-journey-canvas"
          />
        </div>

        {/* Οι σταθμοί: ένας ανά "οθόνη", περνούν πάνω από τη σκηνή. */}
        <ol className="relative -mt-[100svh]">
          {stations.map((station, index) => (
            <li
              key={station.id}
              className="flex min-h-svh items-end pb-[6svh] lg:items-center lg:pb-0"
              data-testid={`gas-journey-station-${station.id}`}
            >
              <Container>
                <article
                  className={cn(
                    'max-w-sm rounded-card bg-night/88 p-6 ring-1 backdrop-blur-sm',
                    'transition-shadow duration-500 motion-reduce:transition-none',
                    // Ο τρέχων σταθμός με κίτρινο περίγραμμα (όχι "σβήσιμο" των
                    // άλλων: το κείμενο μένει πάντα ευανάγνωστο).
                    index === active ? 'ring-gasline/60' : 'ring-white/12',
                  )}
                >
                  <p className="text-sm font-semibold text-gasline tabular-nums">
                    <span className="sr-only">Σταθμός </span>
                    {index + 1}
                    <span aria-hidden> / </span>
                    <span className="sr-only"> από </span>
                    {stations.length}
                  </p>
                  <h3 className="mt-2 text-2xl">{station.title}</h3>
                  <p className="mt-3 text-steel-night">{station.text}</p>
                  {station.service ? (
                    <Link
                      href={station.service.href}
                      className="mt-4 inline-flex items-center gap-2 font-semibold"
                    >
                      {station.service.title}
                      <Icon name="arrow" size={18} className="text-gasline" />
                    </Link>
                  ) : null}
                </article>
              </Container>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
