/**
 * Tests για τη μεταφορά του παλιού site (κύμα 8.1):
 *  - ο χάρτης: κάθε παλιά σελίδα έχει ΕΝΑΝ έγκυρο προορισμό,
 *  - το καθάρισμα του HTML του Avada (WordPress),
 *  - η εισαγωγή στο CMS, με δικό της μικρό "παλιό site" (φάκελος με
 *    pages.json και φωτογραφίες που φτιάχνονται επί τόπου με το sharp).
 */
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { JSDOM } from 'jsdom'
import { getPayload, type Payload } from 'payload'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { SLUG_PATTERN } from '@/fields/slug'
import { cleanLegacyHtml, fullSizeUrl, isLegacySiteUrl, legacyExcerpt } from '@/lib/legacy/clean'
import { LEGACY_CATEGORIES, LEGACY_PAGES, type LegacyPage, legacyRedirects } from '@/lib/legacy/map'
import { normalizeRedirectPath, redirectCandidates } from '@/lib/redirects'
import config from '@/payload.config'

import { importLegacy, supplierName } from '../../scripts/legacy/importer'
import { importLegacyRedirects } from '../../scripts/legacy/redirects'

const parse = (html: string) => new JSDOM(html).window.document
/** Η μεσαία παύλα (&#8211; στο WordPress). */
const DASH = '\u2013'
const UPLOADS = 'https://www.vardalisgaz.gr/wp-content/uploads/2019/09'

describe('Ο χάρτης του παλιού site', () => {
  it('έχει και τις 25 σελίδες του WordPress, η καθεμία μία φορά', () => {
    expect(LEGACY_PAGES).toHaveLength(25)
    expect(new Set(LEGACY_PAGES.map((page) => page.id)).size).toBe(25)
    expect(new Set(LEGACY_PAGES.map((page) => page.slug)).size).toBe(25)
  })

  it('οι υπηρεσίες έχουν έγκυρα, μοναδικά slugs και υπαρκτή κατηγορία', () => {
    const services = LEGACY_PAGES.flatMap((page) =>
      page.target.kind === 'service' ? [page.target] : [],
    )
    expect(services).toHaveLength(16)
    expect(new Set(services.map((service) => service.slug)).size).toBe(16)
    const categories = LEGACY_CATEGORIES.map((category) => category.slug) as string[]
    for (const service of services) {
      expect(service.slug).toMatch(SLUG_PATTERN)
      expect(categories).toContain(service.category)
    }
  })

  it('κάθε παλιό URL (και τα ελληνικά, και τα άρθρα-δείγματα) έχει προορισμό', () => {
    const redirects = legacyRedirects()
    const from = redirects.map((redirect) => redirect.from)
    expect(new Set(from).size).toBe(from.length)
    expect(redirects).toContainEqual({
      from: '/ενδοδαπεδια-θερμανση',
      to: '/ypiresies/endodapedia-thermansi',
      reference: { relationTo: 'services', slug: 'endodapedia-thermansi' },
    })
    expect(redirects).toContainEqual({
      from: '/about',
      to: '/profil',
      reference: { relationTo: 'pages', slug: 'profil' },
    })
    expect(redirects).toContainEqual({ from: '/work', to: '/erga' })
    expect(redirects).toContainEqual({ from: '/get-quote', to: '/epikoinonia' })
    expect(redirects).toContainEqual({ from: '/hello-world', to: '/' })
    // 24 σελίδες (όλες εκτός από την αρχική) και 4 άρθρα-δείγματα.
    expect(redirects).toHaveLength(28)
    // Η αρχική είναι ίδια και στα δύο: καμία ανακατεύθυνση για το "/".
    expect(from).not.toContain('/home')
    for (const redirect of redirects) {
      expect(redirect.to.startsWith('/')).toBe(true)
      // Το "Από" γράφεται όπως το κανονικοποιεί η συλλογή (χωρίς τελική κάθετο).
      expect(normalizeRedirectPath(redirect.from)).toBe(redirect.from)
    }
  })

  it('το ελληνικό παλιό URL βρίσκεται και όταν ο browser το στέλνει κωδικοποιημένο', () => {
    const encoded = encodeURI('/ενδοδαπεδια-θερμανση')
    expect(encoded).toMatch(/^\/%CE%B5/)
    expect(redirectCandidates(encoded)).toContain('/ενδοδαπεδια-θερμανση')
  })
})

