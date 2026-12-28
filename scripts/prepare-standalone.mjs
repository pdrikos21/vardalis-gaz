/**
 * Ετοιμάζει το standalone build του Next.js για να τρέξει τοπικά ή στο CI,
 * ακριβώς όπως μέσα στο Docker image.
 *
 * Το "next build" με output: 'standalone' φτιάχνει το .next/standalone/server.js,
 * αλλά ΔΕΝ αντιγράφει μέσα του:
 *   - τον φάκελο public/ (robots.txt, favicon κ.λπ.)
 *   - τον φάκελο .next/static/ (τα JS/CSS του build)
 * Το Dockerfile τα αντιγράφει με COPY. Εδώ κάνουμε το ίδιο με Node, ώστε να
 * δουλεύει ίδια σε Windows, Linux και macOS.
 *
 * Χρήση: node scripts/prepare-standalone.mjs   (μετά το pnpm build)
 */
import { cpSync, existsSync, readdirSync } from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const standalone = path.join(root, '.next', 'standalone')

if (!existsSync(path.join(standalone, 'server.js'))) {
  console.error('Δεν βρέθηκε το .next/standalone/server.js. Τρέξε πρώτα: pnpm build')
  process.exit(1)
}

// public/  ->  .next/standalone/public/
// Ο φάκελος είναι άδειος σήμερα και το git δεν κρατά άδειους φακέλους, οπότε σε
// καθαρό checkout (CI) δεν υπάρχει: τότε απλώς δεν αντιγράφεται τίποτα.
if (existsSync(path.join(root, 'public'))) {
  cpSync(path.join(root, 'public'), path.join(standalone, 'public'), { recursive: true })
}

// .next/static/  ->  .next/standalone/.next/static/
cpSync(path.join(root, '.next', 'static'), path.join(standalone, '.next', 'static'), {
  recursive: true,
})

// sharp (επεξεργασία εικόνων του Payload): στα Windows το πακέτο
// @img/sharp-win32-x64 έχει, δίπλα στο αρχείο .node, και τα DLL της libvips.
// Το Next.js αντιγράφει στο standalone μόνο το .node, οπότε ο server πέφτει
// με "Could not load the sharp module" μόλις φορτώσει το Payload. Εδώ
// συμπληρώνουμε ΟΛΟΚΛΗΡΑ τα πακέτα @img/* που υπάρχουν ήδη στο standalone.
// (Στο Linux/Docker δεν χρειάζεται, αλλά δεν πειράζει: απλώς ξαναγράφει τα ίδια.)
const pnpmRoot = path.join(root, 'node_modules', '.pnpm')
const pnpmStandalone = path.join(standalone, 'node_modules', '.pnpm')
if (existsSync(pnpmStandalone)) {
  for (const entry of readdirSync(pnpmStandalone)) {
    if (!entry.startsWith('@img+')) continue
    // "@img+sharp-win32-x64@0.35.6" -> πακέτο "@img/sharp-win32-x64"
    const name = entry.slice('@img+'.length).replace(/@[^@]+$/, '')
    const packageDir = path.join('node_modules', '@img', name)
    const source = path.join(pnpmRoot, entry, packageDir)
    if (existsSync(source)) {
      cpSync(source, path.join(pnpmStandalone, entry, packageDir), { recursive: true })
    }
  }
}

console.log('Το standalone build είναι έτοιμο: node .next/standalone/server.js')
