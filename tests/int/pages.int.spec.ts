/**
 * Tests για τις σελίδες του site (καθαρές συναρτήσεις, χωρίς βάση):
 * κατάλογος κατηγοριών/υπηρεσιών, εικόνες, metadata (SEO), δομημένα
 * δεδομένα, sitemap, robots και ανακατευθύνσεις.
 */
import { describe, expect, it } from 'vitest'

import {
  categoryAncestors,
  categoryCrumbs,
  categoryWithDescendants,
  formatMonthYear,
  groupServicesByCategory,
  plural,
  relationId,
  type CategoryItem,
  type ServiceItem,
} from '@/lib/catalog'
import { toImage } from '@/lib/media'
import { pageMetadata } from '@/lib/metadata'
import { redirectCandidates, redirectTarget } from '@/lib/redirects'
import { DEFAULT_CHROME, toSiteChrome } from '@/lib/site-chrome'
import { buildRobots, buildSitemap } from '@/lib/sitemap'
import { breadcrumbJsonLd, serviceJsonLd } from '@/lib/structured-data'

const SITE = 'https://www.vardalisgaz.gr'

const category = (id: number, title: string, parent: number | null = null): CategoryItem => ({
  id,
  title,
  slug: `cat-${id}`,
  parent,
  description: null,
})
const service = (id: number, categoryId: number | null): ServiceItem => ({
  id,
  title: `Υπηρεσία ${id}`,
  slug: `service-${id}`,
  excerpt: null,
  category: categoryId,
})

// Θέρμανση (1) -> Λέβητες (2) -> Συμπύκνωσης (3), και Υδραυλικά (4).
const categories = [
  category(1, 'Θέρμανση'),
  category(2, 'Λέβητες', 1),
  category(3, 'Συμπύκνωσης', 2),
  category(4, 'Υδραυλικά'),
  category(5, 'Χωρίς υπηρεσίες'),
]
const byId = new Map(categories.map((item) => [item.id, item]))

/** Ένα έγγραφο Media όπως το δίνει το CMS με depth 1. */
const media = {
  id: 7,
  alt: 'Λέβητας',
  url: '/api/media/file/lebitas.jpg',
  width: 2000,
  height: 1500,
  sizes: {
    card: { url: '/api/media/file/lebitas-800x600.webp', width: 800, height: 600 },
    og: { url: '/api/media/file/lebitas-1200x630.jpg', width: 1200, height: 630 },
  },
  updatedAt: '',
  createdAt: '',
}

describe('Κατάλογος υπηρεσιών', () => {
  it('ομαδοποιεί ανά κύρια κατηγορία, με την υποκατηγορία ως πληροφορία', () => {
    const groups = groupServicesByCategory(categories, [
      service(10, 1),
      service(11, 3),
      service(12, 4),
    ])
    expect(groups.map((group) => group.category.title)).toEqual(['Θέρμανση', 'Υδραυλικά'])
    expect(groups[0].services.map((item) => item.subcategory?.title ?? null)).toEqual([
      null,
      'Συμπύκνωσης',
    ])
  })

  it('κατηγορίες χωρίς υπηρεσίες και υπηρεσίες χωρίς κατηγορία δεν εμφανίζονται', () => {
    const groups = groupServicesByCategory(categories, [service(10, null), service(11, 99)])
    expect(groups).toEqual([])
  })

  it('γονείς κατηγορίας, από την κύρια προς την πιο κοντινή', () => {
    expect(categoryAncestors(byId.get(3)!, byId).map((item) => item.title)).toEqual([
      'Θέρμανση',
      'Λέβητες',
    ])
    expect(categoryAncestors(byId.get(1)!, byId)).toEqual([])
  })

  it('κατηγορία με όλες τις υποκατηγορίες της (σε κάθε βάθος)', () => {
    expect(categoryWithDescendants(1, categories).sort()).toEqual([1, 2, 3])
    expect(categoryWithDescendants(4, categories)).toEqual([4])
  })

  it('breadcrumbs: Αρχική / Υπηρεσίες / κατηγορίες', () => {
    expect(categoryCrumbs([byId.get(1)!, byId.get(2)!])).toEqual([
      { label: 'Αρχική', href: '/' },
      { label: 'Υπηρεσίες', href: '/ypiresies' },
      { label: 'Θέρμανση', href: '/katigories/cat-1' },
      { label: 'Λέβητες', href: '/katigories/cat-2' },
    ])
  })

  it('id σχέσης από αριθμό ή από έγγραφο', () => {
    expect(relationId(5)).toBe(5)
    expect(relationId({ id: 6, title: 'x' })).toBe(6)
    expect(relationId(null)).toBeNull()
  })

  it('ημερομηνία στα ελληνικά και πληθυντικός', () => {
    expect(formatMonthYear('2026-03-15T12:00:00.000Z')).toBe('Μάρτιος 2026')
    expect(formatMonthYear('όχι ημερομηνία')).toBeNull()
    expect(plural(1, 'έργο', 'έργα')).toBe('1 έργο')
    expect(plural(3, 'έργο', 'έργα')).toBe('3 έργα')
  })
})

