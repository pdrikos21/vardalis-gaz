import type { Block } from 'payload'

import { sectionHeadingFields, toneField } from './shared'

/**
 * Περιοχές εξυπηρέτησης: η λίστα με τις περιοχές και (προαιρετικά) χάρτης
 * γύρω από την έδρα (από τα στοιχεία "Επικοινωνία & ωράριο": γεωγρ. πλάτος
 * και μήκος). Ο χάρτης φορτώνει μόνο όταν το ζητήσει ο επισκέπτης.
 */
export const ServiceAreaBlock: Block = {
  slug: 'serviceArea',
  interfaceName: 'ServiceAreaBlock',
  labels: { singular: 'Περιοχές εξυπηρέτησης', plural: 'Περιοχές εξυπηρέτησης' },
  fields: [
    ...sectionHeadingFields(),
    {
      name: 'areas',
      label: 'Περιοχές',
      type: 'array',
      minRows: 1,
      maxRows: 40,
      required: true,
      labels: { singular: 'Περιοχή', plural: 'Περιοχές' },
      fields: [{ name: 'name', label: 'Περιοχή', type: 'text', required: true, maxLength: 40 }],
    },
    {
      name: 'showMap',
      label: 'Χάρτης γύρω από την έδρα',
      type: 'checkbox',
      defaultValue: true,
      admin: {
        description:
          'Χρειάζεται γεωγρ. πλάτος και μήκος στο "Επικοινωνία & ωράριο". Αλλιώς δεν εμφανίζεται.',
      },
    },
    {
      name: 'mapZoom',
      label: 'Εύρος χάρτη',
      type: 'select',
      defaultValue: 'city',
      required: true,
      options: [
        { label: 'Γειτονιά', value: 'neighborhood' },
        { label: 'Πόλη', value: 'city' },
        { label: 'Ευρύτερη περιοχή', value: 'region' },
      ],
      admin: { condition: (_, siblingData) => Boolean(siblingData?.showMap) },
    },
    toneField('paper'),
  ],
}
