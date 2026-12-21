/**
 * Block "Χρονολόγιο": οι σταθμοί της εταιρείας σε μια κάθετη γραμμή, σαν
 * άξονας σε μηχανολογικό σχέδιο: κάθε σταθμός είναι μια "χαραγή" πάνω της.
 * Στο desktop το έτος είναι αριστερά από τη γραμμή, στο κινητό πάνω από το
 * κείμενο (και τα δύο δεξιά από τη γραμμή).
 */
import React from 'react'

import { Section } from '@/components/ui'
import { cn } from '@/lib/cn'
import type { TimelineBlock } from '@/payload-types'

export function TimelineSection({ block, ruled }: { block: TimelineBlock; ruled: boolean }) {
  const items = (block.items ?? []).filter((item) => item.year && item.title)
  if (items.length === 0) return null
  const night = block.tone === 'night'
  const HeadingTag = block.title ? 'h3' : 'h2'
  // Το χρώμα του άξονα: σκούρο γκρι σε ανοιχτό φόντο, ανοιχτό σε σκούρο.
  const line = night ? 'border-steel' : 'border-rule-strong'

  return (
    <Section
      title={block.title || undefined}
      intro={block.intro || undefined}
      tone={block.tone}
      ruled={ruled}
    >
      <ol className="max-w-3xl">
        {items.map((item, index) => {
          const last = index === items.length - 1
          return (
            <li
              key={item.id ?? index}
              className={cn(
                // Κινητό: ο άξονας είναι στο αριστερό άκρο ολόκληρου του σταθμού
                // (έτος και κείμενο), ώστε η γραμμή να μη "σπάει" ανάμεσά τους.
                'relative border-l pl-7 sm:grid sm:grid-cols-[8rem_1fr] sm:gap-8 sm:border-l-0 sm:pb-0 sm:pl-0',
                last ? 'pb-0' : 'pb-12',
                line,
              )}
            >
              <p
                className={cn(
                  'font-heading text-2xl leading-none tabular-nums [font-variation-settings:var(--font-heading-axes)] sm:pt-1 sm:text-right',
                  night ? 'text-white' : 'text-pipe',
                )}
              >
                {item.year}
              </p>
              <div
                className={cn(
                  // Desktop: ο άξονας ανάμεσα στο έτος και στο κείμενο.
                  'mt-3 sm:relative sm:mt-0 sm:border-l sm:pl-7',
                  last ? 'sm:pb-0' : 'sm:pb-12',
                  line,
                )}
              >
                {/* Η "χαραγή" του σταθμού: οριζόντια γραμμή πάνω στον άξονα. */}
                <span
                  aria-hidden
                  className={cn('absolute top-3 -left-2 h-0.5 w-4', night ? 'bg-meter' : 'bg-pipe')}
                />
                <HeadingTag className="text-xl">{item.title}</HeadingTag>
                {item.text ? (
                  <p className={cn('mt-2', night ? 'text-steel-night' : 'text-steel')}>
                    {item.text}
                  </p>
                ) : null}
              </div>
            </li>
          )
        })}
      </ol>
    </Section>
  )
}
