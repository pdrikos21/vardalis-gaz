'use client'

/**
 * Σημεία πληροφοριών (hotspots), κύμα 9.14: πάνω στην εγκατάσταση του hero
 * (3D σκηνή, στατική εικόνα, τεχνικό σχέδιο) και πάνω στο τεχνικό σχέδιο
 * μιας υπηρεσίας (σελίδα έργου).
 *
 * Κάθε σημείο είναι πραγματικό κουμπί (44x44 px στόχος αφής), με όνομα το
 * εξάρτημα και aria-expanded. Ανοίγει μια μικρή κάρτα με εξήγηση, δίπλα του
 * (προς τα μέσα του κάδρου, ώστε να μη βγαίνει έξω). Ένα ανοιχτό τη φορά.
 * Esc ή κλικ έξω: κλείνει, και η εστίαση γυρνά στο κουμπί.
 *
 * Η θέση κάθε σημείου (x, y από 0 έως 1) δίνεται αρχικά εδώ. Όσο παίζει η
 * 3D σκηνή, τη μετακινεί απευθείας στο DOM (χωρίς React σε κάθε frame).
 */
import React, { useEffect, useId, useRef, useState } from 'react'

import { cn } from '@/lib/cn'

import { sendHit } from '../VisitTracker'

/** Ένα σημείο: μοναδικό id (π.χ. "boiler"), τίτλος και εξήγηση. */
export interface HotspotItem {
  id: string
  title: string
  text: string
}

type Positions = Record<string, { x: number; y: number }>

/**
 * Ποσοστό με 2 δεκαδικά: ίδιο ακριβώς σε server και browser (οι τελευταίες
 * δεκαδικές θέσεις των Math.tan/cos διαφέρουν ανάμεσά τους).
 */
const percent = (value: number) => `${(value * 100).toFixed(2)}%`

export function Hotspots({
  items,
  positions,
  widePositions,
  night,
  trackAs,
  hideOnSmall = [],
}: {
  items: HotspotItem[]
  /** Θέσεις στο κουτί 4:3 (κινητό). */
  positions: Positions
  /** Θέσεις στη φαρδιά "σκηνή" (από 1024 px), αν υπάρχει. */
  widePositions?: Positions
  night: boolean
  /** Μέτρηση στο άνοιγμα (π.χ. "hero"), ή τίποτα. */
  trackAs?: 'hero'
  /** Σημεία που κρύβονται σε μικρή οθόνη (κάτω από 640 px), για να μη "στριμώχνονται". */
  hideOnSmall?: string[]
}) {
  const baseId = useId().replace(/:/g, '')
  const [open, setOpen] = useState<string | null>(null)
  // Ο "παλμός" των σημείων ξεκινά με την πρώτη κίνηση του επισκέπτη
  // (ποντίκι, scroll, αφή, πλήκτρο), όχι στο άνοιγμα της σελίδας: τραβά
  // την προσοχή τη στιγμή που κοιτάζει τη σκηνή, και η σελίδα φορτώνει
  // χωρίς συνεχή κίνηση (λιγότερη δουλειά για τον browser).
  const [pulse, setPulse] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const events = ['pointermove', 'scroll', 'wheel', 'touchstart', 'keydown'] as const
    const start = () => {
      setPulse(true)
      for (const name of events) window.removeEventListener(name, start)
    }
    for (const name of events) window.addEventListener(name, start, { passive: true })
    return () => {
      for (const name of events) window.removeEventListener(name, start)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      const button = rootRef.current?.querySelector<HTMLButtonElement>(
        `[data-hotspot="${open}"] button`,
      )
      setOpen(null)
      button?.focus()
    }
    const onPointer = (event: PointerEvent) => {
      if (!(event.target as Element).closest?.('[data-hotspot]')) setOpen(null)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  return (
    <div ref={rootRef} className="pointer-events-none absolute inset-0">
      {items.map((item, index) => {
        const position = positions[item.id]
        if (!position) return null
        const wide = widePositions?.[item.id]
        const expanded = open === item.id
        const panelId = `${baseId}-${item.id}`
        // Η κάρτα ανοίγει προς τα μέσα του κάδρου (και στη φαρδιά σκηνή).
        const toLeft = position.x > 0.58
        const upwards = position.y > 0.62
        const wideLeft = wide ? wide.x > 0.58 : toLeft
        const wideUp = wide ? wide.y > 0.62 : upwards
        return (
          <div
            key={item.id}
            data-hotspot={item.id}
            className={cn(
              'absolute top-(--hy) left-(--hx)',
              wide && 'lg:top-(--hy-wide) lg:left-(--hx-wide)',
              hideOnSmall.includes(item.id) && 'max-sm:hidden',
            )}
            style={
              {
                '--hx': percent(position.x),
                '--hy': percent(position.y),
                ...(wide ? { '--hx-wide': percent(wide.x), '--hy-wide': percent(wide.y) } : {}),
              } as React.CSSProperties
            }
          >
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={panelId}
              onClick={() => {
                setOpen(expanded ? null : item.id)
                // Μέτρηση "σημείο πληροφοριών" (ποιο εξάρτημα), κύμα 9.14.
                if (!expanded && trackAs) sendHit(trackAs, item.id)
              }}
              className="group pointer-events-auto absolute -top-5.5 -left-5.5 grid size-11 place-items-center rounded-full"
            >
              <span className="sr-only">{item.title}</span>
              {/* Ο "παλμός" γύρω από το σημείο: 3 φορές, μετά σταματά.
                  Χωρίς παλμό με μειωμένη κίνηση. */}
              {pulse ? (
                <span
                  aria-hidden="true"
                  className="absolute size-7 animate-ping rounded-full bg-white/40 motion-reduce:hidden"
                  style={{
                    animationDuration: '2.4s',
                    animationDelay: `${index * 0.35}s`,
                    animationIterationCount: 3,
                    animationFillMode: 'both',
                  }}
                />
              ) : null}
              <span
                aria-hidden="true"
                className={cn(
                  'relative grid size-7 place-items-center rounded-full text-sm font-semibold shadow-float ring-2 transition-transform duration-150 ease-precise group-hover:scale-110',
                  expanded ? 'bg-pipe text-white ring-white' : 'bg-white text-pipe ring-pipe/30',
                )}
              >
                {index + 1}
              </span>
            </button>
            <div
              id={panelId}
              role="group"
              aria-label={item.title}
              hidden={!expanded}
              className={cn(
                'pointer-events-auto absolute z-10 w-64 rounded-card p-4 text-left text-sm shadow-overlay',
                night ? 'bg-white text-night' : 'bg-night text-white',
                toLeft ? 'right-6' : 'left-6',
                upwards ? 'bottom-6' : 'top-6',
                wide && (wideLeft ? 'lg:right-6 lg:left-auto' : 'lg:right-auto lg:left-6'),
                wide && (wideUp ? 'lg:top-auto lg:bottom-6' : 'lg:top-6 lg:bottom-auto'),
              )}
            >
              <p className="font-semibold">{item.title}</p>
              <p className={cn('mt-1', night ? 'text-steel' : 'text-steel-night')}>{item.text}</p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
