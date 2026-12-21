/**
 * Block "Hero": η εισαγωγή μιας σελίδας.
 *
 * Παραλλαγές:
 *  - split:  λευκό φόντο, κείμενο αριστερά και φωτογραφία δεξιά (από κάτω
 *            στο κινητό).
 *  - night:  σκούρο φόντο πάνω σε "χαρτί μηχανολογικού σχεδίου" (λεπτό
 *            πλέγμα), για τεχνικό, premium ύφος.
 *  - simple: μόνο κείμενο, για απλές εσωτερικές σελίδες.
 *
 * Όταν είναι το πρώτο block, ο τίτλος του είναι ο κύριος τίτλος της σελίδας
 * (h1) και η φωτογραφία φορτώνει αμέσως (είναι το LCP της σελίδας).
 */
import Image from 'next/image'
import React from 'react'

import { Breadcrumbs } from '@/components/site/Breadcrumbs'
import { Container, Dimension } from '@/components/ui'
import { cn } from '@/lib/cn'
import { toImage } from '@/lib/media'
import type { SiteChrome } from '@/lib/site-chrome'
import type { Crumb } from '@/lib/structured-data'
import type { HeroBlock } from '@/payload-types'

import { BlockActions, type BlockAction } from './BlockActions'

export function HeroSection({
  block,
  chrome,
  first,
  crumbs,
}: {
  block: HeroBlock
  chrome: SiteChrome
  first: boolean
  crumbs?: Crumb[]
}) {
  const night = block.variant === 'night'
  const image = block.variant === 'simple' ? null : toImage(block.image)
  const Heading = first ? 'h1' : 'h2'

  return (
    <section
      className={cn(night ? 'on-night blueprint-grid' : 'border-b border-rule bg-white')}
      aria-label={first ? undefined : block.heading}
    >
      <Container className={cn('pt-8 pb-14 sm:pb-20', crumbs?.length ? 'sm:pt-10' : 'sm:pt-16')}>
        {crumbs?.length ? <Breadcrumbs crumbs={crumbs} /> : null}
        <div
          className={cn(
            'grid gap-10',
            Boolean(crumbs?.length) && 'mt-8 sm:mt-10',
            image && 'lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-center',
          )}
        >
          <div>
            <Heading className="max-w-[20ch] text-(length:--text-h1) leading-(--text-h1--line-height)">
              {block.heading}
            </Heading>
            {block.lead ? (
              <p
                className={cn(
                  'mt-6 max-w-(--container-measure) text-lg',
                  night ? 'text-steel-night' : 'text-steel',
                )}
              >
                {block.lead}
              </p>
            ) : null}
            <div className="mt-8">
              <BlockActions
                actions={block.actions as BlockAction[] | null}
                onNight={night}
                emergency={block.showEmergency ? chrome.emergency : null}
              />
            </div>
          </div>
          {image ? (
            <div
              className={cn(
                'aspect-[4/3] overflow-hidden rounded-card',
                night ? 'ring-1 ring-steel' : 'bg-paper',
              )}
            >
              <Image
                src={image.url}
                width={image.width}
                height={image.height}
                alt={image.alt}
                // Πρώτο block: η μεγαλύτερη εικόνα της σελίδας, φορτώνει αμέσως.
                preload={first}
                loading={first ? undefined : 'lazy'}
                sizes="(min-width: 1024px) 34rem, 100vw"
                className="size-full object-cover"
              />
            </div>
          ) : null}
        </div>
        {block.measure ? <Dimension label={block.measure} className="mt-12 sm:mt-16" /> : null}
      </Container>
    </section>
  )
}
