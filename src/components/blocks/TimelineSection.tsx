/**
 * Block "Χρονολόγιο" (κύμα 9.14): οι σταθμοί της εταιρείας πάνω σε έναν
 * άξονα, σαν γραμμή διάστασης σε μηχανολογικό σχέδιο.
 *
 *  - Desktop (από 1024 px): οριζόντια, οι σταθμοί ο ένας δίπλα στον άλλο.
 *  - Κινητό: κάθετα, ο άξονας αριστερά.
 *
 * Ο άξονας "σχεδιάζεται" καθώς κατεβαίνει ο επισκέπτης και κάθε σταθμός
 * ανάβει όταν τον φτάσει (TimelineTrack). Προαιρετική ιστορική φωτογραφία
 * ανά σταθμό. Το περιεχόμενο είναι απλή αριθμημένη λίστα (<ol>): διαβάζεται
 * ολόκληρο και χωρίς JavaScript.
 */
import Image from 'next/image'
import React from 'react'

import { Section } from '@/components/ui'
import { cn } from '@/lib/cn'
import { toImage } from '@/lib/media'
import type { TimelineBlock } from '@/payload-types'

import { TimelineTrack } from './TimelineTrack'

export function TimelineSection({ block, ruled }: { block: TimelineBlock; ruled: boolean }) {
  const items = (block.items ?? []).filter((item) => item.year && item.title)
  if (items.length === 0) return null
  const night = block.tone === 'night'
  const HeadingTag = block.title ? 'h3' : 'h2'
  const columns = Math.min(items.length, 5)

  return (
    <Section
      title={block.title || undefined}
      intro={block.intro || undefined}
      tone={block.tone}
      ruled={ruled}
    >
      <TimelineTrack
        className={cn(
          'timeline relative grid gap-10 pl-8 lg:gap-8 lg:pt-12 lg:pl-0',
          columns === 2 && 'lg:grid-cols-2',
          columns === 3 && 'lg:grid-cols-3',
          columns === 4 && 'lg:grid-cols-4',
          columns >= 5 && 'lg:grid-cols-5',
        )}
      >
        {/* Ο άξονας: αχνός ολόκληρος, και από πάνω του το κομμάτι που έχει "σχεδιαστεί". */}
        <li aria-hidden="true" className="timeline-axis contents">
          <span
            className={cn(
              'absolute top-0 bottom-0 left-2 w-px lg:top-3 lg:right-0 lg:bottom-auto lg:left-0 lg:h-px lg:w-auto',
              night ? 'bg-steel' : 'bg-rule',
            )}
          />
          <span
            className={cn(
              'timeline-progress absolute top-0 bottom-0 left-2 w-0.5 -translate-x-px lg:top-3 lg:right-0 lg:bottom-auto lg:left-0 lg:h-0.5 lg:w-auto lg:translate-x-0 lg:-translate-y-px',
              night ? 'bg-meter' : 'bg-pipe',
            )}
          />
        </li>
        {items.map((item, index) => {
          const image = toImage(item.image)
          return (
            <li key={item.id ?? index} className="timeline-station relative">
              {/* Η "χαραγή" του σταθμού πάνω στον άξονα. */}
              <span
                aria-hidden="true"
                className={cn(
                  'timeline-mark absolute top-1.5 -left-8 size-3.5 rounded-full border-2 lg:-top-11 lg:left-0',
                  night ? 'border-meter bg-night' : 'border-pipe bg-white',
                )}
              />
              <p
                className={cn(
                  'text-3xl leading-none font-[750] tracking-[-0.02em] tabular-nums lg:text-4xl',
                  night ? 'text-white' : 'text-pipe',
                )}
              >
                {item.year}
              </p>
              <HeadingTag className="mt-3 text-xl">{item.title}</HeadingTag>
              {item.text ? (
                <p className={cn('mt-2', night ? 'text-steel-night' : 'text-steel')}>{item.text}</p>
              ) : null}
              {image ? (
                <Image
                  src={image.url}
                  width={image.width}
                  height={image.height}
                  alt={image.alt}
                  loading="lazy"
                  sizes="(min-width: 1024px) 14rem, 100vw"
                  className="mt-4 aspect-[4/3] w-full rounded-card object-cover grayscale-[35%]"
                />
              ) : null}
            </li>
          )
        })}
      </TimelineTrack>
    </Section>
  )
}
