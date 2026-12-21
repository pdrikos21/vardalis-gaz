/**
 * Βοηθητικά για τις σελίδες του Page Builder (καθαρές συναρτήσεις).
 */
import type { HeroBlock, Page } from '@/payload-types'

/** Το πρώτο Hero μιας σελίδας: δίνει περιγραφή και εικόνα για τη Google. */
export function heroOf(page: Pick<Page, 'layout'>): HeroBlock | undefined {
  return page.layout?.find((block): block is HeroBlock => block.blockType === 'hero')
}

/** Ένα block της σελίδας (οποιουδήποτε τύπου). */
export type PageBlock = Page['layout'][number]

/** Το φόντο κάθε block (για τη διαχωριστική γραμμή ανάμεσα σε ίδια φόντα). */
export function blockTone(block: PageBlock): 'paper' | 'white' | 'night' {
  if (block.blockType === 'hero') return block.variant === 'night' ? 'night' : 'white'
  return block.tone ?? 'paper'
}