describe('Το καθάρισμα του HTML του παλιού site', () => {
  const html = `<p><div class="fusion-fullwidth" style="--awb-padding-top:20px">
    <h2 style="display:none">εγκατασταση φυσικου αεριου</h2>
    <div class="fusion-text"><h1 style="text-align: center;">Γενικά</h1>
    <p>Η εταιρεία μας αναλαμβάνει όλες τις διαδικασίες για τη σύνδεση με το δίκτυο, <span style="color:red">από την αίτηση</span> ως την αεριοδότηση.</p>
    <p>Σύνδεση:<br />
    α. Υπόγειες σωληνώσεις<br />
    β. Υπέργειες&nbsp;&nbsp;&nbsp;σωληνώσεις<br /></p>
    <p><a href="http://vardalisgaz.gr/wp-content/uploads/2019/08/pinakas-2.pdf">(βλέπε Πίνακα 2)</a>
    <a href="http://www.vardalisgaz.gr/details2.php?lang=1">πολυαιθυλενίου</a>
    <a href="https://www.example.com/kanonismos">κανονισμός</a></p>
    <ul><li><i class="fa-check"></i><div class="fusion-li-item-content">Ασφάλεια</div></li><li>&nbsp;</li></ul>
    </div><div class="fusion-separator"><div class="fusion-separator-border"></div></div>
    <div class="fusion-gallery">
      <a href="${UPLOADS}/fvto-077.jpg"><img src="${UPLOADS}/fvto-077-200x150.jpg" title="fvto-077" /></a>
      <a href="${UPLOADS}/fvto-078.jpg"><img src="${UPLOADS}/fvto-078-200x150.jpg" title="fvto-078" /></a>
      <a href="${UPLOADS}/fvto-077.jpg"><img src="${UPLOADS}/fvto-077.jpg" /></a>
    </div>
    <p><img src="http://www.vardalisgaz.gr/images/products/vana.jpg" /></p>
  </div></p>`
  const cleaned = cleanLegacyHtml(html, parse)

  it('κρατά τίτλους, παραγράφους, λίστες και έντονα, χωρίς κλάσεις και styles', () => {
    expect(cleaned.html).toContain('<h2>Γενικά</h2>')
    expect(cleaned.html).toContain('<li>Ασφάλεια</li>')
    expect(cleaned.html).not.toMatch(/class=|style=|<div|<span|<img|<i>/)
    // Κενό στοιχείο λίστας: φεύγει. Οι <br> μέσα στην παράγραφο μένουν, όχι στο τέλος.
    expect(cleaned.html.match(/<li>/g)).toHaveLength(1)
    expect(cleaned.html).toContain('Υπέργειες σωληνώσεις</p>')
    expect(cleaned.html).toContain('Σύνδεση:<br>')
  })

  it('σβήνει τους κρυφούς τίτλους για τη Google', () => {
    expect(cleaned.html).not.toContain('εγκατασταση φυσικου αεριου')
  })

  it('links: μένουν μόνο προς άλλα sites, τα PDF καταγράφονται', () => {
    expect(cleaned.html).toContain('<a href="https://www.example.com/kanonismos">κανονισμός</a>')
    expect(cleaned.html).not.toContain('details2.php')
    expect(cleaned.html).toContain('πολυαιθυλενίου')
    expect(cleaned.pdfs).toEqual([
      'https://www.vardalisgaz.gr/wp-content/uploads/2019/08/pinakas-2.pdf',
    ])
  })

  it('παλιό site είναι μόνο το ίδιο το vardalisgaz.gr, όχι όνομα που απλώς ξεκινά έτσι', () => {
    expect(isLegacySiteUrl('https://www.vardalisgaz.gr/erga')).toBe(true)
    expect(isLegacySiteUrl('http://vardalisgaz.gr/erga')).toBe(true)
    expect(isLegacySiteUrl('/erga')).toBe(true)
    expect(isLegacySiteUrl('https://www.vardalisgaz.gr.example.com/x')).toBe(false)
    expect(isLegacySiteUrl('https://example.com/?r=https://www.vardalisgaz.gr')).toBe(false)
    expect(isLegacySiteUrl('mailto:info@vardalisgaz.gr')).toBe(false)
    expect(isLegacySiteUrl('not a url')).toBe(false)
    const { html } = cleanLegacyHtml(
      '<p><a href="https://www.vardalisgaz.gr.example.com/x">ξένο</a></p>',
      parse,
    )
    expect(html).toContain('href="https://www.vardalisgaz.gr.example.com/x"')
  })

  it('επαναλήψεις του τίτλου και "UNDER CONSTRUCTION": φεύγουν (κύμα 9.11)', () => {
    const { html, firstParagraph } = cleanLegacyHtml(
      `<h1 class="title">Κατασκευή πισίνας</h1>
      <p><strong>ΚΑΤΑΣΚΕΥΗ ΠΙΣΙΝΑΣ.</strong></p>
      <h3>UNDER CONSTRUCTION</h3>
      <p>Under construction!</p>
      <p>Υπό κατασκευή</p>
      <p>Η κατασκευή πισίνας ξεκινά από την αυτοψία και τη μελέτη του χώρου σας.</p>`,
      parse,
      { title: 'Κατασκευή πισίνας' },
    )
    expect(html).toBe(
      '<p>Η κατασκευή πισίνας ξεκινά από την αυτοψία και τη μελέτη του χώρου σας.</p>',
    )
    expect(firstParagraph).toMatch(/^Η κατασκευή πισίνας ξεκινά/)
  })

  it('ο τίτλος μέσα σε πρόταση μένει: φεύγει μόνο όταν είναι όλο το κείμενο', () => {
    const { html } = cleanLegacyHtml(
      '<p>Κατασκευή πισίνας με μελέτη.</p><h2>Under construction και άλλα</h2>',
      parse,
      { title: 'Κατασκευή πισίνας' },
    )
    expect(html).toBe('<p>Κατασκευή πισίνας με μελέτη.</p><h2>Under construction και άλλα</h2>')
  })

  it('οι φωτογραφίες σε πλήρες μέγεθος, χωρίς διπλές και μόνο του WordPress', () => {
    expect(cleaned.images).toEqual([
      { url: `${UPLOADS}/fvto-077.jpg`, title: 'fvto-077' },
      { url: `${UPLOADS}/fvto-078.jpg`, title: 'fvto-078' },
    ])
    expect(fullSizeUrl('http://vardalisgaz.gr/wp-content/uploads/a-600x450.jpg')).toBe(
      'https://www.vardalisgaz.gr/wp-content/uploads/a.jpg',
    )
  })

  it('σύντομη περιγραφή: η πρώτη παράγραφος, έως 200 χαρακτήρες', () => {
    expect(cleaned.firstParagraph).toMatch(/^Η εταιρεία μας αναλαμβάνει/)
    const long = `${'Λέξη '.repeat(60)}τέλος.`
    const excerpt = legacyExcerpt(long)
    expect(excerpt.length).toBeLessThanOrEqual(200)
    expect(excerpt.endsWith('...')).toBe(true)
    expect(legacyExcerpt('Σύντομο κείμενο.')).toBe('Σύντομο κείμενο.')
  })

  it('ονόματα προμηθευτών από τα λογότυπα', () => {
    expect(supplierName({ url: `${UPLOADS}/riello07.jpg`, title: 'riello07' }, 0)).toBe('Riello')
    expect(supplierName({ url: `${UPLOADS}/x.png`, title: 'Partners-image_FAA' }, 0)).toBe('FAA')
    expect(supplierName({ url: `${UPLOADS}/logo_big.gif`, title: 'logo_big' }, 1)).toBe(
      'Προμηθευτής 2',
    )
  })
})