describe('Εικόνες (toImage)', () => {
  it('το κομμένο μέγεθος, αν ζητηθεί και υπάρχει', () => {
    expect(toImage(media, 'card')).toEqual({
      url: '/api/media/file/lebitas-800x600.webp',
      width: 800,
      height: 600,
      alt: 'Λέβητας',
    })
  })

  it('αλλιώς το αρχικό, και null για σκέτο id', () => {
    expect(toImage(media, 'thumbnail')?.url).toBe('/api/media/file/lebitas.jpg')
    expect(toImage(7)).toBeNull()
    expect(toImage(null)).toBeNull()
  })
})

describe('Metadata (SEO)', () => {
  const chrome = toSiteChrome({
    settings: { seo: { titleSuffix: ' | Vardalis Gaz', defaultDescription: 'Προεπιλογή.' } },
  })

  it('χωρίς καρτέλα SEO: τίτλος με κατάληξη, περιγραφή και εικόνα από το περιεχόμενο', () => {
    const meta = pageMetadata({
      chrome,
      title: 'Συντήρηση λέβητα',
      path: '/ypiresies/syntirisi',
      description: 'Ετήσιος έλεγχος.',
      image: media,
    })
    expect(meta.title).toEqual({ absolute: 'Συντήρηση λέβητα | Vardalis Gaz' })
    expect(meta.description).toBe('Ετήσιος έλεγχος.')
    expect(meta.alternates?.canonical).toBe('/ypiresies/syntirisi')
    expect(meta.openGraph).toMatchObject({
      locale: 'el_GR',
      url: '/ypiresies/syntirisi',
      images: [{ url: '/api/media/file/lebitas-1200x630.jpg', width: 1200, height: 630 }],
    })
    expect(meta.robots).toBeUndefined()
  })

  it('η καρτέλα SEO του CMS έχει προτεραιότητα', () => {
    const meta = pageMetadata({
      chrome,
      title: 'Συντήρηση λέβητα',
      path: '/ypiresies/syntirisi',
      meta: { title: 'Συντήρηση λέβητα αερίου στη Νίκαια', description: 'Από το SEO.' },
      description: 'Ετήσιος έλεγχος.',
    })
    expect(meta.title).toEqual({ absolute: 'Συντήρηση λέβητα αερίου στη Νίκαια' })
    expect(meta.description).toBe('Από το SEO.')
  })

  it('χωρίς περιγραφή: η προεπιλογή των Ρυθμίσεων site, και noindex όταν ζητηθεί', () => {
    const meta = pageMetadata({ chrome, title: 'Έργα', path: '/erga', noindex: true })
    expect(meta.description).toBe('Προεπιλογή.')
    expect(meta.robots).toEqual({ index: false, follow: true })
  })

  it('οι προεπιλογές SEO περνούν στα δεδομένα του site', () => {
    expect(DEFAULT_CHROME.seo.titleSuffix).toBe(' | Vardalis Gaz')
    expect(toSiteChrome({ settings: { seo: { ogImage: media } } }).seo.ogImage?.width).toBe(1200)
  })
})

