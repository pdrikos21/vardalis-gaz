/**
 * Εισαγωγή του παλιού site στο CMS (κύμα 8.1). Η λογική είναι εδώ, ώστε να
 * τη δοκιμάζουν και τα tests. Η εντολή είναι το "pnpm legacy:import"
 * (scripts/legacy/import.ts).
 *
 * Διαβάζει ό,τι κατέβασε το "pnpm legacy:fetch" (legacy-import/) και, με
 * βάση τον χάρτη (src/lib/legacy/map.ts), φτιάχνει:
 *  - τις κατηγορίες υπηρεσιών (αν λείπουν),
 *  - μία υπηρεσία για κάθε σελίδα υπηρεσίας, με το κείμενο και την πρώτη
 *    φωτογραφία της,
 *  - ένα έργο "Φωτογραφίες: ..." για κάθε σελίδα με 2 ή περισσότερες φωτογραφίες,
 *  - τις σελίδες "Προφίλ" και "Συνεργάτες και προμηθευτές",
 *  - τους προμηθευτές με τα λογότυπά τους, ΚΡΥΦΟΥΣ: εμφανίζονται μόνο αφού
 *    επιβεβαιωθεί ότι έχουμε άδεια να δείξουμε το λογότυπο.
 *
 * ΟΛΑ μπαίνουν ως ΠΡΟΧΕΙΡΑ: τίποτα δεν φαίνεται στο site πριν το ελέγξει
 * άνθρωπος και πατήσει "Publish". Ό,τι υπάρχει ήδη (ίδιο slug, ίδιο όνομα
 * αρχείου) ΔΕΝ ξαναφτιάχνεται ούτε αλλάζει: η εισαγωγή ξανατρέχει με ασφάλεια.
 */
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { convertHTMLToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import { JSDOM } from 'jsdom'
import type { Payload } from 'payload'
import sharp from 'sharp'

import { cleanLegacyHtml, legacyExcerpt, type LegacyImage } from '../../src/lib/legacy/clean'
import { LEGACY_CATEGORIES, LEGACY_PAGES, type LegacyPage } from '../../src/lib/legacy/map'

import { legacyFilePath } from './files'

/** Μια σελίδα όπως την έγραψε το "legacy:fetch" (pages.json). */
interface WpPage {
  id: number
  slug: string
  title: { rendered: string }
  content: { rendered: string }
}

export interface ImportOptions {
  payload: Payload
  /** Ο φάκελος του "legacy:fetch" (με pages.json και files/). */
  dir: string
  /** Ο χάρτης των σελίδων (τα tests δίνουν δικό τους). */
  pages?: readonly LegacyPage[]
  /** Οι κατηγορίες υπηρεσιών (τα tests δίνουν δικές τους). */
  categories?: readonly { slug: string; title: string }[]
  /** Πού γράφεται η πρόοδος (π.χ. console.log). */
  log?: (line: string) => void
}

export interface ImportReport {
  /** Τι φτιάχτηκε (ένα ανά γραμμή, π.χ. "Υπηρεσία: Καμινάδα"). */
  created: string[]
  /** Τι υπήρχε ήδη και δεν άλλαξε. */
  existing: string[]
  /** Τι χρειάζεται προσοχή (π.χ. φωτογραφία που λείπει, PDF που δεν μεταφέρθηκε). */
  notes: string[]
  media: { created: number; reused: number }
}

/** Οι τύποι αρχείων που δέχονται τα Πολυμέσα. Ό,τι άλλο (π.χ. GIF) γίνεται PNG. */
const ACCEPTED = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
}

/** Ο τίτλος του WordPress χωρίς HTML entities (π.χ. "&#8211;"). */
function decodeTitle(title: string): string {
  return new JSDOM(`<p>${title}</p>`).window.document.body.textContent?.trim() ?? title
}

/** Όνομα προμηθευτή από το "title" του λογότυπου (π.χ. "riello07" -> "Riello"). */
export function supplierName(image: LegacyImage, index: number): string {
  const base = (image.title || path.basename(image.url).replace(/\.[a-z]+$/i, ''))
    .replace(/^partners?-image[_-]?/i, '')
    .replace(/[-_]?\d+$/, '')
    .replace(/[-_]+/g, ' ')
    .trim()
  if (!base || /^logo( big)?$/i.test(base)) return `Προμηθευτής ${index + 1}`
  return base
    .split(' ')
    .map((word) =>
      word.length <= 3 ? word.toUpperCase() : word[0]!.toUpperCase() + word.slice(1).toLowerCase(),
    )
    .join(' ')
}

