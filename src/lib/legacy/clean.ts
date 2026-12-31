/**
 * Καθάρισμα του HTML του παλιού site (κύμα 8.1).
 *
 * Το παλιό site είναι WordPress με τον page builder "Avada" (Fusion
 * Builder): κάθε κείμενο είναι τυλιγμένο σε πολλά div με κλάσεις και
 * inline styles, έχει διαχωριστικά, κρυφούς τίτλους για τη Google
 * (display:none, "keyword stuffing") και galleries με lightbox.
 *
 * Εδώ κρατάμε ΜΟΝΟ το καθαρό περιεχόμενο: τίτλους, παραγράφους, λίστες,
 * έντονα και links προς άλλα sites. Οι φωτογραφίες βγαίνουν από το κείμενο
 * και επιστρέφονται χωριστά (γίνονται εικόνα της υπηρεσίας και gallery).
 *
 * Καθαρή συνάρτηση: δεν κατεβάζει, δεν γράφει τίποτα. Το DOM το δίνει όποιος
 * την καλεί (π.χ. jsdom), ώστε ο κώδικας του site να μη χρειάζεται jsdom.
 */

/** Μια φωτογραφία του παλιού site. */
export interface LegacyImage {
  /** Η διεύθυνση του ΠΛΗΡΟΥΣ μεγέθους (όχι μικρογραφίας), πάντα https://www. */
  url: string
  /** Το "title" της εικόνας στο WordPress (π.χ. το όνομα της μάρκας ενός λογότυπου). */
  title: string
}

export interface CleanedLegacyHtml {
  /** Καθαρό HTML, έτοιμο για μετατροπή σε κείμενο του editor (Lexical). */
  html: string
  /** Οι φωτογραφίες της σελίδας, με τη σειρά τους, χωρίς διπλές. */
  images: LegacyImage[]
  /** Τα PDF που είχε η σελίδα ως links (για την αναφορά: δεν μεταφέρονται). */
  pdfs: string[]
  /** Το καθαρό κείμενο της πρώτης ουσιαστικής παραγράφου (για τη σύντομη περιγραφή). */
  firstParagraph: string
}

/**
 * Κείμενα "κράτησης θέσης" του παλιού site, που δεν είναι περιεχόμενο (κύμα
 * 9.11): π.χ. το "UNDER CONSTRUCTION" που είχαν σελίδες χωρίς κείμενο.
 */
const PLACEHOLDERS = new Set(['under construction', 'υπο κατασκευη'])

/** Κείμενο για σύγκριση: μικρά, χωρίς τόνους, κενά και τελική στίξη. */
function comparable(text: string): string {
  return squash(text)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[\s.!:;,\-]+$/u, '')
}

/** Τα tags που κρατάμε. Όλα τα άλλα "ξετυλίγονται" (μένει το περιεχόμενό τους). */
const KEEP = new Set(['P', 'H2', 'H3', 'H4', 'UL', 'OL', 'LI', 'STRONG', 'EM', 'BR', 'A'])
/** Tags που γίνονται άλλα: π.χ. το h1 (ένα ανά σελίδα, το βάζει το site) γίνεται h2. */
const RENAME: Record<string, string> = { H1: 'h2', H5: 'h4', H6: 'h4', B: 'strong', I: 'em' }
/** Ό,τι σβήνεται ΜΑΖΙ με το περιεχόμενό του. */
const DROP_SELECTOR = [
  'script',
  'style',
  'noscript',
  'iframe',
  'form',
  '[style*="display:none"]',
  '[style*="display: none"]',
  '.fusion-separator',
  '.fusion-sep-clear',
  '.fusion-clearfix',
  '.clearfix',
].join(',')

const SITE_HOST = /^(?:https?:)?\/\/(?:www\.)?vardalisgaz\.gr/i
const IMAGE_FILE = /\.(?:jpe?g|png|gif|webp|avif)$/i
/** Το "-200x150" πριν από την κατάληξη: μικρογραφία του WordPress. */
const THUMBNAIL_SUFFIX = /-\d+x\d+(?=\.[a-z]+$)/i

/** Κάθε διεύθυνση του παλιού site στην ίδια μορφή: https://www.vardalisgaz.gr/... */
export function normalizeLegacyUrl(url: string): string {
  const trimmed = url.trim()
  if (SITE_HOST.test(trimmed)) return trimmed.replace(SITE_HOST, 'https://www.vardalisgaz.gr')
  if (trimmed.startsWith('/')) return `https://www.vardalisgaz.gr${trimmed}`
  return trimmed
}

