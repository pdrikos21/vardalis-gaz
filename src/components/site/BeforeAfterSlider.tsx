'use client'
/**
 * Σύγκριση "Πριν και μετά": οι δύο φωτογραφίες η μία πάνω στην άλλη και μια
 * λαβή που σύρεται. Αριστερά της λαβής φαίνεται το "πριν", δεξιά το "μετά".
 *
 * - Ποντίκι ή δάχτυλο: σύρσιμο (ή πάτημα) οπουδήποτε πάνω στη φωτογραφία.
 *   Στο κινητό η κάθετη κύλιση της σελίδας συνεχίζει να δουλεύει
 *   (touch-action: pan-y): μόνο η οριζόντια κίνηση πάει στο slider.
 * - Πληκτρολόγιο και αναγνώστες οθόνης: ένα κανονικό range input (βέλη,
 *   Home, End, PageUp, PageDown), κρυμμένο οπτικά. Όταν έχει focus, η λαβή
 *   δείχνει το focus ring.
 * - Χωρίς JavaScript (ή πριν φορτώσει): στέκεται στη μέση, με τις δύο
 *   φωτογραφίες να φαίνονται μισές-μισές.
 */
import Image from 'next/image'
import React, { useRef, useState } from 'react'

import { Icon } from '@/components/ui'
import type { ImageData } from '@/lib/media'
import { sliderPosition } from '@/lib/slider'

export function BeforeAfterSlider({
  before,
  after,
  sizes = '(min-width: 1024px) 56rem, 100vw',
}: {
  before: ImageData
  after: ImageData
  /** Το πλάτος της φωτογραφίας στη σελίδα (για το σωστό μέγεθος αρχείου). */
  sizes?: string
}) {
  const [position, setPosition] = useState(50)
  const dragging = useRef(false)

  const moveTo = (element: HTMLElement, clientX: number) => {
    const rect = element.getBoundingClientRect()
    setPosition(sliderPosition(clientX, rect.left, rect.width))
  }

  const image = (data: ImageData) => (
    <Image
      src={data.url}
      width={data.width}
      height={data.height}
      alt={data.alt}
      sizes={sizes}
      // Χωρίς το "σύρσιμο εικόνας" του browser, που θα έκλεβε την κίνηση.
      draggable={false}
      className="absolute inset-0 size-full object-cover"
    />
  )

  return (
    <div
      className="group/ba relative aspect-[4/3] touch-pan-y overflow-hidden rounded-card bg-paper select-none"
      onPointerDown={(event) => {
        if (event.button !== 0) return
        dragging.current = true
        event.currentTarget.setPointerCapture(event.pointerId)
        moveTo(event.currentTarget, event.clientX)
      }}
      onPointerMove={(event) => {
        if (dragging.current) moveTo(event.currentTarget, event.clientX)
      }}
      onPointerUp={() => void (dragging.current = false)}
      onPointerCancel={() => void (dragging.current = false)}
    >
      {/* Από κάτω ολόκληρο το "μετά"... */}
      {image(after)}
      {/* ...και από πάνω το "πριν", κομμένο στη θέση της λαβής. */}
      <div
        data-testid="before-layer"
        className="absolute inset-0"
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
      >
        {image(before)}
      </div>

      <span className="pointer-events-none absolute top-3 left-3 rounded-control bg-night px-3 py-1 text-sm font-semibold text-white">
        Πριν
      </span>
      <span className="pointer-events-none absolute top-3 right-3 rounded-control bg-night px-3 py-1 text-sm font-semibold text-white">
        Μετά
      </span>

      {/* Η λαβή: λεπτή λευκή γραμμή και κύκλος με τα δύο βέλη. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white"
        style={{ left: `${position}%` }}
      >
        <span className="absolute top-1/2 left-1/2 flex size-11 -translate-1/2 items-center justify-center rounded-full bg-white text-night shadow-md group-has-[input:focus-visible]/ba:outline-3 group-has-[input:focus-visible]/ba:outline-offset-2 group-has-[input:focus-visible]/ba:outline-gasline">
          <Icon name="chevron" size={18} className="rotate-90" />
          <Icon name="chevron" size={18} className="-rotate-90" />
        </span>
      </div>

      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={position}
        onChange={(event) => setPosition(Number(event.target.value))}
        aria-label="Σύγκριση πριν και μετά"
        aria-valuetext={`${position}% πριν, ${100 - position}% μετά`}
        className="sr-only"
      />
    </div>
  )
}
