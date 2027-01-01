/**
 * Το στατικό demo του site στο GitHub Pages (κύμα 9.10).
 *
 *   pnpm demo            φτιάχνει το demo στον φάκελο demo-dist/
 *   pnpm demo:publish    το φτιάχνει ΚΑΙ το ανεβάζει στο branch gh-pages
 *
 * Το GitHub Pages φιλοξενεί μόνο στατικά αρχεία, ενώ το site φτιάχνει κάθε
 * σελίδα από τη βάση τη στιγμή που ζητιέται. Γι' αυτό το demo είναι ένα
 * "στιγμιότυπο":
 *
 *  1. Production build με basePath /vardalis-gaz (το demo ζει στο
 *     https://pdrikos21.github.io/vardalis-gaz/) και NEXT_PUBLIC_DEMO=1
 *     (μπάρα "Demo", φόρμες απενεργοποιημένες, lib/demo.ts). Φάκελος build ο
 *     .next-demo, ώστε να μη χαλάσει το κανονικό build (.next).
 *  2. Ο production server ξεκινά τοπικά (θύρα 3500) πάνω στη βάση ΑΝΑΠΤΥΞΗΣ
 *     (DATABASE_URL του .env), με το πραγματικό περιεχόμενο. Πάντα με
 *     ALLOW_INDEXING=false: κάθε σελίδα έχει "noindex", ώστε το demo να μην
 *     ανταγωνίζεται το πραγματικό site στη Google.
 *  3. Κάθε δημόσια σελίδα, ξεκινώντας από την αρχική και ακολουθώντας τα
 *     links, σώζεται ως HTML. Μαζί: τα αρχεία του Next.js (JS, CSS,
 *     γραμματοσειρές), οι φωτογραφίες του Payload και τα εικονίδια.
 *  4. Με --publish: όλα πάνε στο branch gh-pages του repository (force push:
 *     το branch κρατά μόνο την τελευταία έκδοση του demo).
 *
 * Δεν μπαίνουν ποτέ: το admin, το API, πρόχειρα, αιτήματα πελατών.
 */
import { spawn, spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const BASE = '/vardalis-gaz'
const PORT = 3500
const ORIGIN = `http://localhost:${PORT}`
const DIST = '.next-demo'
const OUT = path.resolve('demo-dist')
const PUBLISH = process.argv.includes('--publish')
// Όριο ασφαλείας: ένα λάθος στα links δεν γίνεται ατελείωτο crawl.
const MAX_PAGES = 400
const isWindows = process.platform === 'win32'

// Οι ρυθμίσεις του build και του server του demo.
const env = {
  ...process.env,
  DEMO_BASE_PATH: BASE,
  NEXT_PUBLIC_DEMO: '1',
  NEXT_DIST_DIR: DIST,
  ALLOW_INDEXING: 'false',
  NEXT_TELEMETRY_DISABLED: '1',
}

/** Τρέχει μια εντολή και σταματά το script αν αποτύχει. */
function run(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: 'inherit', shell: isWindows, env, ...options })
  if (result.status !== 0) {
    throw new Error(`Απέτυχε: ${command} ${args.join(' ')}`)
  }
}

/**
 * Το git τρέχει ΧΩΡΙΣ shell (είναι κανονικό πρόγραμμα και στα Windows), ώστε
 * ορίσματα με κενά (π.χ. το όνομα του χρήστη) να μη "σπάνε" στα δύο.
 */
function git(args, options = {}) {
  run('git', args, { shell: false, ...options })
}

/** Τρέχει το git και επιστρέφει την έξοδό του (π.χ. git config user.name). */
function gitOutput(args) {
  return spawnSync('git', args, { encoding: 'utf8' }).stdout.trim()
}

// -----------------------------------------------------------------------
// 1. Production build του demo.
// -----------------------------------------------------------------------
// Το "next build" με άλλον φάκελο build προσθέτει μόνο του γραμμές στο
// tsconfig.json (και αλλάζει το next-env.d.ts). Κρατάμε τα αρχεία όπως ήταν
// και τα επαναφέρουμε μετά, ώστε το demo να μην αφήνει αλλαγές στο git.
// Κάθε build του demo ξεκινά από καθαρό φάκελο: το Next.js κρατά στο
// .next-demo/cache τα δεδομένα της βάσης από το προηγούμενο build, και θα
// έδειχνε παλιό περιεχόμενο (π.χ. από άλλη βάση).
rmSync(DIST, { recursive: true, force: true })

const keep = ['tsconfig.json', 'next-env.d.ts'].filter((file) => existsSync(file))
const saved = new Map(keep.map((file) => [file, readFileSync(file, 'utf8')]))
try {
  run('pnpm', ['build'])
} finally {
  for (const [file, text] of saved) {
    if (readFileSync(file, 'utf8') !== text) writeFileSync(file, text)
  }
}

