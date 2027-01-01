/**
 * pnpm media:regenerate (κύμα 9.14): ξαναφτιάχνει τα μεγέθη (480 έως 2560
 * px) και τη θολή προεπισκόπηση για τις φωτογραφίες που ανέβηκαν ΠΡΙΝ από
 * αυτά. Οι νέες φωτογραφίες τα παίρνουν μόνες τους στο ανέβασμα.
 *
 * Για κάθε αρχείο της βιβλιοθήκης χωρίς θολή προεπισκόπηση: διαβάζει το
 * αρχικό (από τον δίσκο, ή από το Cloudflare R2 αν είναι εκεί) και το
 * ξανανεβάζει στο ίδιο έγγραφο: το Payload ξαναφτιάχνει όλα τα μεγέθη.
 * Τα alt, οι λεζάντες και οι συνδέσεις με σελίδες μένουν ίδια.
 *
 * Ασφαλές να ξανατρέξει: όσα έχουν ήδη θολή προεπισκόπηση προσπερνιούνται.
 */
import config from '@payload-config'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { getPayload } from 'payload'

const payload = await getPayload({ config })
const { docs } = await payload.find({
  collection: 'media',
  where: { blurDataURL: { exists: false } },
  limit: 10000,
  depth: 0,
  pagination: false,
})

let done = 0
let failed = 0
for (const doc of docs) {
  // Μόνο φωτογραφίες: τα SVG (π.χ. λογότυπα) δεν έχουν μεγέθη ούτε θόλωμα.
  if (!doc.filename || !doc.mimeType?.startsWith('image/') || doc.mimeType === 'image/svg+xml') {
    continue
  }
  try {
    // Στον δίσκο (ανάπτυξη, demo) ή στο R2 (πλήρης διεύθυνση https://).
    const data = doc.url?.startsWith('http')
      ? Buffer.from(await (await fetch(doc.url)).arrayBuffer())
      : await readFile(path.resolve('media', doc.filename))
    await payload.update({
      collection: 'media',
      id: doc.id,
      data: {},
      file: { data, mimetype: doc.mimeType, name: doc.filename, size: data.length },
      overwriteExistingFiles: true,
    } as Parameters<typeof payload.update>[0])
    done++
  } catch (error) {
    failed++
    console.warn(`  [ΠΡΟΣΟΧΗ] ${doc.filename}: ${String(error)}`)
  }
}
console.log(`Ξαναφτιάχτηκαν: ${done} φωτογραφίες${failed ? `, ${failed} απέτυχαν` : ''}.`)
process.exit(failed > 0 ? 1 : 0)
