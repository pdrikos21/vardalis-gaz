/**
 * Block "Πρόσκληση (CTA)": τίτλος, κείμενο και κουμπιά, συνήθως στο τέλος
 * μιας σελίδας ("Χρειάζεστε προσφορά;"). Από προεπιλογή σε σκούρο φόντο.
 */
import React, { useId } from 'react'

import { Container } from '@/components/ui'
import { cn } from '@/lib/cn'
import type { SiteChrome } from '@/lib/site-chrome'
import type { CallToActionBlock } from '@/payload-types'

import { BlockActions, type BlockAction } from './BlockActions'

const tones = {
  paper: 'bg-paper',
  white: 'bg-white',
  night: 'on-night',
} as const

export function CallToActionSection({
  block,
  chrome,
  ruled,
}: {
  block: CallToActionBlock
  chrome: SiteChrome
  ruled: boolean
}) {
  const headingId = `${useId().replace(/:/g, '')}-cta`
  const tone = block.tone ?? 'night'
  const night = tone === 'night'

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        tones[tone],
        ruled && (night ? 'border-t border-steel' : 'border-t border-rule'),
      )}
    >
      <Container className="grid gap-8 py-16 sm:py-20 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div>
          <h2 id={headingId}>{block.heading}</h2>
          {block.text ? (
            <p
              className={cn(
                'mt-4 max-w-(--container-measure) text-lg',
                night ? 'text-steel-night' : 'text-steel',
              )}
            >
              {block.text}
            </p>
          ) : null}
        </div>
        <BlockActions
          actions={block.actions as BlockAction[] | null}
          onNight={night}
          phone={block.showPhone ? chrome.phone : null}
        />
      </Container>
    </section>
  )
}