describe('Δομημένα δεδομένα', () => {
  it('BreadcrumbList με πλήρεις διευθύνσεις και σειρά', () => {
    const data = breadcrumbJsonLd(
      [
        { label: 'Αρχική', href: '/' },
        { label: 'Υπηρεσίες', href: '/ypiresies' },
      ],
      SITE,
    )
    expect(data.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Αρχική', item: `${SITE}/` },
      { '@type': 'ListItem', position: 2, name: 'Υπηρεσίες', item: `${SITE}/ypiresies` },
    ])
  })

  it('Service συνδεδεμένη με την επιχείρηση', () => {
    const data = serviceJsonLd(
      { title: 'Συντήρηση λέβητα', path: '/ypiresies/syntirisi', category: 'Θέρμανση' },
      SITE,
    )
    expect(data).toMatchObject({
      '@type': 'Service',
      url: `${SITE}/ypiresies/syntirisi`,
      serviceType: 'Θέρμανση',
      provider: { '@id': `${SITE}/#business` },
    })
    expect(data).not.toHaveProperty('description')
  })
})

describe('sitemap.xml και robots.txt', () => {
  it('σταθερές σελίδες και έγγραφα, με την ημερομηνία αλλαγής', () => {
    const sitemap = buildSitemap(SITE, [
      { collection: 'services', slug: 'syntirisi', updatedAt: '2026-12-01T10:00:00.000Z' },
      { collection: 'projects', slug: 'nikaia', updatedAt: '2026-12-05T10:00:00.000Z' },
    ])
    expect(sitemap.map((entry) => entry.url)).toEqual([
      `${SITE}/`,
      `${SITE}/ypiresies`,
      `${SITE}/erga`,
      `${SITE}/epikoinonia`,
      `${SITE}/ti-xreiazomai`,
      `${SITE}/exoikonomisi`,
      `${SITE}/politiki-aporritou`,
      `${SITE}/oroi-xrisis`,
      `${SITE}/ypiresies/syntirisi`,
      `${SITE}/erga/nikaia`,
    ])
    // Οι λίστες "άλλαξαν" μαζί με το πιο πρόσφατο έγγραφο.
    expect(sitemap[0].lastModified).toBe('2026-12-05T10:00:00.000Z')
  })

  it('robots: όλα κλειστά πριν το τελικό site', () => {
    expect(buildRobots({ allowIndexing: false, siteUrl: SITE })).toEqual({
      rules: [{ userAgent: '*', disallow: '/' }],
    })
  })

  it('robots: ανοιχτό, εκτός CMS/API, με το sitemap', () => {
    const robots = buildRobots({ allowIndexing: true, siteUrl: SITE })
    expect(robots.sitemap).toBe(`${SITE}/sitemap.xml`)
    expect(robots.rules).toEqual([
      { userAgent: '*', allow: '/', disallow: ['/admin', '/api', '/styleguide'] },
    ])
  })
})

describe('Ανακατευθύνσεις στο site', () => {
  it('ψάχνει πρώτα με το query, μετά χωρίς', () => {
    expect(redirectCandidates('/index.php', 'page=erga')).toEqual([
      '/index.php?page=erga',
      '/index.php',
    ])
  })

  it('ελληνικά URL: και με γράμματα και κωδικοποιημένα', () => {
    const candidates = redirectCandidates('/%CE%AD%CF%81%CE%B3%CE%B1')
    expect(candidates).toContain('/έργα')
    expect(candidates).toContain('/%CE%AD%CF%81%CE%B3%CE%B1')
  })

  it('προορισμός: μόνιμη ή προσωρινή, και ποτέ στην ίδια σελίδα', () => {
    const toService = {
      type: 'reference' as const,
      reference: { relationTo: 'services', value: { slug: 'syntirisi' } },
    }
    expect(redirectTarget({ to: toService, type: '301' }, '/palia')).toEqual({
      href: '/ypiresies/syntirisi',
      permanent: true,
    })
    expect(redirectTarget({ to: { type: 'custom', url: '/erga' }, type: '302' }, '/x')).toEqual({
      href: '/erga',
      permanent: false,
    })
    expect(redirectTarget({ to: { type: 'custom', url: '/palia/' } }, '/palia')).toBeNull()
    // Προορισμός που δεν είναι διαθέσιμος (π.χ. πρόχειρο: σκέτο id).
    expect(
      redirectTarget(
        { to: { type: 'reference', reference: { relationTo: 'services', value: 3 } } },
        '/x',
      ),
    ).toBeNull()
  })
})
