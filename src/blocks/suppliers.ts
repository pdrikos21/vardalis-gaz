import type { Block } from 'payload'

import { sectionHeadingFields, toneField } from './shared'

/**
 * Προμηθευτές: τα λογότυπα των συνεργατών (κατασκευαστές λεβήτων,
 * σωληνώσεων κ.λπ.), από τη συλλογή "Προμηθευτές", με τη σειρά της.
 * Εμφανίζονται μόνο όσοι έχουν "Εμφανίζεται στο site".
 */
export const SuppliersBlock: Block = {
  slug: 'suppliers',
  interfaceName: 'SuppliersBlock',
  labels: { singular: 'Προμηθευτές', plural: 'Προμηθευτές' },
  fields: [...sectionHeadingFields(), toneField('white')],
}
