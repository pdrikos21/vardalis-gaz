/**
 * Δεδομένα δοκιμής για το header (E2E): μενού με υπομενού, τηλέφωνα, ωράριο
 * και ανακοίνωση, γραμμένα απευθείας στα globals της βάσης δοκιμών.
 * Το resetSiteChrome τα αδειάζει ξανά, ώστε να μη μένουν για άλλα tests.
 */
import { getPayload } from 'payload'

import config from '../../src/payload.config.js'

export const testChrome = {
  announcement: 'Χειμερινή προσφορά: δωρεάν έλεγχος καύσης με κάθε συντήρηση λέβητα.',
  phone: '210 123 4567',
  emergency: '690 123 4567',
  cta: 'Ζητήστε προσφορά',
}

export async function seedSiteChrome(): Promise<void> {
  const payload = await getPayload({ config })

  await payload.updateGlobal({
    slug: 'site-settings',
    data: { announcement: { enabled: true, text: testChrome.announcement, url: '/prosfores' } },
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
    },
  })
}

export async function resetSiteChrome(): Promise<void> {
  const payload = await getPayload({ config })

  await payload.updateGlobal({
    slug: 'site-settings',
    data: { announcement: { enabled: false, text: null, url: null } },
  })
  await payload.updateGlobal({
    slug: 'contact',
    data: { phones: [], emergencyPhone: null, openingHours: [] },
  })
  await payload.updateGlobal({
    slug: 'navigation',
    data: {
      header: [],
      // Το κουμπί χρειάζεται κείμενο και διεύθυνση ακόμα κι όταν είναι κρυφό.
      cta: { enabled: false, label: testChrome.cta, type: 'custom', url: '/prosfora' },
    },
  })
}
