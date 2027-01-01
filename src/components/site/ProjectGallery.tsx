'use client'

/**
 * Το gallery ενός έργου (κύμα 9.14):
 *  - Masonry διάταξη (στήλες): κάθε φωτογραφία στη δική της αναλογία, χωρίς
 *    κόψιμο. Θολή προεπισκόπηση όσο φορτώνει, lazy loading.
 *  - Φίλτρα "Πριν / Κατά τη διάρκεια / Μετά" (αν οι φωτογραφίες έχουν
 *    φάση): κουμπιά εναλλαγής με aria-pressed και σημάδι ✓.
 *  - Κάθε φωτογραφία είναι κουμπί που ανοίγει το lightbox (GalleryLightbox,
 *    κατεβαίνει μόνο τότε), στη φωτογραφία που πατήθηκε. Το Esc το κλείνει
 *    και η εστίαση γυρνά εκεί που ήταν.
 */
import dynamic from 'next/dynamic'
import Image from 'next/image'
import React, { useMemo, useRef, useState } from 'react'

import { Icon } from '@/components/ui'
import { cn } from '@/lib/cn'
import type { ImageData } from '@/lib/media'

import type { LightboxSlide } from './GalleryLightbox'
import { sendHit } from './VisitTracker'

const GalleryLightbox = dynamic(() => import('./GalleryLightbox'), { ssr: false })

export type GalleryStage = 'before' | 'during' | 'after'

export interface GalleryItem {
  id: string
  image: ImageData
  caption: string | null
  stage: GalleryStage | null
  sources: LightboxSlide['srcSet']
}

const STAGE_LABELS: Record<GalleryStage, string> = {
  before: 'Πριν',
  during: 'Κατά τη διάρκεια',
  after: 'Μετά',
}

export function ProjectGallery({
  items,
  projectSlug,
}: {
  items: GalleryItem[]
  projectSlug: string
}) {
  const [filter, setFilter] = useState<GalleryStage | 'all'>('all')
  const [open, setOpen] = useState<number | null>(null)
  const returnFocus = useRef<HTMLButtonElement | null>(null)

  const stages = useMemo(
    () =>
      (['before', 'during', 'after'] as const).filter((stage) =>
        items.some((item) => item.stage === stage),
      ),
    [items],
  )
  const visible = filter === 'all' ? items : items.filter((item) => item.stage === filter)
  const slides: LightboxSlide[] = visible.map((item) => ({
    src: item.image.url,
    width: item.image.width,
    height: item.image.height,
    alt: item.image.alt,
    caption: item.caption,
    srcSet: item.sources,
  }))

  const choices: Array<[GalleryStage | 'all', string]> = [
    ['all', 'Όλες'],
    ...stages.map((stage) => [stage, STAGE_LABELS[stage]] as [GalleryStage, string]),
  ]

  return (
    <div>
      {stages.length > 1 ? (
        <div role="group" aria-label="Φάση" className="mb-6 flex flex-wrap gap-2">
          {choices.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className={cn(
                'inline-flex min-h-11 items-center gap-1.5 rounded-control px-4 font-semibold ring-1 ring-inset',
                filter === value
                  ? 'bg-pipe text-white ring-pipe'
                  : 'bg-white text-night ring-rule hover:ring-pipe',
              )}
            >
              {filter === value ? <Icon name="check" size={18} className="shrink-0" /> : null}
              {label}
            </button>
          ))}
        </div>
      ) : null}

      <ul className="columns-1 gap-5 sm:columns-2 lg:columns-3">
        {visible.map((item, index) => (
          <li key={item.id} className="mb-5 break-inside-avoid">
            <figure>
              <button
                type="button"
                onClick={(event) => {
                  returnFocus.current = event.currentTarget
                  setOpen(index)
                  sendHit('gallery', projectSlug)
                }}
                className="group block w-full cursor-zoom-in overflow-hidden rounded-card bg-paper"
              >
                <span className="sr-only">Μεγέθυνση: {item.image.alt}</span>
                <Image
                  src={item.image.url}
                  width={item.image.width}
                  height={item.image.height}
                  alt=""
                  loading="lazy"
                  sizes="(min-width: 1024px) 24rem, (min-width: 640px) 50vw, 100vw"
                  {...(item.image.blurDataURL
                    ? { placeholder: 'blur' as const, blurDataURL: item.image.blurDataURL }
                    : {})}
                  className="h-auto w-full transition-transform duration-300 ease-precise group-hover:scale-[1.02] motion-reduce:transition-none"
                />
              </button>
              {item.caption || item.stage ? (
                <figcaption className="mt-2 text-sm text-steel">
                  {item.stage ? (
                    <span className="mr-2 font-semibold text-night">
                      {STAGE_LABELS[item.stage]}
                    </span>
                  ) : null}
                  {item.caption}
                </figcaption>
              ) : null}
            </figure>
          </li>
        ))}
      </ul>

      {open !== null ? (
        <GalleryLightbox
          slides={slides}
          index={open}
          onClose={() => {
            setOpen(null)
            returnFocus.current?.focus()
          }}
        />
      ) : null}
    </div>
  )
}
