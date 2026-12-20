/**
 * Tests για τα δεδομένα του header: links του CMS, "Ανοιχτά τώρα" και
 * μετατροπή των globals σε SiteChrome. Καθαρές συναρτήσεις, χωρίς βάση.
 */
import { describe, expect, it } from 'vitest'

import { isCurrentPath, linkHref, resolveLink } from '@/lib/links'
import { describeOpenStatus, openStatus, type OpeningHoursRow } from '@/lib/openingHours'
import { DEFAULT_CHROME, toSiteChrome } from '@/lib/site-chrome'

/** Στιγμή σε ώρα Ελλάδας (χειμώνας, UTC+2). Η 21/12/2026 είναι Δευτέρα. */
const athens = (isoLocal: string) => new Date(`${isoLocal}+02:00`)

const HOURS: OpeningHoursRow[] = [
  { days: ['mon', 'tue', 'wed', 'thu', 'fri'], open: '08:00', close: '17:00' },
  { days: ['sat'], open: '09:00', close: '14:00' },
  { days: ['sun'], closed: true },
]

describe('links του CMS', () => {
  it('διεύθυνση γραμμένη με το χέρι', () => {
    expect(resolveLink({ label: ' Έργα ', type: 'custom', url: '/erga' })).toEqual({
      label: 'Έργα',
      href: '/erga',
      newTab: false,
    })
  })

  it('αναφορά σε έγγραφο: η διαδρομή βγαίνει από το slug', () => {
    const href = linkHref({
      type: 'reference',
      reference: { relationTo: 'services', value: { slug: 'syntirisi-lebita' } },
    })
    expect(href).toBe('/ypiresies/syntirisi-lebita')
  })

  it('αναφορά που δεν φορτώθηκε (σκέτο id, π.χ. πρόχειρο): το link κρύβεται', () => {
    const link = { label: 'Πρόχειρο', type: 'reference' as const }
    expect(resolveLink({ ...link, reference: { relationTo: 'services', value: 42 } })).toBeNull()
  })

  it('χωρίς κείμενο ή χωρίς διεύθυνση: δεν εμφανίζεται', () => {
    expect(resolveLink({ label: '', url: '/erga' })).toBeNull()
    expect(resolveLink({ label: 'Έργα', url: '  ' })).toBeNull()
    expect(resolveLink(null)).toBeNull()
  })

  it('τρέχουσα σελίδα: ακριβώς ή "κάτω" από τον σύνδεσμο', () => {
    expect(isCurrentPath('/ypiresies', '/ypiresies')).toBe(true)
    expect(isCurrentPath('/ypiresies/lebites', '/ypiresies')).toBe(true)
    expect(isCurrentPath('/ypiresies-alles', '/ypiresies')).toBe(false)
    expect(isCurrentPath('/erga', '/')).toBe(false)
    expect(isCurrentPath('/', '/')).toBe(true)
    expect(isCurrentPath('/', 'https://example.com')).toBe(false)
  })
})

describe('Ανοιχτά τώρα', () => {
  it('χωρίς ωράριο: τίποτα (null)', () => {
    expect(openStatus([], athens('2026-12-21T10:00:00'))).toBeNull()
    expect(openStatus(null, athens('2026-12-21T10:00:00'))).toBeNull()
  })

  it('Δευτέρα 10:00: ανοιχτά, έως 17:00', () => {
    const status = openStatus(HOURS, athens('2026-12-21T10:00:00'))
    expect(status).toEqual({ open: true, closesAt: '17:00' })
    expect(describeOpenStatus(status!)).toEqual({ short: 'Ανοιχτά τώρα', detail: 'έως 17:00' })
  })

  it('Δευτέρα 07:30: κλειστά, ανοίγουμε στις 08:00 (σήμερα)', () => {
    const status = openStatus(HOURS, athens('2026-12-21T07:30:00'))!
    expect(describeOpenStatus(status).detail).toBe('ανοίγουμε στις 08:00')
  })

  it('Δευτέρα 17:00 ακριβώς: κλειστά, ανοίγουμε αύριο', () => {
    const status = openStatus(HOURS, athens('2026-12-21T17:00:00'))!
    expect(status.open).toBe(false)
    expect(describeOpenStatus(status).detail).toBe('ανοίγουμε αύριο στις 08:00')
  })

  it('Σάββατο 15:00: η Κυριακή είναι κλειστά, άρα ανοίγουμε τη Δευτέρα', () => {
    const status = openStatus(HOURS, athens('2026-12-26T15:00:00'))!
    expect(describeOpenStatus(status)).toEqual({
      short: 'Κλειστά',
      detail: 'ανοίγουμε τη Δευτέρα στις 08:00',
    })
  })

  it('Παρασκευή 18:00: ανοίγουμε αύριο (Σάββατο) στις 09:00', () => {
    const status = openStatus(HOURS, athens('2026-12-25T18:00:00'))!
    expect(describeOpenStatus(status).detail).toBe('ανοίγουμε αύριο στις 09:00')
  })

  it('η ώρα είναι πάντα ώρας Ελλάδας: 06:30 UTC = 08:30 Αθήνα (ανοιχτά)', () => {
    expect(openStatus(HOURS, new Date('2026-12-21T06:30:00Z'))?.open).toBe(true)
  })

  it('μόνο κλειστές ημέρες: "Κλειστά" χωρίς επόμενο άνοιγμα', () => {
    const status = openStatus([{ days: ['mon'], closed: true }], athens('2026-12-21T10:00:00'))!
    expect(describeOpenStatus(status)).toEqual({ short: 'Κλειστά' })
  })
})

