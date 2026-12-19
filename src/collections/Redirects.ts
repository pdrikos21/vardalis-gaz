import type { CollectionConfig } from 'payload'

import { anyone } from '../access/anyone'
import { authenticated } from '../access/authenticated'
import { linkFields } from '../fields/link'
import {
  normalizeRedirectPath,
  REDIRECT_TYPE_OPTIONS,
  validateRedirectFrom,
} from '../lib/redirects'

/**
 * Ανακατευθύνσεις (redirects): παλιά διεύθυνση -> νέα σελίδα.
 * Χρησιμοποιούνται για τα URL του παλιού site και για slugs που άλλαξαν
 * (αυτά φτιάχνονται αυτόματα, βλ. hooks/redirectOnSlugChange.ts).
 * Το δημόσιο site τις εφαρμόζει πριν δείξει σελίδα 404.
 */
export const Redirects: CollectionConfig = {
  slug: 'redirects',
  labels: {
    singular: 'Ανακατεύθυνση',
    plural: 'Ανακατευθύνσεις',
  },
  admin: {
    group: 'Ρυθμίσεις',
    useAsTitle: 'from',
    defaultColumns: ['from', 'to.type', 'type', 'automatic', 'updatedAt'],
    description:
      'Παλιές διευθύνσεις (π.χ. του παλιού site) που οδηγούν σε νέες σελίδες, ώστε να μη βγαίνει σελίδα 404.',
  },
  access: {
    read: anyone,
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  fields: [
    {
      name: 'from',
      label: 'Από (παλιά διαδρομή)',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        description: 'Π.χ. /palia-selida ή ολόκληρο το παλιό URL (κρατιέται μόνο η διαδρομή).',
      },
      hooks: {
        beforeValidate: [
          ({ value }) => (typeof value === 'string' ? normalizeRedirectPath(value) : value),
        ],
      },
      validate: (value: unknown) => validateRedirectFrom(String(value ?? '')),
    },
    {
      name: 'to',
      label: 'Προς',
      type: 'group',
      fields: linkFields({ withLabel: false }).filter(
        (field) => 'name' in field && field.name !== 'newTab',
      ),
      validate: (value: unknown, { siblingData }: { siblingData: { from?: string } }) => {
        const to = value as { type?: string; url?: string } | undefined
        if (to?.type !== 'reference' && to?.url && siblingData?.from) {
          if (normalizeRedirectPath(to.url) === siblingData.from) {
            return 'Η ανακατεύθυνση δεν μπορεί να οδηγεί στην ίδια διαδρομή (ατέρμονος βρόχος).'
          }
        }
        return true
      },
    },
    {
      name: 'type',
      label: 'Είδος',
      type: 'select',
      required: true,
      defaultValue: '301',
      options: REDIRECT_TYPE_OPTIONS,
      admin: { position: 'sidebar' },
    },
    {
      name: 'automatic',
      label: 'Αυτόματη (από αλλαγή slug)',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar', readOnly: true },
    },
  ],
}
