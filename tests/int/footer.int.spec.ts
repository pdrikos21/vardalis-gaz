/**
 * Tests για τα δεδομένα του footer: ωράριο σε φυσικά ελληνικά, στοιχεία
 * επικοινωνίας και εταιρείας, και δομημένα δεδομένα schema.org για τη Google.
 * Καθαρές συναρτήσεις, χωρίς βάση.
 */
import { describe, expect, it } from 'vitest'

import { formatDays, formatOpeningHours } from '@/lib/openingHours'
import { DEFAULT_CHROME, toSiteChrome, type SiteChrome } from '@/lib/site-chrome'
import { jsonLdScript, localBusinessJsonLd } from '@/lib/structured-data'

const SITE = 'https://www.vardalisgaz.gr'

/** Ένα πλήρες σετ δεδομένων, όπως θα το συμπληρώσει η εταιρεία στο CMS. */
const full: SiteChrome = toSiteChrome({
  settings: {
    siteName: 'Vardalis Gaz',
    tagline: 'Energy solutions',
    logo: {
      id: 1,
      alt: 'Λογότυπο',
      url: '/api/media/file/logo.svg',
      width: 200,
      height: 60,
      updatedAt: '',
      createdAt: '',
    },
  },
  contact: {
    phones: [
      { label: 'Γραφείο', number: '210 123 4567' },
      { label: null, number: '210 765 4321' },
    ],
    emergencyPhone: '690 123 4567',
    emails: [{ label: 'Πληροφορίες', email: ' info@vardalis.test ' }],
    address: {
      street: 'Θηβών 100',
      city: 'Νίκαια',
      postalCode: '184 50',
      latitude: 37.9661,
      longitude: 23.6476,
      mapUrl: 'https://maps.google.com/?q=Nikaia',
    },
    openingHours: [
      { days: ['mon', 'tue', 'wed', 'thu', 'fri'], open: '08:00', close: '17:00' },
      { days: ['sat'], open: '09:00', close: '14:00' },
      { days: ['sun'], closed: true },
    ],
    social: [{ platform: 'facebook', url: 'https://www.facebook.com/vardalisgaz' }],
    company: { legalName: 'ΒΑΡΔΑΛΗΣ Ι.Κ.Ε.', vatNumber: '090000045', gemi: ' ' },
  },
  navigation: {
    footerColumns: [
      { title: 'Υπηρεσίες', links: [{ label: 'Λέβητες', type: 'custom', url: '/lebites' }] },
      // Χωρίς έγκυρο σύνδεσμο: η στήλη κρύβεται.
      { title: 'Άδεια στήλη', links: [{ label: 'Πρόχειρο', type: 'custom', url: '' }] },
    ],
  },
})

describe('Ωράριο σε φυσικά ελληνικά', () => {
  it('τρεις ή περισσότερες συνεχόμενες ημέρες γίνονται διάστημα', () => {
    expect(formatDays(['mon', 'tue', 'wed', 'thu', 'fri'])).toBe('Δευτέρα έως Παρασκευή')
  })

  it('δύο ημέρες ή μη συνεχόμενες: μία μία', () => {
    expect(formatDays(['sat', 'sun'])).toBe('Σάββατο, Κυριακή')
    expect(formatDays(['mon', 'wed'])).toBe('Δευτέρα, Τετάρτη')
  })

  it('η σειρά επιλογής στο CMS δεν έχει σημασία', () => {
    expect(formatDays(['fri', 'mon', 'wed', 'tue', 'thu', 'sat'])).toBe('Δευτέρα έως Σάββατο')
  })

  it('γραμμές ωραρίου με ώρες ή "Κλειστά"', () => {
    expect(formatOpeningHours(full.hours)).toEqual([
      { days: 'Δευτέρα έως Παρασκευή', hours: '08:00 - 17:00' },
      { days: 'Σάββατο', hours: '09:00 - 14:00' },
      { days: 'Κυριακή', hours: 'Κλειστά' },
    ])
  })
})

