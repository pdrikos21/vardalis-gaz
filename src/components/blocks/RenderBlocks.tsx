/**
 * Η "μηχανή" του Page Builder: παίρνει τα blocks μιας σελίδας από το CMS
 * και αποδίδει το σωστό component για το καθένα, με τη σειρά τους.
 *
 * - Το πρώτο Hero δίνει τον κύριο τίτλο (h1). Αν η σελίδα ΔΕΝ ξεκινά με
 *   Hero, μπαίνει πάνω η κεφαλίδα σελίδας με τον τίτλο της, ώστε κάθε σελίδα
 *   να έχει πάντα ακριβώς έναν h1 (προσβασιμότητα, SEO).
 * - Δύο διαδοχικές ενότητες με ίδιο φόντο χωρίζονται με λεπτή γραμμή.
 * - Ένα block άγνωστου τύπου (π.χ. από νεότερη έκδοση) απλώς παραλείπεται.
 */
import React from 'react'

import { PageHeader } from '@/components/site/PageHeader'
import { blockTone, type PageBlock } from '@/lib/pages'
import type { SiteChrome } from '@/lib/site-chrome'
import type { Crumb } from '@/lib/structured-data'

import { CallToActionSection } from './CallToActionSection'
import { ContentSection } from './ContentSection'
import { HeroSection } from './HeroSection'
import { ServiceGridSection } from './ServiceGridSection'
import { StatsSection } from './StatsSection'

export function RenderBlocks({
  blocks,
  chrome,
  title,
  crumbs,
}: {
  blocks: PageBlock[]
  chrome: SiteChrome
  /** Ο τίτλος της σελίδας (για την κεφαλίδα, αν δεν ξεκινά με Hero). */
  title: string
  crumbs?: Crumb[]
}) {
  const startsWithHero = blocks[0]?.blockType === 'hero'

  return (
    <>
      {startsWithHero ? null : <PageHeader crumbs={crumbs} title={title} />}
      {blocks.map((block, index) => {
        const key = block.id ?? `${block.blockType}-${index}`
        // Η κεφαλίδα σελίδας είναι λευκή: μετρά ως "προηγούμενο" φόντο.
        const previous = index > 0 ? blockTone(blocks[index - 1]) : startsWithHero ? null : 'white'
        const ruled = previous === blockTone(block)

        switch (block.blockType) {
          case 'hero':
            return (
              <HeroSection
                key={key}
                block={block}
                chrome={chrome}
                first={index === 0}
                crumbs={index === 0 ? crumbs : undefined}
              />
            )
          case 'content':
            return <ContentSection key={key} block={block} ruled={ruled} />
          case 'serviceGrid':
            return <ServiceGridSection key={key} block={block} ruled={ruled} />
          case 'stats':
            return <StatsSection key={key} block={block} ruled={ruled} />
          case 'cta':
            return <CallToActionSection key={key} block={block} chrome={chrome} ruled={ruled} />
          default:
            return null
        }
      })}
    </>
  )
}
