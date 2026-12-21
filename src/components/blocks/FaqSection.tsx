/**
 * Block "Συχνές ερωτήσεις": κάθε ερώτηση ανοίγει με ένα πάτημα.
 *
 * Με το <details>/<summary> του HTML: δουλεύει χωρίς JavaScript, με το
 * πληκτρολόγιο (Enter, Space) και με τους αναγνώστες οθόνης, και ο browser
 * βρίσκει κείμενο και μέσα σε κλειστές απαντήσεις (Ctrl+F). Τα δομημένα
 * δεδομένα για τη Google (FAQPage) τα βάζει μία φορά το RenderBlocks.
 */
import React from 'react'

import { Icon, Section } from '@/components/ui'
import { cn } from '@/lib/cn'
import { faqParagraphs } from '@/lib/pages'
import type { FaqBlock } from '@/payload-types'

export function FaqSection({ block, ruled }: { block: FaqBlock; ruled: boolean }) {
  const items = (block.items ?? []).filter((item) => item.question && item.answer)
  if (items.length === 0) return null
  const night = block.tone === 'night'

  return (
    <Section
      title={block.title || undefined}
      intro={block.intro || undefined}
      tone={block.tone}
      ruled={ruled}
    >
      <div
        className={cn(
          'max-w-(--container-measure) border-b',
          night ? 'border-steel' : 'border-rule',
        )}
      >
        {items.map((item, index) => (
          <details
            key={item.id ?? index}
            className={cn('group/faq border-t', night ? 'border-steel' : 'border-rule')}
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg font-semibold [&::-webkit-details-marker]:hidden">
              {item.question}
              <Icon
                name="chevron"
                size={22}
                className={cn(
                  'shrink-0 transition-transform duration-200 ease-precise group-open/faq:rotate-180 motion-reduce:transition-none',
                  night ? 'text-steel-night' : 'text-pipe',
                )}
              />
            </summary>
            <div className={cn('space-y-4 pr-10 pb-6', night ? 'text-steel-night' : 'text-steel')}>
              {faqParagraphs(item.answer).map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>
          </details>
        ))}
      </div>
    </Section>
  )
}