/**
 * Είναι διεύθυνση του παλιού site; Ελέγχεται το ΟΝΟΜΑ του host και όχι η αρχή
 * του κειμένου: το "https://www.vardalisgaz.gr.example.com" είναι άλλο site
 * (εύρημα του CodeQL: js/incomplete-url-substring-sanitization).
 */
export function isLegacySiteUrl(url: string): boolean {
  try {
    return new URL(normalizeLegacyUrl(url)).hostname === 'www.vardalisgaz.gr'
  } catch {
    return false
  }
}

/** Η φωτογραφία σε πλήρες μέγεθος (χωρίς το "-200x150" της μικρογραφίας). */
export function fullSizeUrl(url: string): string {
  return normalizeLegacyUrl(url).replace(THUMBNAIL_SUFFIX, '')
}

/** Είναι φωτογραφία ανεβασμένη στο WordPress (wp-content/uploads); */
export function isUploadedImage(url: string): boolean {
  const normalized = normalizeLegacyUrl(url)
  return normalized.includes('/wp-content/uploads/') && IMAGE_FILE.test(normalized)
}

/** Κενά, &nbsp; και αλλαγές γραμμής σε ένα απλό κενό. */
function squash(text: string): string {
  return text.replace(/[\s\u00a0]+/g, ' ').trim()
}

/** Αντικαθιστά ένα στοιχείο με τα παιδιά του ("ξετύλιγμα"). */
function unwrap(element: Element) {
  const parent = element.parentNode
  if (!parent) return
  while (element.firstChild) parent.insertBefore(element.firstChild, element)
  parent.removeChild(element)
}

/** Τα <br> στην αρχή και στο τέλος ενός στοιχείου (πριν ή μετά από κάθε κείμενο) φεύγουν. */
function trimBreaks(element: Element) {
  for (const fromStart of [true, false]) {
    for (;;) {
      const nodes = Array.from(element.childNodes)
      const edge = (fromStart ? nodes : nodes.reverse()).find(
        (node) => !(node.nodeType === 3 && !squash(node.textContent ?? '')),
      )
      if (!edge || edge.nodeName !== 'BR') break
      edge.parentNode?.removeChild(edge)
    }
  }
}

/** Αλλάζει το tag ενός στοιχείου, κρατώντας το περιεχόμενό του. */
function rename(document: Document, element: Element, tag: string): Element {
  const replacement = document.createElement(tag)
  while (element.firstChild) replacement.appendChild(element.firstChild)
  element.parentNode?.replaceChild(replacement, element)
  return replacement
}

/**
 * Καθαρίζει το HTML μιας σελίδας του παλιού site.
 * parse: φτιάχνει DOM από HTML (π.χ. `(html) => new JSDOM(html).window.document`).
 * title: ο τίτλος της σελίδας. Παράγραφος ή τίτλος με ΜΟΝΟ αυτό το κείμενο
 *   φεύγει, γιατί το site τον δείχνει ήδη ως κύριο τίτλο (h1).
 */
