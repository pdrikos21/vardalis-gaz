/**
 * Δεδομένα δοκιμής για το header και το footer (E2E): μενού με υπομενού,
 * τηλέφωνα, email, διεύθυνση, ωράριο, social, στοιχεία εταιρείας και
 * ανακοίνωση, γραμμένα απευθείας στα globals της βάσης δοκιμών.
 * Το resetSiteChrome τα αδειάζει ξανά, ώστε να μη μένουν για άλλα tests.
 */
import { getPayload } from 'payload'

import config from '../../src/payload.config.js'

export const testChrome = {
  announcement: 'Χειμερινή προσφορά: δωρεάν έλεγχος καύσης με κάθε συντήρηση λέβητα.',
  phone: '210 123 4567',
  emergency: '690 123 4567',
  cta: 'Ζητήστε προσφορά',
  email: 'info@vardalis.test',
  // Έγκυρος ΑΦΜ δοκιμής (σωστό ψηφίο ελέγχου).
  vatNumber: '090000045',
}

export async function seedSiteChrome(): Promise<void> {
  const payload = await getPayload({ config })

  await payload.updateGlobal({
    slug: 'site-settings',
    data: {
      tagline: 'Energy solutions',
      announcement: { enabled: true, text: testChrome.announcement, url: '/prosfores' },
    },
  })
  await payload.updateGlobal({
    slug: 'contact',
    data: {
      phones: [{ label: 'Γραφείο', number: testChrome.phone }],
      emergencyPhone: testChrome.emergency,
      openingHours: [
        { days: ['mon', 'tue', 'wed', 'thu', 'fri'], open: '08:00', close: '17:00' },
        { days: ['sat'], open: '09:00', close: '14:00' },
        { days: ['sun'], closed: true },
      ],
      hoursNote: 'Αργίες: κλειστά',
      emails: [{ label: 'Πληροφορίες', email: testChrome.email }],
      address: {
        street: 'Θηβών 100',
        city: 'Νίκαια',
        postalCode: '184 50',
        latitude: 37.9661,
        longitude: 23.6476,
        mapUrl: 'https://maps.google.com/?q=Nikaia',
      },
      social: [{ platform: 'facebook', url: 'https://www.facebook.com/vardalisgaz.test' }],
      company: {
        legalName: 'ΒΑΡΔΑΛΗΣ ΑΕΡΙΟ ΜΟΝΟΠΡΟΣΩΠΗ Ι.Κ.Ε.',
        vatNumber: testChrome.vatNumber,
        taxOffice: 'Νίκαιας',
        gemi: '123456789000',
        licenses: 'Άδεια εγκαταστάτη αερίων καυσίμων 1ης ειδικότητας',
      },
    },
  })
  await payload.updateGlobal({
    slug: 'navigation',
    data: {
      header: [
        {
          label: 'Υπηρεσίες',
          type: 'custom',
          url: '/ypiresies',
          children: [
            { label: 'Φυσικό αέριο', type: 'custom', url: '/ypiresies/fysiko-aerio' },
            { label: 'Συντήρηση λέβητα', type: 'custom', url: '/ypiresies/syntirisi-lebita' },
          ],
        },
        { label: 'Έργα', type: 'custom', url: '/erga' },
        { label: 'Επικοινωνία', type: 'custom', url: '/epikoinonia' },
      ],
      cta: { enabled: true, label: testChrome.cta, type: 'custom', url: '/prosfora' },
      footerColumns: [
        {
          title: 'Υπηρεσίες',
          links: [
            { label: 'Φυσικό αέριο', type: 'custom', url: '/ypiresies/fysiko-aerio' },
            { label: 'Συντήρηση λέβητα', type: 'custom', url: '/ypiresies/syntirisi-lebita' },
          ],
        },
        {
          title: 'Εταιρεία',
          links: [
            { label: 'Έργα', type: 'custom', url: '/erga' },
            { label: 'Επικοινωνία', type: 'custom', url: '/epikoinonia' },
          ],
        },
      ],
    },
  })
}

export async function resetSiteChrome(): Promise<void> {
  const payload = await getPayload({ config })

  await payload.updateGlobal({
    slug: 'site-settings',
    data: { tagline: 'Energy solutions', announcement: { enabled: false, text: null, url: null } },
  })
  await payload.updateGlobal({
    slug: 'contact',
    data: {
      phones: [],
      emergencyPhone: null,
      openingHours: [],
      hoursNote: null,
      emails: [],
      social: [],
      address: {
        street: null,
        city: null,
        postalCode: null,
        latitude: null,
        longitude: null,
        mapUrl: null,
      },
      company: { legalName: null, vatNumber: null, taxOffice: null, gemi: null, licenses: null },
    },
  })
  await payload.updateGlobal({
    slug: 'navigation',
    data: {
      header: [],
      footerColumns: [],
      // Το κουμπί χρειάζεται κείμενο και διεύθυνση ακόμα κι όταν είναι κρυφό.
      cta: { enabled: false, label: testChrome.cta, type: 'custom', url: '/prosfora' },
    },
  })
}
