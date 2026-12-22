import type { Field, GlobalConfig } from 'payload'

import { anyone } from '../access/anyone'
import { authenticated } from '../access/authenticated'
import { revalidateSavings } from '../hooks/revalidateContent'
import { BOILER_AGE_LABELS, DEFAULT_SAVINGS, INSULATION_LABELS } from '../lib/savings'

/** Ένα αριθμητικό πεδίο με όρια, βήμα και επεξήγηση. */
function numberField(
  name: string,
  label: string,
  defaultValue: number,
  { min, max, step, description }: { min: number; max: number; step: number; description: string },
): Field {
  return {
    name,
    label,
    type: 'number',
    required: true,
    defaultValue,
    min,
    max,
    admin: { step, description, width: '50%' },
  }
}

/**
 * "Υπολογιστής εξοικονόμησης" (κύμα 10.1): οι τιμές και οι αποδόσεις που
 * χρησιμοποιεί ο υπολογιστής πετρέλαιο -> φυσικό αέριο (lib/savings.ts).
 *
 * Οι τιμές καυσίμων αλλάζουν συχνά: τις ενημερώνει η εταιρεία (Διαχειριστής
 * ή Συντάκτης), χωρίς προγραμματιστή. Ό,τι λείπει ή δεν είναι λογικό
 * αντικαθίσταται με τις αρχικές τιμές (normalizeSettings).
 */
export const Savings: GlobalConfig = {
  slug: 'savings',
  label: 'Υπολογιστής εξοικονόμησης',
  admin: {
    group: 'Ρυθμίσεις',
    description:
      'Οι τιμές του υπολογιστή πετρέλαιο -> φυσικό αέριο. Ενημερώστε τες όταν αλλάζουν οι τιμές των καυσίμων και αλλάξτε την ημερομηνία.',
  },
  access: {
    read: anyone,
    update: authenticated,
  },
  // Κάθε αλλαγή φαίνεται αμέσως στον υπολογιστή (cache, κύμα 7.1).
  hooks: { afterChange: [revalidateSavings] },
  fields: [
    {
      type: 'row',
      fields: [
        numberField('oilPrice', 'Πετρέλαιο θέρμανσης (ευρώ ανά λίτρο)', DEFAULT_SAVINGS.oilPrice, {
          min: 0.1,
          max: 10,
          step: 0.01,
          description: 'Η τελική τιμή με ΦΠΑ, π.χ. 1,15.',
        }),
        numberField('gasPrice', 'Φυσικό αέριο (ευρώ ανά kWh)', DEFAULT_SAVINGS.gasPrice, {
          min: 0.01,
          max: 2,
          step: 0.001,
          description: 'Η τελική τιμή με όλες τις χρεώσεις (ενέργεια, δίκτυο, φόροι), π.χ. 0,095.',
        }),
      ],
    },
    {
      type: 'row',
      fields: [
        numberField('gasFixed', 'Πάγιο φυσικού αερίου (ευρώ τον χρόνο)', DEFAULT_SAVINGS.gasFixed, {
          min: 0,
          max: 2000,
          step: 1,
          description: 'Οι σταθερές χρεώσεις του λογαριασμού για έναν χρόνο.',
        }),
        numberField(
          'conversionCost',
          'Κόστος μετατροπής (ευρώ, ενδεικτικό)',
          DEFAULT_SAVINGS.conversionCost,
          {
            min: 0,
            max: 50_000,
            step: 50,
            description:
              'Λέβητας συμπύκνωσης, σωληνώσεις και εργασία για ένα τυπικό σπίτι. Με αυτό υπολογίζεται η απόσβεση.',
          },
        ),
      ],
    },
    numberField('gasEfficiency', 'Απόδοση νέου λέβητα αερίου (%)', DEFAULT_SAVINGS.gasEfficiency, {
      min: 50,
      max: 110,
      step: 1,
      description: 'Λέβητας συμπύκνωσης: περίπου 95%.',
    }),
    {
      name: 'oilEfficiency',
      label: 'Απόδοση λέβητα πετρελαίου (%) ανά ηλικία',
      type: 'group',
      admin: {
        description: 'Όσο παλιότερος ο λέβητας, τόσο περισσότερη ενέργεια χάνεται στην καμινάδα.',
      },
      fields: [
        {
          type: 'row',
          fields: (['neos', 'mesaios', 'palios'] as const).map((age) => ({
            name: age,
            label: BOILER_AGE_LABELS[age],
            type: 'number' as const,
            required: true,
            defaultValue: DEFAULT_SAVINGS.oilEfficiency[age],
            min: 40,
            max: 100,
            admin: { step: 1, width: '33%' },
          })),
        },
      ],
    },
    {
      name: 'demand',
      label: 'Θερμότητα που χρειάζεται το σπίτι (kWh ανά τετραγωνικό τον χρόνο)',
      type: 'group',
      admin: {
        description: 'Όταν ο επισκέπτης ξέρει μόνο τα τετραγωνικά. Τιμές για το κλίμα της Αττικής.',
      },
      fields: [
        {
          type: 'row',
          fields: (['kali', 'metria', 'kaki'] as const).map((insulation) => ({
            name: insulation,
            label: `Μόνωση ${INSULATION_LABELS[insulation].toLowerCase()}`,
            type: 'number' as const,
            required: true,
            defaultValue: DEFAULT_SAVINGS.demand[insulation],
            min: 10,
            max: 400,
            admin: { step: 5, width: '33%' },
          })),
        },
      ],
    },
    {
      name: 'updatedOn',
      label: 'Ημερομηνία τιμών',
      type: 'date',
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayOnly', displayFormat: 'dd/MM/yyyy' },
        description: 'Φαίνεται κάτω από τον υπολογισμό ("με τιμές της ...").',
      },
    },
  ],
}
