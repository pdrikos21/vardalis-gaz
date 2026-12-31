'use client'

/**
 * Φωτογραφία και τεχνικό σχέδιο μιας υπηρεσίας (κύμα 9.12), στο ΙΔΙΟ
 * πλαίσιο με επιλογή "Φωτογραφία / Τεχνικό σχέδιο".
 *
 * - Το πλαίσιο έχει σταθερή αναλογία (4:3): η εναλλαγή δεν μετακινεί τίποτα
 *   στη σελίδα.
 * - Η φωτογραφία φορτώνει αμέσως (είναι το LCP της σελίδας). Το σχέδιο
 *   φορτώνει μόνο όταν ζητηθεί: μέχρι τότε είναι κρυφό (hidden) και ο
 *   browser δεν το κατεβάζει (loading="lazy").
 * - Τα δύο κουμπιά είναι "εναλλαγής" (aria-pressed), σε ομάδα με όνομα:
 *   ο αναγνώστης οθόνης λέει "Προβολή, Φωτογραφία, πατημένο".
 * - Το σχέδιο δείχνεται ολόκληρο (object-contain) πάνω σε λευκό, με τη
 *   λεζάντα του (π.χ. "Ενδεικτικό σχέδιο").
 */
import Image from 'next/image'
import React, { useState } from 'react'

import { Icon } from '@/components/ui'
import { cn } from '@/lib/cn'
import type { ImageData } from '@/lib/media'

type View = 'photo' | 'diagram'

const SIZES =
  '(min-width: 1024px) 30rem, (min-width: 640px) calc(100vw - 4rem), calc(100vw - 2.5rem)'

export function ServiceMedia({
  photo,
  diagram,
  caption,
}: {
  photo: ImageData
  diagram: ImageData
  caption: string | null
}) {
  const [view, setView] = useState<View>('photo')
  const showDiagram = view === 'diagram'

  return (
    <figure>
      <div className="relative aspect-[4/3] overflow-hidden rounded-card bg-paper">
        <Image
          src={photo.url}
          width={photo.width}
          height={photo.height}
          alt={photo.alt}
          preload
          sizes={SIZES}
          hidden={showDiagram}
          className="size-full object-cover"
        />
        <Image
          src={diagram.url}
          width={diagram.width}
          height={diagram.height}
          alt={diagram.alt}
          loading="lazy"
          sizes={SIZES}
          hidden={!showDiagram}
          className="size-full bg-white object-contain p-3"
        />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Προβολή"
          className="inline-flex rounded-control border border-rule bg-white p-1"
        >
          {(
            [
              ['photo', 'Φωτογραφία'],
              ['diagram', 'Τεχνικό σχέδιο'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={view === value}
              onClick={() => setView(value)}
              className={cn(
                'inline-flex min-h-11 items-center gap-1.5 rounded-control px-4 text-sm font-semibold',
                view === value ? 'bg-night text-white' : 'text-night hover:bg-paper',
              )}
            >
              {/* Η ενεργή επιλογή έχει και σημάδι, όχι μόνο χρώμα. */}
              {view === value ? <Icon name="check" size={16} className="shrink-0" /> : null}
              {label}
            </button>
          ))}
        </div>
        {showDiagram && caption ? (
          <figcaption className="text-sm text-steel">{caption}</figcaption>
        ) : null}
      </div>
    </figure>
  )
}