describe('Στοιχεία footer (toSiteChrome)', () => {
  it('όλα τα τηλέφωνα με την περιγραφή τους, email χωρίς κενά', () => {
    expect(full.phones).toEqual([
      { label: 'Γραφείο', display: '210 123 4567', href: 'tel:+302101234567' },
      { label: null, display: '210 765 4321', href: 'tel:+302107654321' },
    ])
    expect(full.emails).toEqual([{ label: 'Πληροφορίες', email: 'info@vardalis.test' }])
  })

  it('social με το όνομα της πλατφόρμας, στοιχεία εταιρείας χωρίς κενά πεδία', () => {
    expect(full.social).toEqual([
      { platform: 'facebook', label: 'Facebook', url: 'https://www.facebook.com/vardalisgaz' },
    ])
    expect(full.company.gemi).toBeNull()
    expect(full.company.vatNumber).toBe('090000045')
  })

  it('στήλες συνδέσμων: κρύβει όσες δεν έχουν έγκυρο σύνδεσμο', () => {
    expect(full.footerColumns).toEqual([
      { title: 'Υπηρεσίες', links: [{ label: 'Λέβητες', href: '/lebites', newTab: false }] },
    ])
  })

  it('διεύθυνση: null όταν δεν έχει συμπληρωθεί ούτε οδός ούτε πόλη', () => {
    expect(toSiteChrome({ contact: { address: { postalCode: '18450' } } }).address).toBeNull()
  })
})

describe('schema.org (JSON-LD)', () => {
  const data = localBusinessJsonLd(full, SITE)

  it('τύπος, όνομα, διεύθυνση site και λογότυπο σε πλήρη μορφή', () => {
    expect(data['@type']).toEqual(['HVACBusiness', 'Plumber'])
    expect(data.name).toBe('Vardalis Gaz')
    expect(data.url).toBe('https://www.vardalisgaz.gr/')
    expect(data.logo).toBe('https://www.vardalisgaz.gr/api/media/file/logo.svg')
  })

  it('τηλέφωνο διεθνές, ΑΦΜ ως ΦΠΑ της ΕΕ, διεύθυνση και συντεταγμένες', () => {
    expect(data.telephone).toBe('+302101234567')
    expect(data.vatID).toBe('EL090000045')
    expect(data.address).toEqual({
      '@type': 'PostalAddress',
      streetAddress: 'Θηβών 100',
      addressLocality: 'Νίκαια',
      postalCode: '18450',
      addressCountry: 'GR',
    })
    expect(data.geo).toEqual({ '@type': 'GeoCoordinates', latitude: 37.9661, longitude: 23.6476 })
  })

  it('ωράριο: μόνο οι ανοιχτές ημέρες, με τα αγγλικά ονόματα του schema.org', () => {
    expect(data.openingHoursSpecification).toEqual([
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        opens: '08:00',
        closes: '17:00',
      },
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Saturday'],
        opens: '09:00',
        closes: '14:00',
      },
    ])
  })

  it('γραμμή βλαβών ως σημείο επικοινωνίας και social ως sameAs', () => {
    expect(data.contactPoint).toMatchObject({
      contactType: 'emergency',
      telephone: '+306901234567',
    })
    expect(data.sameAs).toEqual(['https://www.facebook.com/vardalisgaz'])
  })

  it('χωρίς στοιχεία στο CMS: μόνο τα απαραίτητα, χωρίς κενά πεδία', () => {
    expect(Object.keys(localBusinessJsonLd(DEFAULT_CHROME, SITE)).sort()).toEqual(
      ['@context', '@id', '@type', 'name', 'url'].sort(),
    )
  })

  it('το "<" δεν μπορεί να κλείσει το <script> (ασφάλεια)', () => {
    const out = jsonLdScript({ name: '</script><script>alert(1)</script>' })
    expect(out).not.toContain('<')
    expect(JSON.parse(out).name).toBe('</script><script>alert(1)</script>')
  })
})