describe('Η εισαγωγή στο CMS', () => {
  let payload: Payload
  let dir: string

  // Ένα μικρό "παλιό site" με δικά του slugs (ποτέ τα αληθινά).
  const CATEGORY = { slug: 'legacy-test-katigoria', title: 'Κατηγορία εισαγωγής' }
  const MAP: LegacyPage[] = [
    {
      id: 9001,
      slug: 'palia-ypiresia',
      title: 'Παλιά υπηρεσία',
      target: { kind: 'service', slug: 'legacy-test-ypiresia', category: CATEGORY.slug as never },
    },
    {
      id: 9002,
      slug: 'palia-erga',
      title: 'Έργα',
      target: { kind: 'gallery', slug: 'legacy-test-erga', title: 'Φωτογραφίες εισαγωγής' },
    },
    {
      id: 9003,
      slug: 'palioi-synergates',
      title: 'Συνεργάτες',
      target: { kind: 'page', slug: 'synergates', title: 'Συνεργάτες και προμηθευτές' },
    },
    {
      id: 9004,
      slug: 'palia-epikoinonia',
      title: 'Επικοινωνία',
      target: { kind: 'redirect', to: '/epikoinonia' },
    },
  ]
  // Ανακατευθύνσεις δοκιμής: μία σε έγγραφο (την υπηρεσία της εισαγωγής),
  // μία σε έγγραφο που δεν υπάρχει και μία σε απλή διεύθυνση.
  const REDIRECTS = [
    {
      from: '/legacy-test-palia',
      to: '/ypiresies/legacy-test-ypiresia',
      reference: { relationTo: 'services' as const, slug: 'legacy-test-ypiresia' },
    },
    {
      from: '/λεγκασι-τεστ-χαμενη',
      to: '/ypiresies/legacy-test-den-yparxei',
      reference: { relationTo: 'services' as const, slug: 'legacy-test-den-yparxei' },
    },
    { from: '/legacy-test-epikoinonia', to: '/epikoinonia' },
  ]
  const image = (name: string, title = name) =>
    `<a href="${UPLOADS}/${name}"><img src="${UPLOADS}/${name}" title="${title}" /></a>`

  beforeAll(async () => {
    payload = await getPayload({ config })
    dir = await mkdtemp(path.join(tmpdir(), 'legacy-'))
    await mkdir(path.join(dir, 'files', '2019', '09'), { recursive: true })
    const photo = (color: number) =>
      sharp({
        create: { width: 64, height: 48, channels: 3, background: { r: color, g: 90, b: 140 } },
      })
    await writeFile(
      path.join(dir, 'files/2019/09/legacy-test-a.jpg'),
      await photo(10).jpeg().toBuffer(),
    )
    await writeFile(
      path.join(dir, 'files/2019/09/legacy-test-b.jpg'),
      await photo(80).jpeg().toBuffer(),
    )
    await writeFile(
      path.join(dir, 'files/2019/09/legacy-test-logo.gif'),
      await photo(200).gif().toBuffer(),
    )
    const pages = [
      {
        id: 9001,
        slug: 'palia-ypiresia',
        title: { rendered: 'Παλιά υπηρεσία &#8211; δοκιμή' },
        content: {
          rendered: `<div class="fusion-text"><h3 style="display:none">λεξεις κλειδια</h3>
            <p>Αναλαμβάνουμε τη μελέτη, την κατασκευή και τη συντήρηση της εγκατάστασης.</p>
            <ul><li>Ασφάλεια</li></ul>
            <p><a href="http://vardalisgaz.gr/wp-content/uploads/2019/08/pinakas.pdf">Πίνακας</a></p></div>
            ${image('legacy-test-a.jpg')}${image('legacy-test-b.jpg')}${image('legacy-test-missing.jpg')}`,
        },
      },
      {
        id: 9002,
        slug: 'palia-erga',
        title: { rendered: 'Έργα' },
        content: { rendered: image('legacy-test-b.jpg') + image('legacy-test-a.jpg') },
      },
      {
        id: 9003,
        slug: 'palioi-synergates',
        title: { rendered: 'Συνεργάτες' },
        content: { rendered: image('legacy-test-logo.gif', 'legacy_test_logo') },
      },
    ]
    await writeFile(path.join(dir, 'pages.json'), JSON.stringify(pages))
  })

  afterAll(async () => {
    const remove = async (
      collection: Parameters<Payload['delete']>[0]['collection'],
      where: object,
    ) =>
      payload.delete({ collection, where, overrideAccess: true } as Parameters<
        Payload['delete']
      >[0])
    await remove('redirects', { from: { in: REDIRECTS.map((redirect) => redirect.from) } })
    await remove('projects', { slug: { like: 'legacy-test' } })
    await remove('services', { slug: { equals: 'legacy-test-ypiresia' } })
    await remove('pages', { slug: { equals: 'synergates' } })
    await remove('suppliers', { name: { equals: 'Legacy Test Logo' } })
    await remove('service-categories', { slug: { equals: CATEGORY.slug } })
    await remove('media', { filename: { like: 'legacy-test-' } })
    await rm(dir, { recursive: true, force: true })
  })

  it('φτιάχνει υπηρεσία, έργα, σελίδα και κρυφό προμηθευτή, όλα πρόχειρα', async () => {
    const report = await importLegacy({ payload, dir, pages: MAP, categories: [CATEGORY] })
    expect(report.created).toEqual([
      'Κατηγορία: Κατηγορία εισαγωγής',
      `Υπηρεσία: Παλιά υπηρεσία ${DASH} δοκιμή`,
      `Έργο (2 φωτογραφίες): Φωτογραφίες: Παλιά υπηρεσία ${DASH} δοκιμή`,
      'Έργο (2 φωτογραφίες): Φωτογραφίες εισαγωγής',
      'Προμηθευτής (κρυφός): Legacy Test Logo',
      'Σελίδα: Συνεργάτες και προμηθευτές',
    ])
    // 2 φωτογραφίες + 1 λογότυπο. Η ίδια φωτογραφία σε δύο σελίδες ανεβαίνει μία φορά.
    expect(report.media).toEqual({ created: 3, reused: 0 })
    expect(report.notes.some((note) => note.includes('legacy-test-missing.jpg'))).toBe(true)
    expect(report.notes.some((note) => note.includes('pinakas.pdf'))).toBe(true)

    const service = (
      await payload.find({
        collection: 'services',
        where: { slug: { equals: 'legacy-test-ypiresia' } },
        draft: true,
        overrideAccess: true,
      })
    ).docs[0]!
    expect(service._status).toBe('draft')
    expect(service.excerpt).toBe(
      'Αναλαμβάνουμε τη μελέτη, την κατασκευή και τη συντήρηση της εγκατάστασης.',
    )
    expect(service.image).toBeTruthy()
    const text = JSON.stringify(service.content)
    expect(text).toContain('"type":"list"')
    expect(text).not.toContain('λεξεις κλειδια')

    const supplier = (
      await payload.find({
        collection: 'suppliers',
        where: { name: { equals: 'Legacy Test Logo' } },
        depth: 1,
        overrideAccess: true,
      })
    ).docs[0]!
    expect(supplier.visible).toBe(false)
    // Τα GIF δεν τα δέχονται τα Πολυμέσα: γίνονται PNG.
    expect((supplier.logo as { filename: string }).filename).toBe('legacy-test-logo.png')

    const page = (
      await payload.find({
        collection: 'pages',
        where: { slug: { equals: 'synergates' } },
        draft: true,
        overrideAccess: true,
      })
    ).docs[0]!
    expect(page._status).toBe('draft')
    expect(page.layout.map((block) => block.blockType)).toEqual(['suppliers'])
  })

  it('ξανατρέχει χωρίς να φτιάξει τίποτα διπλό', async () => {
    const report = await importLegacy({ payload, dir, pages: MAP, categories: [CATEGORY] })
    expect(report.created).toEqual([])
    expect(report.media.created).toBe(0)
    expect(report.existing).toEqual([
      `Υπηρεσία: Παλιά υπηρεσία ${DASH} δοκιμή`,
      'Έργο: Φωτογραφίες εισαγωγής',
      'Σελίδα: Συνεργάτες και προμηθευτές',
    ])
  })

  it('ανακατευθύνσεις: 301 στο έγγραφο (και ως πρόχειρο), αλλιώς στη διεύθυνση', async () => {
    const report = await importLegacyRedirects({ payload, redirects: REDIRECTS })
    expect(report.created).toHaveLength(3)
    expect(report.notes).toEqual([
      '/λεγκασι-τεστ-χαμενη: δεν βρέθηκε το έγγραφο, μπήκε η διεύθυνση /ypiresies/legacy-test-den-yparxei',
    ])
    const docs = await payload.find({
      collection: 'redirects',
      where: { from: { in: REDIRECTS.map((redirect) => redirect.from) } },
      sort: 'from',
      depth: 0,
      overrideAccess: true,
    })
    const byFrom = Object.fromEntries(docs.docs.map((doc) => [doc.from, doc]))
    const service = byFrom['/legacy-test-palia']!
    expect(service.type).toBe('301')
    expect(service.to?.type).toBe('reference')
    expect(service.to?.reference?.relationTo).toBe('services')
    expect(byFrom['/λεγκασι-τεστ-χαμενη']!.to).toMatchObject({
      type: 'custom',
      url: '/ypiresies/legacy-test-den-yparxei',
    })
    expect(byFrom['/legacy-test-epikoinonia']!.to).toMatchObject({
      type: 'custom',
      url: '/epikoinonia',
    })

    // Ξανά: τίποτα διπλό, τίποτα δεν αλλάζει.
    const again = await importLegacyRedirects({ payload, redirects: REDIRECTS })
    expect(again.created).toEqual([])
    expect(again.existing).toHaveLength(3)
  })
})
