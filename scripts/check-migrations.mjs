/**
 * Έλεγχος ότι οι migrations συμφωνούν με τον κώδικα (χωρίς βάση).
 *
 * Τρέχει το "payload migrate:create --skip-empty": αν οι συλλογές έχουν
 * αλλάξει χωρίς νέα migration, το Payload φτιάχνει νέο αρχείο. Τότε το
 * σβήνουμε και αποτυγχάνουμε με οδηγίες. Τρέχει στο CI σε κάθε push, ώστε
 * να μη φτάσει ποτέ στην παραγωγή αλλαγή σχήματος χωρίς migration.
 *
 * Χρήση: pnpm migrate:check
 */
import { execSync } from 'node:child_process'
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const dir = path.resolve('src/migrations')
const indexFile = path.join(dir, 'index.ts')
const before = new Set(readdirSync(dir))
// Το index.ts αλλάζει όταν δημιουργείται migration: το κρατάμε για επαναφορά.
const indexBefore = readFileSync(indexFile, 'utf8')

execSync('pnpm payload migrate:create schema_drift_check --skip-empty', { stdio: 'inherit' })

const created = readdirSync(dir).filter((file) => !before.has(file))
if (created.length === 0) {
  console.log('\nOK: οι migrations συμφωνούν με τις συλλογές του κώδικα.')
  process.exit(0)
}

// Επαναφορά: σβήνουμε ό,τι δημιουργήθηκε και ξαναγράφουμε το αρχικό index.ts,
// ώστε ο έλεγχος να μην αφήνει ποτέ αλλαγές πίσω του.
for (const file of created) rmSync(path.join(dir, file))
writeFileSync(indexFile, indexBefore)

console.error(
  '\nΣΦΑΛΜΑ: οι συλλογές άλλαξαν χωρίς migration.\n' +
    'Φτιάξε μία με:  pnpm migrate:create <onoma-allagis>\n' +
    'και πρόσθεσέ την στο commit.',
)
process.exit(1)