// -----------------------------------------------------------------------
// 2. Ο server του demo (τοπικά, στη βάση ανάπτυξης).
// -----------------------------------------------------------------------
const server = spawn('pnpm', ['exec', 'next', 'start', '-p', String(PORT)], {
  stdio: 'ignore',
  shell: isWindows,
  env,
})

/** Σβήνει τον server (στα Windows και τις διεργασίες "παιδιά" του). */
function stopServer() {
  if (isWindows)
    spawnSync('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' })
  else server.kill()
}

/** Περιμένει μέχρι ο server να απαντήσει (έως 2 λεπτά). */
async function waitForServer() {
  for (let i = 0; i < 120; i++) {
    try {
      const response = await fetch(ORIGIN + BASE, { redirect: 'manual' })
      if (response.status < 500) return
    } catch {
      // Δεν ξεκίνησε ακόμα.
    }
    await new Promise((resolve) => setTimeout(resolve, 1000))
  }
  throw new Error('Ο server του demo δεν ξεκίνησε μέσα σε 2 λεπτά.')
}

// -----------------------------------------------------------------------
// 3. Τα αρχεία του demo.
// -----------------------------------------------------------------------

/**
 * Οι διευθύνσεις που βγάζει το Payload για τις φωτογραφίες (/api/media/...)
 * και τα links του CMS (π.χ. /ypiresies/...) δεν ξέρουν το basePath. Εδώ
 * παίρνουν το /vardalis-gaz μπροστά, και στα attributes του HTML και μέσα
 * στα δεδομένα που διαβάζει το React. Ό,τι έχει ήδη basePath, ή είναι
 * εξωτερικό (https://...), μένει ως έχει.
 */