export async function importLegacy({
  payload,
  dir,
  pages = LEGACY_PAGES,
  categories = LEGACY_CATEGORIES,
  log = () => {},
}: ImportOptions): Promise<ImportReport> {
  const report: ImportReport = {
    created: [],
    existing: [],
    notes: [],
    media: { created: 0, reused: 0 },
  }
  const created = (line: string) => {
    report.created.push(line)
    log(`[ΝΕΟ] ${line}`)
  }
  const existing = (line: string) => {
    report.existing.push(line)
    log(`[ΥΠΑΡΧΕΙ] ${line}`)
  }

  const wpPages = JSON.parse(await readFile(path.join(dir, 'pages.json'), 'utf8')) as WpPage[]
  const byId = new Map(wpPages.map((page) => [page.id, page]))
  const parse = (html: string) => new JSDOM(html).window.document
  const editorConfig = await editorConfigFactory.default({ config: payload.config })
  const toRichText = (html: string) => convertHTMLToLexical({ editorConfig, html, JSDOM })

  // ---- Κατηγορίες ----
  const categoryIds = new Map<string, number>()
  for (const category of categories) {
    const found = await payload.find({
      collection: 'service-categories',
      where: { slug: { equals: category.slug } },
      limit: 1,
      overrideAccess: true,
    })
    if (found.docs[0]) {
      categoryIds.set(category.slug, found.docs[0].id)
      continue
    }
    const doc = await payload.create({
      collection: 'service-categories',
      data: { title: category.title, slug: category.slug },
      overrideAccess: true,
    })
    categoryIds.set(category.slug, doc.id)
    created(`Κατηγορία: ${category.title}`)
  }

  // ---- Φωτογραφίες: ανεβαίνουν μία φορά (ίδιο όνομα αρχείου = ίδια φωτογραφία) ----
  const mediaIds = new Map<string, number | null>()
  async function media(image: LegacyImage, alt: string): Promise<number | null> {
    if (mediaIds.has(image.url)) return mediaIds.get(image.url) ?? null
    const file = legacyFilePath(dir, image.url)
    if (!existsSync(file)) {
      report.notes.push(`Λείπει η φωτογραφία ${image.url} (δεν κατέβηκε)`)
      mediaIds.set(image.url, null)
      return null
    }
    const extension = path.extname(file).toLowerCase() as keyof typeof ACCEPTED
    let data = await readFile(file)
    let name = path.basename(file)
    let mimetype: string = ACCEPTED[extension]
    if (!mimetype) {
      data = await sharp(data).png().toBuffer()
      name = name.replace(/\.[a-z]+$/i, '.png')
      mimetype = 'image/png'
    }
    const found = await payload.find({
      collection: 'media',
      where: { filename: { equals: name } },
      limit: 1,
      overrideAccess: true,
    })
    let id = found.docs[0]?.id
    if (id) report.media.reused += 1
    else {
      const doc = await payload.create({
        collection: 'media',
        data: { alt },
        file: { data, mimetype, name, size: data.length },
        overrideAccess: true,
      })
      id = doc.id
      report.media.created += 1
    }
    mediaIds.set(image.url, id)
    return id
  }

  /** Όλες οι φωτογραφίες μιας σελίδας στα Πολυμέσα (όσες βρέθηκαν). */
  async function allMedia(images: LegacyImage[], title: string) {
    const ids: number[] = []
    for (const [index, image] of images.entries()) {
      const id = await media(image, `${title}: φωτογραφία ${index + 1}`)
      if (id !== null) ids.push(id)
    }
    return ids
  }

  /** Υπάρχει ήδη έγγραφο με αυτό το slug (και ως πρόχειρο); */
  async function exists(collection: 'services' | 'projects' | 'pages', slug: string) {
    const found = await payload.find({
      collection,
      where: { slug: { equals: slug } },
      limit: 1,
      draft: true,
      overrideAccess: true,
    })
    return found.docs[0]?.id
  }

  /** Ένα έργο-gallery με τις φωτογραφίες μιας σελίδας. */
  async function gallery(slug: string, title: string, ids: number[], serviceId?: number) {
    if (ids.length === 0) return
    if (await exists('projects', slug)) return existing(`Έργο: ${title}`)
    await payload.create({
      collection: 'projects',
      data: {
        title,
        slug,
        coverImage: ids[0]!,
        gallery: ids.map((image) => ({ image })),
        ...(serviceId ? { services: [serviceId] } : {}),
        _status: 'draft',
      },
      draft: true,
      overrideAccess: true,
    })
    created(`Έργο (${ids.length} φωτογραφίες): ${title}`)
  }

  // ---- Οι σελίδες του παλιού site, μία-μία ----
  for (const legacy of pages) {
    const { target } = legacy
    if (target.kind === 'redirect') continue
    const wp = byId.get(legacy.id)
    if (!wp) {
      report.notes.push(`Δεν βρέθηκε στο παλιό site η σελίδα "${legacy.title}" (id ${legacy.id})`)
      continue
    }
    const title = target.kind === 'service' ? decodeTitle(wp.title.rendered) : target.title
    const cleaned = cleanLegacyHtml(wp.content.rendered, parse, { title })
    for (const pdf of cleaned.pdfs) {
      report.notes.push(
        `"${title}": το PDF ${pdf} δεν μεταφέρθηκε (έμεινε μόνο το κείμενο του link)`,
      )
    }
    // Το λογότυπο της εταιρείας (στο Προφίλ) δεν είναι φωτογραφία έργου.
    const photos = cleaned.images.filter((image) => !/logo/i.test(image.url))

    if (target.kind === 'service') {
      if (await exists('services', target.slug)) {
        existing(`Υπηρεσία: ${title}`)
        continue
      }
      const ids = await allMedia(photos, title)
      const service = await payload.create({
        collection: 'services',
        data: {
          title,
          slug: target.slug,
          category: categoryIds.get(target.category)!,
          excerpt: legacyExcerpt(cleaned.firstParagraph || title),
          ...(ids[0] ? { image: ids[0] } : {}),
          ...(cleaned.html ? { content: toRichText(cleaned.html) } : {}),
          _status: 'draft',
        },
        draft: true,
        overrideAccess: true,
      })
      created(`Υπηρεσία: ${title}`)
      if (ids.length >= 2)
        await gallery(`fotografies-${target.slug}`, `Φωτογραφίες: ${title}`, ids, service.id)
      continue
    }

    if (target.kind === 'gallery') {
      await gallery(target.slug, target.title, await allMedia(photos, target.title))
      continue
    }

    // ---- Σελίδες του Page Builder ----
    if (await exists('pages', target.slug)) {
      existing(`Σελίδα: ${target.title}`)
      continue
    }
    const layout: Record<string, unknown>[] = []
    if (cleaned.html)
      layout.push({ blockType: 'content', content: toRichText(cleaned.html), tone: 'paper' })
    if (target.slug === 'synergates') {
      // Τα λογότυπα γίνονται προμηθευτές, ΚΡΥΦΟΙ μέχρι να επιβεβαιωθεί η άδεια.
      for (const [index, image] of cleaned.images.entries()) {
        const name = supplierName(image, index)
        const found = await payload.find({
          collection: 'suppliers',
          where: { name: { equals: name } },
          limit: 1,
          overrideAccess: true,
        })
        if (found.docs[0]) {
          existing(`Προμηθευτής: ${name}`)
          continue
        }
        const logo = await media(image, `Λογότυπο ${name}`)
        if (logo === null) continue
        await payload.create({
          collection: 'suppliers',
          data: { name, visible: false, logo },
          overrideAccess: true,
        })
        created(`Προμηθευτής (κρυφός): ${name}`)
      }
      layout.push({ blockType: 'suppliers', title: 'Οι συνεργάτες μας', tone: 'white' })
    } else if (photos.length > 0) {
      report.notes.push(
        `"${target.title}": δεν μπήκαν στη σελίδα οι φωτογραφίες της (${photos.length}). Προσθέστε τις αν χρειάζονται.`,
      )
    }
    await payload.create({
      collection: 'pages',
      data: { title: target.title, slug: target.slug, layout, _status: 'draft' },
      draft: true,
      overrideAccess: true,
    } as Parameters<Payload['create']>[0])
    created(`Σελίδα: ${target.title}`)
  }

  return report
}
