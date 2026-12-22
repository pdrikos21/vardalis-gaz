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
  // Η 3D διαδρομή του αερίου είναι πάντα σκούρα (σαν μηχανολογικό σχέδιο).
  if (block.blockType === 'gasJourney') return 'night'
  return block.tone ?? 'paper'
}

/**
 * Η απάντηση μιας συχνής ερώτησης σε παραγράφους: κενή γραμμή ανάμεσα =
 * νέα παράγραφος (όπως λέει και η οδηγία στο CMS).
 */
export function faqParagraphs(answer: string): string[] {
  return answer
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
}

/** Μια συχνή ερώτηση, έτοιμη για εμφάνιση και για τη Google. */
export interface FaqItem {
  question: string
  answer: string
}

/**
 * Όλες οι συχνές ερωτήσεις μιας σελίδας, από όλα τα blocks "Συχνές
 * ερωτήσεις": η Google θέλει ΕΝΑ FAQPage ανά σελίδα.
 */
export function collectFaq(blocks: PageBlock[]): FaqItem[] {
  return blocks.flatMap((block) =>
    block.blockType === 'faq'
      ? (block.items ?? []).flatMap((item) => {
          const question = item.question?.trim()
          const answer = item.answer?.trim()
          return question && answer ? [{ question, answer }] : []
        })
      : [],
  )
}

/**
 * Έγγραφα με τη σειρά των ids που διάλεξε ο συντάκτης. Όσα ids δεν
 * βρέθηκαν (π.χ. έργο που έγινε πρόχειρο) απλώς λείπουν.
 */
export function orderByIds<T extends { id: number }>(docs: T[], ids: number[]): T[] {
  const byId = new Map(docs.map((doc) => [doc.id, doc]))
  return ids.flatMap((id) => byId.get(id) ?? [])
}

/**
 * Τα αρχικά ενός ονόματος (για μέλος ομάδας χωρίς φωτογραφία): "Γιώργος Β."
 * -> "ΓΒ". Τα ελληνικά κεφαλαία γράφονται χωρίς τόνο ("Άννα" -> "Α"): το
 * κάνει σωστά το toLocaleUpperCase('el').
 */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toLocaleUpperCase('el'))
    .join('')
}