function rewrite(html) {
  return html
    .replace(/(?<![\w.-])\/api\/media\//g, `${BASE}/api/media/`)
    .replace(/(\s(?:href|src|poster)=")\/(?!\/)(?!vardalis-gaz(?:[/"?#]))/g, `$1${BASE}/`)
}

/** Το αρχείο στο οποίο σώζεται μια σελίδα, π.χ. /ypiresies/aerio. */
function savePage(pagePath, html) {
  if (pagePath === '/') {
    writeFileSync(path.join(OUT, 'index.html'), html)
    return
  }
  const relative = decodeURIComponent(pagePath.slice(1))
  // Δύο αντίγραφα: το GitHub Pages ανοίγει το /ypiresies από το ypiresies.html,
  // ή (αν υπάρχει και φάκελος ypiresies/) από το ypiresies/index.html.
  const file = path.join(OUT, `${relative}.html`)
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, html)
  const index = path.join(OUT, relative, 'index.html')
  mkdirSync(path.dirname(index), { recursive: true })
  writeFileSync(index, html)
}

/** Τα links μιας σελίδας προς άλλες σελίδες του site (χωρίς basePath). */
function pageLinks(html) {
  const links = new Set()
  for (const match of html.matchAll(/\shref="([^"]+)"/g)) {
    let href = match[1].replaceAll('&amp;', '&')
    if (href.startsWith(BASE + '/') || href === BASE) href = href.slice(BASE.length) || '/'
    if (!href.startsWith('/') || href.startsWith('//')) continue
    // Χωρίς #ενότητα και ?παραμέτρους: το στατικό demo έχει μία μορφή ανά σελίδα.
    href = href.split('#')[0].split('?')[0] || '/'
    if (/^\/(admin|api|_next)(\/|$)/.test(href)) continue
    // Αρχεία (π.χ. .png, .xml) δεν είναι σελίδες.
    if (/\.[a-z0-9]{2,5}$/i.test(href)) continue
    links.add(href.length > 1 ? href.replace(/\/$/, '') : href)
  }
  return links
}

/** Τα αρχεία (φωτογραφίες, εικονίδια) που χρειάζεται μια σελίδα. */
function fileLinks(html) {
  const files = new Set()
  for (const match of html.matchAll(/\/vardalis-gaz\/api\/media\/[^"'\s\\)?&<>]+/g)) {
    files.add(match[0])
  }
  for (const match of html.matchAll(
    /\s(?:href|src|content)="(\/vardalis-gaz\/[^"?#]+\.[a-z0-9]{2,12})/gi,
  )) {
    if (!match[1].startsWith(`${BASE}/_next/`)) files.add(match[1])
  }
  return files
}

/** Σώζει ένα αρχείο του server στη θέση του μέσα στο demo-dist. */
async function saveFile(url) {
  const response = await fetch(ORIGIN + url)
  if (!response.ok) {
    console.warn(`  [ΠΡΟΣΟΧΗ] ${response.status} ${url}`)
    return false
  }
  const file = path.join(OUT, decodeURIComponent(url.slice(BASE.length + 1)))
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, Buffer.from(await response.arrayBuffer()))
  return true
}

async function crawl() {
  rmSync(OUT, { recursive: true, force: true })
  mkdirSync(OUT, { recursive: true })
  // Τα αρχεία του public/ (κύμα 9.14): λογότυπα, στατικές εικόνες και HDRI
  // του 3D hero. Το HDRI το ζητά ο κώδικας (όχι το HTML), γι' αυτό αντιγράφονται
  // όλα, όπως είναι.
  if (existsSync('public')) cpSync('public', OUT, { recursive: true })

  // Από την αρχική ακολουθούνται τα links. Οι βασικές σελίδες μπαίνουν και
  // ρητά (αν το μενού δεν τις δείχνει), μαζί με τον οδηγό σχεδίασης και τις
  // 3D ενότητες: εσωτερικές σελίδες που δείχνουν το design system και τη 3D
  // σκηνή σε όποιον δει το demo.
  const queue = [
    '/',
    '/ypiresies',
    '/erga',
    '/exoikonomisi',
    '/ti-xreiazomai',
    '/epikoinonia',
    '/styleguide',
    '/styleguide/3d',
  ]
  const seen = new Set()
  const files = new Set()
  let pages = 0

  while (queue.length > 0 && seen.size < MAX_PAGES) {
    const pagePath = queue.shift()
    if (seen.has(pagePath)) continue
    seen.add(pagePath)

    const response = await fetch(ORIGIN + BASE + (pagePath === '/' ? '' : pagePath), {
      redirect: 'manual',
    })
    const type = response.headers.get('content-type') ?? ''
    if (response.status !== 200 || !type.includes('text/html')) {
      console.log(`  - ${response.status} ${pagePath} (δεν μπαίνει)`)
      continue
    }
    const html = rewrite(await response.text())
    savePage(pagePath, html)
    pages++
    console.log(`  + ${pagePath}`)
    for (const link of pageLinks(html)) if (!seen.has(link)) queue.push(link)
    for (const file of fileLinks(html)) files.add(file)
  }

  // Η σελίδα "δεν βρέθηκε": το GitHub Pages δείχνει το 404.html.
  const missing = await fetch(`${ORIGIN}${BASE}/__demo-not-found__`)
  writeFileSync(path.join(OUT, '404.html'), rewrite(await missing.text()))
  for (const file of fileLinks(readFileSync(path.join(OUT, '404.html'), 'utf8'))) files.add(file)

  // Φωτογραφίες και εικονίδια.
  let saved = 0
  for (const file of files) if (await saveFile(file)) saved++

  // JS, CSS και γραμματοσειρές του Next.js: ΟΛΑ (και όσα φορτώνουν αργότερα,
  // όπως το three.js της 3D σκηνής).
  cpSync(path.join(DIST, 'static'), path.join(OUT, '_next', 'static'), { recursive: true })

  // Χωρίς αυτό, το GitHub Pages (Jekyll) αγνοεί τους φακέλους με "_" (π.χ. _next).
  writeFileSync(path.join(OUT, '.nojekyll'), '')

  console.log(`\nDemo: ${pages} σελίδες, ${saved} αρχεία, στον φάκελο demo-dist/`)
  if (pages === 0) throw new Error('Καμία σελίδα: ελέγξτε τη βάση ανάπτυξης (pnpm db:up).')
}

// -----------------------------------------------------------------------
// 4. Δημοσίευση στο branch gh-pages.
// -----------------------------------------------------------------------
function publish() {
  const remote = gitOutput(['remote', 'get-url', 'origin'])
  const sha = gitOutput(['rev-parse', '--short', 'HEAD'])
  const name = gitOutput(['config', 'user.name'])
  const email = gitOutput(['config', 'user.email'])
  const inOut = { cwd: OUT }
  git(['init', '-q', '-b', 'gh-pages'], inOut)
  git(['add', '-A'], inOut)
  git(
    [
      '-c',
      `user.name=${name}`,
      '-c',
      `user.email=${email}`,
      'commit',
      '-q',
      '-m',
      `Demo of ${sha}`,
    ],
    inOut,
  )
  git(['push', '--force', remote, 'gh-pages'], inOut)
  console.log(`\nΤο demo ανέβηκε στο branch gh-pages (από το commit ${sha}).`)
}

await (async () => {
  try {
    await waitForServer()
    await crawl()
  } finally {
    stopServer()
  }
  if (PUBLISH) publish()
})()