describe('toSiteChrome', () => {
  it('χωρίς δεδομένα: οι προεπιλογές', () => {
    expect(toSiteChrome({})).toEqual(DEFAULT_CHROME)
  })

  it('τηλέφωνα σε links κλήσης, ανακοίνωση, κουμπί δράσης', () => {
    const chrome = toSiteChrome({
      settings: {
        siteName: 'Vardalis Gaz',
        announcement: { enabled: true, text: 'Προσφορά!', url: '/prosfores' },
      },
      contact: {
        phones: [{ number: '210 123 4567' }, { number: '210 765 4321' }],
        emergencyPhone: '690 123 4567',
        openingHours: [{ days: ['mon'], open: '08:00', close: '17:00', id: 'x' }],
      },
      navigation: {
        cta: { enabled: true, label: 'Ζητήστε προσφορά', type: 'custom', url: '/prosfora' },
      },
    })
    expect(chrome.phone).toEqual({ display: '210 123 4567', href: 'tel:+302101234567' })
    expect(chrome.emergency?.href).toBe('tel:+306901234567')
    expect(chrome.announcement).toEqual({ text: 'Προσφορά!', href: '/prosfores' })
    expect(chrome.cta?.href).toBe('/prosfora')
    // Μόνο τα πεδία του ωραρίου, χωρίς το εσωτερικό id του CMS.
    expect(chrome.hours).toEqual([
      { days: ['mon'], closed: undefined, open: '08:00', close: '17:00' },
    ])
  })

  it('ανενεργή ανακοίνωση και κρυφό κουμπί δεν εμφανίζονται', () => {
    const chrome = toSiteChrome({
      settings: { announcement: { enabled: false, text: 'Παλιά προσφορά' } },
      navigation: { cta: { enabled: false, label: 'Προσφορά', type: 'custom', url: '/p' } },
    })
    expect(chrome.announcement).toBeNull()
    expect(chrome.cta).toBeNull()
  })

  it('μενού: κρύβει επιλογές χωρίς σελίδα και χωρίς υπομενού', () => {
    const chrome = toSiteChrome({
      navigation: {
        header: [
          {
            label: 'Υπηρεσίες',
            type: 'reference',
            // Μη δημοσιευμένη σελίδα (σκέτο id), αλλά με υπομενού: μένει ως τίτλος.
            reference: { relationTo: 'service-categories', value: 7 },
            children: [{ label: 'Λέβητες', type: 'custom', url: '/ypiresies/lebites' }],
          },
          { label: 'Κρυφό', type: 'reference', reference: { relationTo: 'projects', value: 9 } },
          { label: 'Επικοινωνία', type: 'custom', url: '/epikoinonia' },
        ],
      },
    })
    expect(chrome.nav).toEqual([
      {
        label: 'Υπηρεσίες',
        href: null,
        newTab: false,
        children: [{ label: 'Λέβητες', href: '/ypiresies/lebites', newTab: false }],
      },
      { label: 'Επικοινωνία', href: '/epikoinonia', newTab: false, children: [] },
    ])
  })

  it('λογότυπο: μόνο όταν φορτώθηκε ολόκληρο το αρχείο', () => {
    expect(toSiteChrome({ settings: { logo: 3 } }).logo).toBeNull()
    const logo = toSiteChrome({
      settings: {
        logo: {
          id: 3,
          alt: 'Λογότυπο',
          url: '/api/media/file/logo.svg',
          width: 200,
          height: 60,
          updatedAt: '',
          createdAt: '',
        },
      },
    }).logo
    expect(logo).toEqual({
      url: '/api/media/file/logo.svg',
      width: 200,
      height: 60,
      alt: 'Λογότυπο',
    })
  })
})
