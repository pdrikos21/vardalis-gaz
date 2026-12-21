/**
 * Όλα τα blocks του Page Builder, με τη σειρά που εμφανίζονται στο
 * "Προσθήκη block" του admin. Κάθε block έχει config εδώ (πεδία στο CMS)
 * και component στο src/components/blocks (εμφάνιση στο site).
 */
import { CallToActionBlock } from './call-to-action'
import { ContentBlock } from './content'
import { HeroBlock } from './hero'
import { ServiceGridBlock } from './service-grid'
import { StatsBlock } from './stats'

export const PAGE_BLOCKS = [
  HeroBlock,
  ContentBlock,
  ServiceGridBlock,
  StatsBlock,
  CallToActionBlock,
]
