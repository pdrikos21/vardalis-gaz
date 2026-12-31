/**
 * Όλα τα blocks του Page Builder, με τη σειρά που εμφανίζονται στο
 * "Προσθήκη block" του admin. Κάθε block έχει config εδώ (πεδία στο CMS)
 * και component στο src/components/blocks (εμφάνιση στο site).
 */
import { BeforeAfterBlock } from './before-after'
import { CallToActionBlock } from './call-to-action'
import { CategoryCardsBlock } from './category-cards'
import { ContactFormBlock } from './contact-form'
import { ContentBlock } from './content'
import { FaqBlock } from './faq'
import { GasJourneyBlock } from './gas-journey'
import { HeroBlock } from './hero'
import { ProjectGridBlock } from './project-grid'
import { SavingsBlock } from './savings'
import { ServiceAreaBlock } from './service-area'
import { ServiceGridBlock } from './service-grid'
import { StatsBlock } from './stats'
import { SuppliersBlock } from './suppliers'
import { TeamBlock } from './team'
import { TestimonialsBlock } from './testimonials'
import { TimelineBlock } from './timeline'
import { VideoBlock } from './video'
import { WizardBlock } from './wizard'

export const PAGE_BLOCKS = [
  HeroBlock,
  ContentBlock,
  ServiceGridBlock,
  CategoryCardsBlock,
  ProjectGridBlock,
  BeforeAfterBlock,
  StatsBlock,
  TestimonialsBlock,
  TeamBlock,
  TimelineBlock,
  VideoBlock,
  ServiceAreaBlock,
  SuppliersBlock,
  FaqBlock,
  WizardBlock,
  SavingsBlock,
  GasJourneyBlock,
  ContactFormBlock,
  CallToActionBlock,
]
