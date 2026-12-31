/**
 * Η "μηχανή" του Page Builder: παίρνει τα blocks μιας σελίδας από το CMS
 * και αποδίδει το σωστό component για το καθένα, με τη σειρά τους.
 *
 * - Το πρώτο Hero δίνει τον κύριο τίτλο (h1). Αν η σελίδα ΔΕΝ ξεκινά με
 *   Hero, μπαίνει πάνω η κεφαλίδα σελίδας με τον τίτλο της, ώστε κάθε σελίδα
 *   να έχει πάντα ακριβώς έναν h1 (προσβασιμότητα, SEO).
 * - Δύο διαδοχικές ενότητες με ίδιο φόντο χωρίζονται με λεπτή γραμμή.
 * - Ένα block άγνωστου τύπου (π.χ. από νεότερη έκδοση) απλώς παραλείπεται.
 * - Οι συχνές ερωτήσεις ΟΛΩΝ των blocks "Συχνές ερωτήσεις" πάνε στη Google
 *   ως ΕΝΑ FAQPage (ένα ανά σελίδα, όπως το θέλει η Google).
 */
import React from 'react'

import { JsonLd } from '@/components/site/JsonLd'
import { PageHeader } from '@/components/site/PageHeader'
import { blockTone, collectFaq, type PageBlock } from '@/lib/pages'
import type { SiteChrome } from '@/lib/site-chrome'
import { faqJsonLd, type Crumb } from '@/lib/structured-data'

import { BeforeAfterSection } from './BeforeAfterSection'
import { CallToActionSection } from './CallToActionSection'
import { CategoryCardsSection } from './CategoryCardsSection'
import { ContactFormSection } from './ContactFormSection'
import { ContentSection } from './ContentSection'
import { FaqSection } from './FaqSection'
import { GasJourneySection } from './GasJourneySection'
import { HeroSection } from './HeroSection'
import { ProjectGridSection } from './ProjectGridSection'
import { SavingsSection } from './SavingsSection'
import { ServiceAreaSection } from './ServiceAreaSection'
import { ServiceGridSection } from './ServiceGridSection'
import { StatsSection } from './StatsSection'
import { SuppliersSection } from './SuppliersSection'
import { TeamSection } from './TeamSection'
import { TestimonialsSection } from './TestimonialsSection'
import { TimelineSection } from './TimelineSection'
import { VideoSection } from './VideoSection'
import { WizardSection } from './WizardSection'

export function RenderBlocks({
  blocks,
  chrome,
  title,
  crumbs,
  path = '/',
}: {
  blocks: PageBlock[]
  chrome: SiteChrome
  /** Ο τίτλος της σελίδας (για την κεφαλίδα, αν δεν ξεκινά με Hero). */
  title: string
  crumbs?: Crumb[]
  /** Η διαδρομή της σελίδας, π.χ. "/etaireia" (η φόρμα τη γράφει στο αίτημα). */
  path?: string
}) {
  const startsWithHero = blocks[0]?.blockType === 'hero'
  const faq = collectFaq(blocks)

  return (
    <>
      {faq.length > 0 ? <JsonLd data={faqJsonLd(faq)} /> : null}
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
          case 'categoryCards':
            return <CategoryCardsSection key={key} block={block} ruled={ruled} />
          case 'projectGrid':
            return <ProjectGridSection key={key} block={block} ruled={ruled} />
          case 'beforeAfter':
            return <BeforeAfterSection key={key} block={block} ruled={ruled} />
          case 'stats':
            return <StatsSection key={key} block={block} ruled={ruled} />
          case 'testimonials':
            return <TestimonialsSection key={key} block={block} ruled={ruled} />
          case 'team':
            return <TeamSection key={key} block={block} ruled={ruled} />
          case 'timeline':
            return <TimelineSection key={key} block={block} ruled={ruled} />
          case 'video':
            return <VideoSection key={key} block={block} ruled={ruled} />
          case 'serviceArea':
            return <ServiceAreaSection key={key} block={block} chrome={chrome} ruled={ruled} />
          case 'suppliers':
            return <SuppliersSection key={key} block={block} ruled={ruled} />
          case 'faq':
            return <FaqSection key={key} block={block} ruled={ruled} />
          case 'wizard':
            return <WizardSection key={key} block={block} chrome={chrome} ruled={ruled} />
          case 'savings':
            return <SavingsSection key={key} block={block} ruled={ruled} />
          case 'gasJourney':
            return <GasJourneySection key={key} block={block} />
          case 'contactForm':
            return (
              <ContactFormSection
                key={key}
                block={block}
                chrome={chrome}
                path={path}
                ruled={ruled}
              />
            )
          case 'cta':
            return <CallToActionSection key={key} block={block} chrome={chrome} ruled={ruled} />
          default:
            return null
        }
      })}
    </>
  )
}
