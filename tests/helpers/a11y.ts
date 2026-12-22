/**
 * Έλεγχος προσβασιμότητας με το axe-core (κύμα 7.4).
 *
 * Το axe είναι το εργαλείο που χρησιμοποιούν και τα Lighthouse, Chrome
 * DevTools και οι επαγγελματικοί έλεγχοι WCAG. Ελέγχει τη σελίδα ΟΠΩΣ ΕΙΝΑΙ
 * εκείνη τη στιγμή (ανοιχτό μενού, μηνύματα λάθους, βήματα του οδηγού):
 * αντιθέσεις χρωμάτων, ετικέτες στα πεδία, ονόματα σε κουμπιά και links,
 * σειρά επικεφαλίδων, landmarks, ARIA κ.λπ.
 *
 * Κανόνες: WCAG 2.2 επίπεδο A και AA (ό,τι ζητά και ο ευρωπαϊκός νόμος για
 * την προσβασιμότητα, EAA), συν τις "καλές πρακτικές" του axe.
 */
import AxeBuilder from '@axe-core/playwright'
import { expect, type Page, type TestInfo } from '@playwright/test'

/** Οι κατηγορίες κανόνων που ελέγχουμε. */
export const A11Y_TAGS = [
  'wcag2a',
  'wcag2aa',
  'wcag21a',
  'wcag21aa',
  'wcag22a',
  'wcag22aa',
  'best-practice',
]

export interface A11yOptions {
  /** Πού βρισκόμαστε, για το μήνυμα λάθους (π.χ. "οδηγός, βήμα 2"). */
  label?: string
  /** Έλεγχος μόνο μέσα σε αυτό το στοιχείο (CSS selector). */
  include?: string
}

interface Violation {
  id: string
  impact?: string | null
  help: string
  helpUrl: string
  nodes: Array<{ target: unknown[]; failureSummary?: string }>
}

/** Ένα ευανάγνωστο μήνυμα: κανόνας, σοβαρότητα, ποια στοιχεία, τι να γίνει. */
export function formatViolations(violations: Violation[], where: string): string {
  const lines = [`Προσβασιμότητα (axe): ${violations.length} πρόβλημα(τα) στο ${where}`]
  for (const violation of violations) {
    lines.push('', `- ${violation.id} [${violation.impact ?? '?'}]: ${violation.help}`)
    lines.push(`  ${violation.helpUrl}`)
    for (const node of violation.nodes.slice(0, 5)) {
      lines.push(`  * ${node.target.join(' ')}`)
      const summary = node.failureSummary?.split('\n').slice(1, 3).join(' ').trim()
      if (summary) lines.push(`    ${summary}`)
    }
    if (violation.nodes.length > 5) lines.push(`  * ... και άλλα ${violation.nodes.length - 5}`)
  }
  return lines.join('\n')
}

/** Τρέχει το axe στη σελίδα και επιστρέφει τα προβλήματα (κενό = όλα καλά). */
export async function findA11yViolations(page: Page, options: A11yOptions = {}) {
  // Το περιεχόμενο των iframes (YouTube, Vimeo, χάρτης) δεν είναι δικό μας
  // και δεν ελέγχεται. Το ίδιο το iframe (π.χ. ότι έχει τίτλο) ελέγχεται.
  // Πρώτα options και μετά withTags: το options αντικαθιστά όλες τις ρυθμίσεις.
  let builder = new AxeBuilder({ page }).options({ iframes: false }).withTags(A11Y_TAGS)
  if (options.include) builder = builder.include(options.include)
  const { violations } = await builder.analyze()
  return violations as Violation[]
}

/**
 * Αποτυγχάνει το test αν η σελίδα έχει προβλήματα προσβασιμότητας. Τα
 * πλήρη αποτελέσματα επισυνάπτονται στην αναφορά του Playwright.
 */
export async function expectAccessible(
  page: Page,
  options: A11yOptions = {},
  testInfo?: TestInfo,
): Promise<void> {
  // Η σελίδα πρέπει πρώτα να "κάτσει": σε μια μετάβαση μέσα στο site (π.χ.
  // απάντηση στον οδηγό) το Next.js αφαιρεί για ένα κλάσμα του δευτερολέπτου
  // το <title> και βάζει το νέο. Περιμένουμε το νέο (έως 5 δευτερόλεπτα).
  // Σελίδα που πραγματικά δεν έχει τίτλο αποτυγχάνει εδώ, με σαφές μήνυμα.
  await expect(page, 'Η σελίδα δεν έχει <title>').toHaveTitle(/\S/)
  const violations = await findA11yViolations(page, options)
  if (violations.length === 0) return
  const where = `${new URL(page.url()).pathname}${options.label ? ` (${options.label})` : ''}`
  await testInfo?.attach('axe-violations.json', {
    body: JSON.stringify(violations, null, 2),
    contentType: 'application/json',
  })
  throw new Error(formatViolations(violations, where))
}
