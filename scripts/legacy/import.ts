/**
 * Εισαγωγή του παλιού site στο CMS (κύμα 8.1). Χρήση:  pnpm legacy:import
 *
 * Πρώτα το "pnpm legacy:fetch" (κατεβάζει το παλιό site στο legacy-import/).
 * Όλα μπαίνουν ως ΠΡΟΧΕΙΡΑ και οι προμηθευτές ως ΚΡΥΦΟΙ: τίποτα δεν φαίνεται
 * στο site πριν το ελέγξει άνθρωπος. Ξανατρέχει με ασφάλεια (δεν φτιάχνει
 * διπλά και δεν αλλάζει ό,τι υπάρχει ήδη). Λεπτομέρειες: scripts/legacy/importer.ts.
 *
 * Τρέχει με το "payload run", άρα με τη βάση του .env (η βάση ανάπτυξης).
 */
import { existsSync } from 'node:fs'
import path from 'node:path'

import config from '@payload-config'
import { getPayload } from 'payload'

import { LEGACY_DIR } from './files'
import { importLegacy } from './importer'

if (!existsSync(path.join(LEGACY_DIR, 'pages.json'))) {
  console.error('Δεν βρέθηκε το legacy-import/pages.json. Τρέξτε πρώτα: pnpm legacy:fetch')
  process.exit(1)
}

const payload = await getPayload({ config })
const report = await importLegacy({ payload, dir: LEGACY_DIR, log: (line) => console.log(line) })

console.log('')
console.log('===== ΕΙΣΑΓΩΓΗ ΠΑΛΙΟΥ SITE =====')
console.log(`Νέα: ${report.created.length}, υπήρχαν ήδη: ${report.existing.length}`)
console.log(`Φωτογραφίες: ${report.media.created} νέες, ${report.media.reused} υπήρχαν ήδη`)
if (report.notes.length > 0) {
  console.log('Χρειάζονται προσοχή:')
  for (const note of report.notes) console.log(`  - ${note}`)
}
console.log('Όλα είναι ΠΡΟΧΕΙΡΑ: ελέγξτε τα στο admin και πατήστε "Publish".')
process.exit(0)
