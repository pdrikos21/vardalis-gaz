import type { GlobalConfig } from 'payload'

import { anyone } from '../access/anyone'
import { isAdmin } from '../access/isAdmin'
import { revalidateSiteChrome } from '../hooks/revalidateSiteChrome'
import { textCheck } from '../fields/validation'
import { DAY_LABELS, DAY_OPTIONS, type OpeningHoursRow } from '../lib/openingHours'
import {
  isHttpUrl,
  isValidAfm,
  isValidPhone,
  isValidPostalCode,
  isValidTime,
  timeToMinutes,
} from '../lib/validators'

const phoneCheck = textCheck(isValidPhone, 'Μη έγκυρο τηλέφωνο, π.χ. 210 123 4567.')
const urlCheck = textCheck(isHttpUrl, 'Γράψε πλήρη διεύθυνση, π.χ. https://...')

/** Ώρα ανοίγματος/κλεισίματος: υποχρεωτική μόνο αν η γραμμή ΔΕΝ είναι "Κλειστά". */
const timeField = (name: 'open' | 'close', label: string) => ({
  name,
  label,
  type: 'text' as const,
  admin: {
    width: '50%',
    placeholder: name === 'open' ? '08:00' : '17:00',
    condition: (_: unknown, row: OpeningHoursRow) => !row?.closed,
  },
  validate: (value: unknown, { siblingData }: { siblingData: OpeningHoursRow }) => {
    if (siblingData?.closed) return true
    if (!value) return 'Συμπλήρωσε την ώρα (ΩΩ:ΛΛ).'
    if (!isValidTime(String(value))) return 'Μορφή ώρας ΩΩ:ΛΛ, π.χ. 08:00.'
    const { open } = siblingData ?? {}
    if (name === 'close' && open && isValidTime(open)) {
      if (timeToMinutes(String(value)) <= timeToMinutes(open)) {
        return 'Η ώρα κλεισίματος πρέπει να είναι μετά την ώρα ανοίγματος.'
      }
    }
    return true
  },
})

/** Καμία ημέρα σε δύο γραμμές του ωραρίου (θα έδειχνε αντιφατικές ώρες). */
function validateNoDuplicateDays(rows: unknown): true | string {
  const seen = new Set<string>()
  for (const row of (rows as OpeningHoursRow[] | null) ?? []) {
    for (const day of row?.days ?? []) {
      if (seen.has(day)) return `Η ημέρα ${DAY_LABELS[day]} υπάρχει σε δύο γραμμές του ωραρίου.`
      seen.add(day)
    }
  }
  return true
}

/**
 * Στοιχεία επικοινωνίας: τηλέφωνα, email, διεύθυνση, ωράριο, social και
 * στοιχεία εταιρείας. Χρησιμοποιούνται σε header, footer, σελίδα
 * επικοινωνίας και στα δομημένα δεδομένα (schema.org) για τη Google.
 */
