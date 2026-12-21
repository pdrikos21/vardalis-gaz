/**
 * Όλα τα blocks του Page Builder, με τη σειρά που εμφανίζονται στο
 * "Προσθήκη block" του admin. Κάθε block έχει config εδώ (πεδία στο CMS)
 * και component στο src/components/blocks (εμφάνιση στο site).
 */
import { BeforeAfterBlock } from './before-after'
import { CallToActionBlock } from './call-to-action'
import { ContentBlock } from './content'
import { FaqBlock } from './faq'
import { HeroBlock } from './hero'
import { ProjectGridBlock } from './project-grid'
import { ServiceGridBlock } from './service-grid'
import { StatsBlock } from './stats'
import { SuppliersBlock } from './suppliers'
import { TimelineBlock } from './timeline'

export const PAGE_BLOCKS = [
  HeroBlock,
  ContentBlock,
  ServiceGridBlock,
  ProjectGridBlock,
  BeforeAfterBlock,
  StatsBlock,
  TimelineBlock,
  SuppliersBlock,
  FaqBlock,
  CallToActionBlock,
]
