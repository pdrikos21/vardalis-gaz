/**
 * Κατεβάζει το παλιό site (vardalisgaz.gr, WordPress) για την εισαγωγή του
 * κύματος 8.1. Χρήση:  pnpm legacy:fetch
 *
 * Διαβάζει ΜΟΝΟ το δημόσιο API του WordPress (/wp-json/wp/v2) και γράφει
 * στον φάκελο legacy-import/ (δεν μπαίνει στο git):
 *  - pages.json:  όλες οι σελίδες, με το HTML τους,
 *  - media.json:  όλες οι φωτογραφίες της βιβλιοθήκης του WordPress,
 *  - files/...:   τα ίδια τα αρχεία (στο πλήρες μέγεθος), με τη διαδρομή
 *                 τους μετά το "wp-content/uploads/" (π.χ. files/2019/09/x.jpg).
 *
 * Ξανατρέχει με ασφάλεια: όσα αρχεία έχουν ήδη κατέβει δεν ξανακατεβαίνουν.
 * Δεν αγγίζει τη βάση: αυτό το κάνει το "pnpm legacy:import".
 */
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { fullSizeUrl, isUploadedImage, normalizeLegacyUrl } from '../../src/lib/legacy/clean'

import { LEGACY_DIR, legacyFilePath } from './files'

const API = 'https://www.vardalisgaz.gr/wp-json/wp/v2'
const OUT = LEGACY_DIR
/** Πόσα αρχεία κατεβαίνουν ταυτόχρονα: λίγα, για να μη φορτωθεί ο παλιός server. */
const PARALLEL = 4

interface WpPage {
  id: number
  slug: string
  title: { rendered: string }
  content: { rendered: string }
  modified: string
}
interface WpMedia {
  id: number
  source_url: string
  mime_type: string
  alt_text: string
  title: { rendered: string }
  post: number | null
}

/** GET με 3 προσπάθειες (ο παλιός server αργεί μερικές φορές). */
async function get(url: string): Promise<Response> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(url, { headers: { 'User-Agent': 'vardalis-gaz-migration' } })
      if (response.ok) return response
      if (response.status === 404) throw new Error(`404: ${url}`)
      throw new Error(`HTTP ${response.status}: ${url}`)
    } catch (error) {
      if (attempt >= 3 || String(error).includes('404')) throw error
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt))
    }
  }
}

/** Όλες οι σελίδες ενός τύπου του API (ανά 100). */
async function getAll<T>(endpoint: string, fields: string): Promise<T[]> {
  const all: T[] = []
  for (let page = 1; ; page += 1) {
    const response = await get(`${API}/${endpoint}?per_page=100&page=${page}&_fields=${fields}`)
    all.push(...((await response.json()) as T[]))
    const totalPages = Number(response.headers.get('x-wp-totalpages') ?? '1')
    if (page >= totalPages) return all
  }
}

async function download(url: string): Promise<'new' | 'exists' | 'missing'> {
  const file = legacyFilePath(OUT, url)
  if (existsSync(file)) return 'exists'
  try {
    const response = await get(url)
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(file, Buffer.from(await response.arrayBuffer()))
    return 'new'
  } catch {
    return 'missing'
  }
}

async function main() {
  await mkdir(OUT, { recursive: true })

  console.log('Σελίδες...')
  const pages = await getAll<WpPage>('pages', 'id,slug,title,content,modified')
  await writeFile(path.join(OUT, 'pages.json'), JSON.stringify(pages, null, 2))

  console.log('Βιβλιοθήκη φωτογραφιών...')
  const media = await getAll<WpMedia>('media', 'id,source_url,mime_type,alt_text,title,post')
  await writeFile(path.join(OUT, 'media.json'), JSON.stringify(media, null, 2))

  // Τα αρχεία: όσα είναι στη βιβλιοθήκη ΚΑΙ όσα αναφέρονται στο HTML των
  // σελίδων (φωτογραφίες και PDF), πάντα στο πλήρες μέγεθος.
  const urls = new Set<string>()
  for (const item of media) urls.add(normalizeLegacyUrl(item.source_url))
  for (const page of pages) {
    const found = page.content.rendered.match(
      /(?:https?:)?\/\/[^\s"'()<>]+\/wp-content\/uploads\/[^\s"'()<>]+/g,
    )
    for (const url of found ?? []) {
      if (isUploadedImage(url)) urls.add(fullSizeUrl(url))
      else if (/\.pdf$/i.test(url)) urls.add(normalizeLegacyUrl(url))
    }
  }

  console.log(`Αρχεία: ${urls.size}...`)
  const queue = [...urls]
  const result = { new: 0, exists: 0, missing: [] as string[] }
  await Promise.all(
    Array.from({ length: PARALLEL }, async () => {
      for (let url = queue.shift(); url; url = queue.shift()) {
        const status = await download(url)
        if (status === 'missing') result.missing.push(url)
        else result[status] += 1
      }
    }),
  )

  console.log('')
  console.log('===== ΠΑΛΙΟ SITE: ΚΑΤΕΒΗΚΕ =====')
  console.log(`Σελίδες: ${pages.length}`)
  console.log(`Φωτογραφίες στη βιβλιοθήκη: ${media.length}`)
  console.log(
    `Αρχεία: ${result.new} νέα, ${result.exists} υπήρχαν ήδη, ${result.missing.length} δεν βρέθηκαν`,
  )
  for (const url of result.missing) console.log(`  Δεν βρέθηκε: ${url}`)
  console.log(`Φάκελος: ${OUT}`)
}

await main()