export function cleanLegacyHtml(
  html: string,
  parse: (html: string) => Document,
  { title }: { title?: string } = {},
): CleanedLegacyHtml {
  const document = parse(`<!DOCTYPE html><html><body>${html}</body></html>`)
  const body = document.body
  const images: LegacyImage[] = []
  const seen = new Set<string>()
  const pdfs: string[] = []

  // 1. Ό,τι δεν είναι περιεχόμενο: κρυφοί τίτλοι, διαχωριστικά, scripts.
  body.querySelectorAll(DROP_SELECTOR).forEach((element) => element.remove())

  // 2. Οι φωτογραφίες: η διεύθυνση του πλήρους μεγέθους (από το link του
  //    lightbox, αν υπάρχει) και μετά βγαίνουν από το κείμενο.
  body.querySelectorAll('img').forEach((img) => {
    const link = img.closest('a')
    const href = link?.getAttribute('href') ?? ''
    const source = isUploadedImage(href) ? href : (img.getAttribute('src') ?? '')
    if (isUploadedImage(source)) {
      const url = fullSizeUrl(source)
      if (!seen.has(url)) {
        seen.add(url)
        images.push({ url, title: squash(img.getAttribute('title') ?? '') })
      }
    }
    // Το link του lightbox φεύγει μαζί με την εικόνα (δεν έχει κείμενο).
    if (link && !squash(link.textContent ?? '')) link.remove()
    else img.remove()
  })

  // 3. Links: μένουν μόνο όσα πάνε σε ΑΛΛΑ sites. Τα εσωτερικά του παλιού
  //    site (θα πάψει να υπάρχει) και τα PDF γίνονται απλό κείμενο.
  body.querySelectorAll('a').forEach((link) => {
    const href = normalizeLegacyUrl(link.getAttribute('href') ?? '')
    if (/\.pdf$/i.test(href)) pdfs.push(href)
    const external = /^https?:\/\//i.test(href) && !isLegacySiteUrl(href)
    if (!external) unwrap(link)
  })

  // 4. Tags: μένουν μόνο τα απλά, χωρίς κλάσεις και styles.
  const all = Array.from(body.querySelectorAll('*')).reverse()
  for (const element of all) {
    const target = RENAME[element.tagName]
    const current = target ? rename(document, element, target) : element
    if (!KEEP.has(current.tagName)) {
      unwrap(current)
      continue
    }
    for (const attribute of Array.from(current.attributes)) {
      if (!(current.tagName === 'A' && attribute.name === 'href')) {
        current.removeAttribute(attribute.name)
      }
    }
    if (current.tagName === 'A') {
      current.setAttribute('href', normalizeLegacyUrl(current.getAttribute('href') ?? ''))
    }
  }

  // 5. Κείμενο που έμεινε "χύμα" (έξω από παράγραφο, π.χ. μέσα σε div που
  //    ξετυλίχτηκε) μπαίνει σε δική του παράγραφο.
  const blocks = new Set(['P', 'H2', 'H3', 'H4', 'UL', 'OL'])
  let loose: Element | null = null
  for (const node of Array.from(body.childNodes)) {
    const isBlock = node.nodeType === 1 && blocks.has((node as Element).tagName)
    if (isBlock) {
      loose = null
      continue
    }
    if (node.nodeType === 3 && !squash(node.textContent ?? '')) {
      node.parentNode?.removeChild(node)
      continue
    }
    if (!loose) {
      loose = document.createElement('p')
      body.insertBefore(loose, node)
    }
    loose.appendChild(node)
  }

  // 6. Άδειες παράγραφοι, τίτλοι, λίστες και έντονα (π.χ. όσα είχαν μόνο εικόνα ή εικονίδιο).
  //    Και οι <br> στην αρχή ή στο τέλος μιας παραγράφου.
  for (const element of Array.from(
    body.querySelectorAll('p, h2, h3, h4, li, ul, ol, strong, em, a'),
  ).reverse()) {
    trimBreaks(element)
    if (!squash(element.textContent ?? '')) element.remove()
  }

  // 6β. Επαναλήψεις και "κρατήσεις θέσης" (κύμα 9.11): ο τίτλος της σελίδας
  //     ξανά μέσα στο κείμενο (το site τον δείχνει ήδη ως h1) και κείμενα
  //     όπως "UNDER CONSTRUCTION". Φεύγουν μόνο όταν είναι ΟΛΟ το κείμενο
  //     της παραγράφου ή του τίτλου, ποτέ από τη μέση μιας πρότασης.
  const repeatedTitle = title ? comparable(title) : ''
  for (const element of Array.from(body.querySelectorAll('p, h2, h3, h4'))) {
    const text = comparable(element.textContent ?? '')
    if (PLACEHOLDERS.has(text) || (repeatedTitle && text === repeatedTitle)) element.remove()
  }

  // 7. Πολλά κενά στη σειρά (και &nbsp;) σε ένα απλό κενό.
  const walker = document.createTreeWalker(body, 4 /* NodeFilter.SHOW_TEXT */)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    node.textContent = (node.textContent ?? '')
      .replace(/[ \u00a0]{2,}/g, ' ')
      .replace(/\u00a0/g, ' ')
  }

  const firstParagraph =
    Array.from(body.querySelectorAll('p'))
      .map((paragraph) => squash(paragraph.textContent ?? ''))
      .find((text) => text.length >= 40) ?? ''

  return { html: body.innerHTML.trim(), images, pdfs: [...new Set(pdfs)], firstParagraph }
}

/**
 * Σύντομη περιγραφή (έως `max` χαρακτήρες): η πρώτη πρόταση αν χωρά,
 * αλλιώς κομμένη σε λέξη με "...".
 */
export function legacyExcerpt(text: string, max = 200): string {
  const clean = squash(text)
  if (clean.length <= max) return clean
  const sentence = clean.slice(0, max).match(/^.*[.;!](?=\s)/)?.[0]
  if (sentence && sentence.length >= 60) return sentence
  const cut = clean.slice(0, max - 3)
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,\s]+$/, '')}...`
}
