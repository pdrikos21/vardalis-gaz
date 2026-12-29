/**
 * Οι βαθμοί του Lighthouse στο README (κύμα 9.9): "pnpm portfolio:lighthouse".
 *
 * Διαβάζει τη ΔΙΑΜΕΣΗ μέτρηση κάθε σελίδας από το .lighthouseci/manifest.json
 * (το γράφει το "pnpm lhci") και γράφει έναν πίνακα με τους 4 βαθμούς ανάμεσα
 * στα σημάδια <!-- lighthouse:start --> και <!-- lighthouse:end --> του README.
 *
 * Μόνο οι αριθμοί δημοσιεύονται: οι πλήρεις αναφορές (HTML/JSON) μένουν
 * τοπικά και δεν μπαίνουν ποτέ στο git.
 */
import { readFileSync, writeFileSync } from 'node:fs'

const MANIFEST = '.lighthouseci/manifest.json'
const README = 'README.md'
const START = '<!-- lighthouse:start -->'
const END = '<!-- lighthouse:end -->'

// Οι σελίδες του πίνακα, με τη σειρά τους. Ο οδηγός σχεδίασης (/styleguide)
// δεν μπαίνει: είναι εσωτερική σελίδα με ΟΛΑ τα στοιχεία μαζί.
const PAGES = [
  ['/', 'Home'],
  ['/ypiresies', 'Services'],
  ['/erga', 'Projects'],
  ['/epikoinonia', 'Contact form'],
  ['/exoikonomisi', 'Savings calculator'],
  ['/styleguide/3d', '3D sections'],
]

// Το SEO δεν μετρά στις εσωτερικές σελίδες (είναι σκόπιμα "noindex").
const NO_SEO = new Set(['/styleguide/3d'])

let manifest
try {
  manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'))
} catch {
  console.error(`Δεν βρέθηκε το ${MANIFEST}: τρέξτε πρώτα "pnpm build" και "pnpm lhci".`)
  process.exit(1)
}

/** Βαθμός 0-1 σε 0-100 (ή "-" αν λείπει). */
const score = (value) => (typeof value === 'number' ? String(Math.round(value * 100)) : '-')

const rows = []
for (const [pathname, label] of PAGES) {
  const run = manifest.find(
    (entry) => entry.isRepresentativeRun && new URL(entry.url).pathname === pathname,
  )
  if (!run) {
    console.error(`Λείπει η μέτρηση της σελίδας ${pathname}.`)
    process.exit(1)
  }
  const s = run.summary
  rows.push(
    `| ${label} | ${score(s.performance)} | ${score(s.accessibility)} | ${score(s['best-practices'])} | ${NO_SEO.has(pathname) ? '-' : score(s.seo)} |`,
  )
}

const date = new Date().toISOString().slice(0, 10)
const table = [
  START,
  '',
  '| Page | Performance | Accessibility | Best Practices | SEO |',
  '| ---- | ----------- | ------------- | -------------- | --- |',
  ...rows,
  '',
  `Lighthouse CI, mobile emulation with a throttled network, median of 3 runs on the production build (${date}). The 3D sections page is internal (noindex), so SEO does not apply.`,
  '',
  END,
].join('\n')

const readme = readFileSync(README, 'utf8')
const from = readme.indexOf(START)
const to = readme.indexOf(END)
if (from === -1 || to === -1) {
  console.error(`Λείπουν τα σημάδια ${START} / ${END} από το ${README}.`)
  process.exit(1)
}
writeFileSync(README, readme.slice(0, from) + table + readme.slice(to + END.length))
console.log(rows.join('\n'))
