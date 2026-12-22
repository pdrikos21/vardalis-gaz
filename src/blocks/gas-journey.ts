import type { Block, Field } from 'payload'

import { JOURNEY_STATIONS, STATION_DEFAULTS } from '../lib/gas-journey'

/** Οι αριθμοί των σταθμών, για τις ετικέτες του CMS. */
const NUMBER = ['1', '2', '3', '4', '5']

/**
 * "Η διαδρομή του αερίου" (κύμα 10.2): η 3D τομή σπιτιού που ακολουθεί το
 * scroll, από τον αγωγό του δρόμου ως τα καλοριφέρ. Οι 5 σταθμοί είναι
 * σταθεροί (όπως η σκηνή). Η εταιρεία αλλάζει, αν θέλει, τα κείμενά τους
 * και διαλέγει σε ποια υπηρεσία οδηγεί ο καθένας. Κενό κείμενο = το έτοιμο.
 */
export const GasJourneyBlock: Block = {
  slug: 'gasJourney',
  interfaceName: 'GasJourneyBlock',
  labels: { singular: 'Διαδρομή του αερίου (3D)', plural: 'Διαδρομές του αερίου (3D)' },
  fields: [
    {
      name: 'title',
      label: 'Τίτλος ενότητας',
      type: 'text',
      required: true,
      maxLength: 80,
      defaultValue: 'Από τον δρόμο ως το καλοριφέρ',
    },
    {
      name: 'intro',
      label: 'Εισαγωγή',
      type: 'textarea',
      maxLength: 240,
      defaultValue:
        'Κατεβείτε τη σελίδα και δείτε πώς φτάνει το φυσικό αέριο στο σπίτι σας, βήμα βήμα.',
    },
    ...JOURNEY_STATIONS.map((station, index): Field => ({
      name: station,
      label: `Σταθμός ${NUMBER[index]}: ${STATION_DEFAULTS[station].title}`,
      type: 'group',
      admin: {
        description: 'Κενά πεδία: το έτοιμο κείμενο. Η υπηρεσία είναι προαιρετική.',
      },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'title',
              label: 'Τίτλος',
              type: 'text',
              maxLength: 60,
              admin: { placeholder: STATION_DEFAULTS[station].title, width: '50%' },
            },
            {
              name: 'service',
              label: 'Υπηρεσία',
              type: 'relationship',
              relationTo: 'services',
              admin: { width: '50%' },
            },
          ],
        },
        {
          name: 'text',
          label: 'Κείμενο',
          type: 'textarea',
          maxLength: 220,
          admin: { placeholder: STATION_DEFAULTS[station].text },
        },
      ],
    })),
  ],
}
