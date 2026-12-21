/**
 * Ο production server για το Lighthouse CI, "ζεσταμένος".
 *
 * Ο server που μόλις ξεκίνησε είναι "κρύος": στο πρώτο αίτημα φορτώνει τον
 * κώδικα, συνδέεται στη βάση και γεμίζει την cache. Η πρώτη σελίδα που
 * μετριέται (η αρχική) έβγαινε έτσι πιο αργή από τις άλλες, χωρίς να φταίει
 * η ίδια. Στο πραγματικό site ο server ζεσταίνεται ΜΙΑ φορά μετά το ανέβασμα
 * και μετά εξυπηρετεί χιλιάδες επισκέψεις: αυτό πρέπει να μετράμε.
 *
 * Τι κάνει:
 *  1. Ξεκινά τον standalone server του Next.js (ίδιος με το Docker image),
 *     μέσα σε αυτή τη διεργασία: όταν το Lighthouse τον σταματήσει, δεν
 *     μένει τίποτα να τρέχει στο παρασκήνιο.
 *  2. Περιμένει να απαντήσει και ζητά κάθε σελίδα 2 φορές (μόνο το HTML:
 *     κανένα script δεν τρέχει, άρα και καμία μέτρηση επισκεψιμότητας).
 *  3. Γράφει "LHCI-WARM": το σήμα για το Lighthouse να αρχίσει (lighthouserc.cjs).
 *
 * Οι σελίδες είναι αυτές που μετρά το Lighthouse (lighthouserc.cjs).
 * Χρήση: node scripts/lhci-server.mjs (με PORT και HOSTNAME στο περιβάλλον,
 * όπως ο server.js). Το ξεκινά το ίδιο το Lighthouse CI.
 */
import { createRequire } from 'node:module'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const require = createRequire(import.meta.url)
const lhci = require(path.join(process.cwd(), 'lighthouserc.cjs'))
const paths = lhci.ci.collect.url.map((url) => new URL(url).pathname)
const base = `http://${process.env.HOSTNAME ?? '127.0.0.1'}:${process.env.PORT ?? '3000'}`
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// 1. Ο server (CommonJS) ξεκινά μόλις φορτωθεί.
await import(pathToFileURL(path.join(process.cwd(), '.next', 'standalone', 'server.js')).href)

/** Ένα αίτημα, με όλο το σώμα της απάντησης (όπως ένας browser). */
async function get(pathname) {
  const response = await fetch(`${base}${pathname}`, { headers: { 'user-agent': 'lhci-warmup' } })
  await response.arrayBuffer()
  return response.status
}

// 2. Αναμονή έως 60 δευτερόλεπτα να απαντήσει.
const deadline = Date.now() + 60_000
for (;;) {
  try {
    await get('/')
    break
  } catch {
    if (Date.now() > deadline) {
      console.error('[lhci-server] Ο server δεν απάντησε σε 60 δευτερόλεπτα.')
      process.exit(1)
    }
    await sleep(500)
  }
}

for (const pathname of paths) {
  for (let round = 0; round < 2; round += 1) {
    const status = await get(pathname)
    if (status >= 500) console.warn(`[lhci-server] ${pathname}: ${status}`)
  }
}

// 3. Έτοιμος.
console.log(`LHCI-WARM: ο server ζεστάθηκε (${paths.length} σελίδες).`)
