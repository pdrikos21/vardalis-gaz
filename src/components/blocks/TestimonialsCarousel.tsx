'use client'

/**
 * Το carousel των αξιολογήσεων (κύμα 9.14): οριζόντια λωρίδα με "κουμπώματα"
 * (scroll-snap), κουμπιά "Προηγούμενη / Επόμενη", swipe στο κινητό.
 *
 * Χωρίς αυτόματη κίνηση: ο επισκέπτης διαβάζει με τον δικό του ρυθμό. Η
 * λωρίδα είναι περιοχή με όνομα που εστιάζεται με Tab και κυλά με τα βέλη.
 * Τα κουμπιά απενεργοποιούνται στην αρχή και στο τέλος.
 */
import React, { useCallback, useEffect, useId, useRef, useState } from 'react'

import { Icon } from '@/components/ui'
import { cn } from '@/lib/cn'

export function TestimonialsCarousel({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  const trackId = `${useId().replace(/:/g, '')}-track`
  const trackRef = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ start: true, end: false })

  const measure = useCallback(() => {
    const track = trackRef.current
    if (!track) return
    const max = track.scrollWidth - track.clientWidth
    setEdges({ start: track.scrollLeft <= 4, end: track.scrollLeft >= max - 4 })
  }, [])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    measure()
    track.addEventListener('scroll', measure, { passive: true })
    window.addEventListener('resize', measure)
    return () => {
      track.removeEventListener('scroll', measure)
      window.removeEventListener('resize', measure)
    }
  }, [measure])

  const move = (direction: 1 | -1) => {
    const track = trackRef.current
    if (!track) return
    const card = track.querySelector<HTMLElement>('li')
    const step = card ? card.offsetWidth + 20 : track.clientWidth * 0.8
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    track.scrollBy({ left: direction * step, behavior: smooth ? 'smooth' : 'auto' })
  }

  const single = edges.start && edges.end

  return (
    <div>
      {/* Η περιοχή που κυλά (εστιάζεται, κυλά με τα βέλη), και μέσα της η λίστα. */}
      <div
        id={trackId}
        ref={trackRef}
        tabIndex={0}
        role="region"
        aria-label={label}
        className="-mx-5 snap-x snap-mandatory scroll-px-5 overflow-x-auto px-5 pb-2 [scrollbar-width:thin] sm:-mx-8 sm:scroll-px-8 sm:px-8"
      >
        <ul className="flex gap-5">{children}</ul>
      </div>
      {single ? null : (
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={() => move(-1)}
            disabled={edges.start}
            aria-controls={trackId}
            className={cn(
              'grid size-12 place-items-center rounded-full bg-white text-pipe ring-1 ring-rule ring-inset transition-colors hover:ring-pipe disabled:cursor-not-allowed disabled:opacity-40',
            )}
          >
            <Icon name="arrow" size={20} className="rotate-180" />
            <span className="sr-only">Προηγούμενη αξιολόγηση</span>
          </button>
          <button
            type="button"
            onClick={() => move(1)}
            disabled={edges.end}
            aria-controls={trackId}
            className="grid size-12 place-items-center rounded-full bg-white text-pipe ring-1 ring-rule ring-inset transition-colors hover:ring-pipe disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Icon name="arrow" size={20} />
            <span className="sr-only">Επόμενη αξιολόγηση</span>
          </button>
        </div>
      )}
    </div>
  )
}
