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
import { cpSync, existsSync } from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const standalone = path.join(root, '.next', 'standalone')

if (!existsSync(path.join(standalone, 'server.js'))) {
  console.error('Δεν βρέθηκε το .next/standalone/server.js. Τρέξε πρώτα: pnpm build')
  process.exit(1)
}

// public/  ->  .next/standalone/public/
cpSync(path.join(root, 'public'), path.join(standalone, 'public'), { recursive: true })

// .next/static/  ->  .next/standalone/.next/static/
cpSync(path.join(root, '.next', 'static'), path.join(standalone, '.next', 'static'), {
  recursive: true,
})

console.log('Το standalone build είναι έτοιμο: node .next/standalone/server.js')
