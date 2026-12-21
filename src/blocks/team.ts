import type { Block } from 'payload'

import { sectionHeadingFields, toneField } from './shared'

/**
 * Η ομάδα: οι άνθρωποι της εταιρείας από τη συλλογή "Ομάδα", με τη σειρά
 * της. Μόνο όσοι εμφανίζονται στο site.
 */
export const TeamBlock: Block = {
  slug: 'team',
  interfaceName: 'TeamBlock',
  labels: { singular: 'Ομάδα', plural: 'Ομάδα' },
  fields: [...sectionHeadingFields(), toneField('white')],
}
