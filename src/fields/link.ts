import type { Field } from 'payload'

import { isValidHref } from '../lib/validators'

/** Οι συλλογές που έχουν δικές τους σελίδες και μπορούν να μπουν σε μενού. */
export const LINKABLE_COLLECTIONS = ['services', 'service-categories', 'projects'] as const

interface LinkSiblings {
  type?: 'reference' | 'custom'
}

/**
 * Τα πεδία ενός link (μενού, κουμπιά): κείμενο και προορισμός.
 * Ο προορισμός είναι είτε έγγραφο του CMS (π.χ. μια υπηρεσία: αν αλλάξει το
 * slug της, το link ακολουθεί αυτόματα) είτε διεύθυνση γραμμένη με το χέρι.
 */
export function linkFields({ withLabel = true }: { withLabel?: boolean } = {}): Field[] {
  const fields: Field[] = [
    {
      name: 'type',
      label: 'Προορισμός',
      type: 'radio',
      defaultValue: 'custom',
      options: [
        { label: 'Διεύθυνση (π.χ. /epikoinonia)', value: 'custom' },
        { label: 'Σελίδα από το CMS', value: 'reference' },
      ],
      admin: { layout: 'horizontal' },
    },
    {
      name: 'url',
      label: 'Διεύθυνση',
      type: 'text',
      admin: {
        condition: (_, siblingData: LinkSiblings) => siblingData?.type !== 'reference',
        description: 'Εσωτερική (/ypiresies), εξωτερική (https://...), mailto: ή tel:',
      },
      validate: (value: unknown, { siblingData }: { siblingData: LinkSiblings }) => {
        if (siblingData?.type === 'reference') return true
        if (!value) return 'Γράψε τη διεύθυνση του link.'
        return isValidHref(String(value))
          ? true
          : 'Μη έγκυρη διεύθυνση. Παραδείγματα: /epikoinonia, https://..., tel:+30210...'
      },
    },
    {
      name: 'reference',
      label: 'Σελίδα',
      type: 'relationship',
      relationTo: [...LINKABLE_COLLECTIONS],
      admin: {
        condition: (_, siblingData: LinkSiblings) => siblingData?.type === 'reference',
      },
      validate: (value: unknown, { siblingData }: { siblingData: LinkSiblings }) =>
        siblingData?.type !== 'reference' || value ? true : 'Διάλεξε σελίδα.',
    },
    {
      name: 'newTab',
      label: 'Άνοιγμα σε νέα καρτέλα',
      type: 'checkbox',
      defaultValue: false,
    },
  ]

  if (withLabel) {
    fields.unshift({ name: 'label', label: 'Κείμενο', type: 'text', required: true })
  }
  return fields
}