export const Contact: GlobalConfig = {
  slug: 'contact',
  label: 'Επικοινωνία & ωράριο',
  admin: { group: 'Ρυθμίσεις' },
  access: {
    read: anyone,
    update: isAdmin,
  },
  // Κάθε αλλαγή φαίνεται αμέσως στο header/footer του site.
  hooks: { afterChange: [revalidateSiteChrome] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Τηλέφωνα & email',
          fields: [
            {
              name: 'phones',
              label: 'Τηλέφωνα',
              type: 'array',
              labels: { singular: 'Τηλέφωνο', plural: 'Τηλέφωνα' },
              admin: { description: 'Το πρώτο εμφανίζεται ως κύριο (header, κουμπί κλήσης).' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'label',
                      label: 'Περιγραφή',
                      type: 'text',
                      admin: { width: '40%', placeholder: 'Γραφείο' },
                    },
                    {
                      name: 'number',
                      label: 'Αριθμός',
                      type: 'text',
                      required: true,
                      validate: phoneCheck,
                      admin: { width: '60%' },
                    },
                  ],
                },
              ],
            },
            {
              name: 'emergencyPhone',
              label: 'Γραμμή βλαβών 24/7',
              type: 'text',
              validate: phoneCheck,
              admin: { description: 'Αν υπάρχει, εμφανίζεται ξεχωριστά και τονισμένη.' },
            },
            {
              name: 'emails',
              label: 'Email',
              type: 'array',
              labels: { singular: 'Email', plural: 'Email' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'label',
                      label: 'Περιγραφή',
                      type: 'text',
                      admin: { width: '40%', placeholder: 'Πληροφορίες' },
                    },
                    {
                      name: 'email',
                      label: 'Διεύθυνση',
                      type: 'email',
                      required: true,
                      admin: { width: '60%' },
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Διεύθυνση',
          name: 'address',
          fields: [
            { name: 'street', label: 'Οδός και αριθμός', type: 'text' },
            {
              type: 'row',
              fields: [
                { name: 'city', label: 'Πόλη / περιοχή', type: 'text', admin: { width: '60%' } },
                {
                  name: 'postalCode',
                  label: 'Τ.Κ.',
                  type: 'text',
                  validate: textCheck(isValidPostalCode, 'Ο Τ.Κ. έχει 5 ψηφία, π.χ. 184 50.'),
                  admin: { width: '40%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'latitude',
                  label: 'Γεωγρ. πλάτος',
                  type: 'number',
                  min: -90,
                  max: 90,
                  admin: { width: '50%', step: 0.000001 },
                },
                {
                  name: 'longitude',
                  label: 'Γεωγρ. μήκος',
                  type: 'number',
                  min: -180,
                  max: 180,
                  admin: { width: '50%', step: 0.000001 },
                },
              ],
            },
            {
              name: 'mapUrl',
              label: 'Link οδηγιών (Google Maps)',
              type: 'text',
              validate: urlCheck,
            },
          ],
        },
        {
          label: 'Ωράριο',
          fields: [
            {
              name: 'openingHours',
              label: 'Ωράριο λειτουργίας',
              type: 'array',
              labels: { singular: 'Γραμμή ωραρίου', plural: 'Γραμμές ωραρίου' },
              validate: validateNoDuplicateDays,
              admin: {
                description:
                  'Π.χ. μία γραμμή για Δευτέρα-Παρασκευή 08:00-17:00 και μία για Σάββατο. Ώρα Ελλάδας.',
              },
              fields: [
                {
                  name: 'days',
                  label: 'Ημέρες',
                  type: 'select',
                  hasMany: true,
                  required: true,
                  options: DAY_OPTIONS,
                },
                {
                  name: 'closed',
                  label: 'Κλειστά αυτές τις ημέρες',
                  type: 'checkbox',
                  defaultValue: false,
                },
                {
                  type: 'row',
                  fields: [timeField('open', 'Ανοίγει'), timeField('close', 'Κλείνει')],
                },
              ],
            },
            {
              name: 'hoursNote',
              label: 'Σημείωση ωραρίου',
              type: 'text',
              admin: { placeholder: 'Αργίες: κλειστά' },
            },
          ],
        },
        {
          label: 'Social',
          fields: [
            {
              name: 'social',
              label: 'Social media',
              type: 'array',
              labels: { singular: 'Λογαριασμός', plural: 'Λογαριασμοί' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'platform',
                      label: 'Πλατφόρμα',
                      type: 'select',
                      required: true,
                      options: [
                        { label: 'Facebook', value: 'facebook' },
                        { label: 'Instagram', value: 'instagram' },
                        { label: 'YouTube', value: 'youtube' },
                        { label: 'LinkedIn', value: 'linkedin' },
                        { label: 'TikTok', value: 'tiktok' },
                      ],
                      admin: { width: '35%' },
                    },
                    {
                      name: 'url',
                      label: 'Διεύθυνση',
                      type: 'text',
                      required: true,
                      validate: urlCheck,
                      admin: { width: '65%' },
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Στοιχεία εταιρείας',
          name: 'company',
          description: 'Εμφανίζονται στο footer και στους όρους χρήσης.',
          fields: [
            {
              name: 'legalName',
              label: 'Επωνυμία',
              type: 'text',
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'vatNumber',
                  label: 'ΑΦΜ',
                  type: 'text',
                  validate: textCheck(
                    isValidAfm,
                    'Μη έγκυρος ΑΦΜ (9 ψηφία, με σωστό ψηφίο ελέγχου).',
                  ),
                  admin: { width: '33%' },
                },
                {
                  name: 'taxOffice',
                  label: 'ΔΟΥ',
                  type: 'text',
                  admin: { width: '33%' },
                },
                {
                  name: 'gemi',
                  label: 'Αρ. ΓΕΜΗ',
                  type: 'text',
                  admin: { width: '34%' },
                },
              ],
            },
            {
              name: 'licenses',
              label: 'Άδειες / πιστοποιήσεις',
              type: 'textarea',
              admin: { description: 'Π.χ. αριθμοί αδειών αερίων καυσίμων, πιστοποιήσεις.' },
            },
            {
              // Κύμα 9.14: από εδώ βγαίνουν αυτόματα τα "χρόνια εμπειρίας".
              type: 'row',
              fields: [
                {
                  name: 'foundedYear',
                  label: 'Έτος ίδρυσης',
                  type: 'number',
                  min: 1900,
                  max: 2100,
                  admin: {
                    width: '40%',
                    description: 'Π.χ. 1987. Τα χρόνια εμπειρίας υπολογίζονται αυτόματα.',
                  },
                },
                {
                  name: 'foundedOn',
                  label: 'Ακριβής ημερομηνία ίδρυσης (προαιρετικό)',
                  type: 'date',
                  admin: {
                    width: '60%',
                    date: { pickerAppearance: 'dayOnly', displayFormat: 'dd/MM/yyyy' },
                    description: 'Αν συμπληρωθεί, μετρώνται μόνο τα πλήρη συμπληρωμένα έτη.',
                  },
                },
              ],
            },
            {
              name: 'reviewUrl',
              label: 'Σύνδεσμος "Αξιολογήστε μας" (Google)',
              type: 'text',
              admin: {
                description:
                  'Ο σύνδεσμος αξιολόγησης από το Google Business Profile (π.χ. https://g.page/r/...). Χωρίς αυτόν, το κουμπί δεν εμφανίζεται.',
              },
              validate: (value: unknown) =>
                !value ||
                /^https:\/\/\S+$/.test(String(value)) ||
                'Χρειάζεται πλήρης διεύθυνση https://',
            },
          ],
        },
      ],
    },
  ],
}
