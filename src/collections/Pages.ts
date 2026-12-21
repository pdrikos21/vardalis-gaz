import type { CollectionConfig } from 'payload'

import { authenticated } from '../access/authenticated'
import { publishedOrAuthenticated } from '../access/publishedOrAuthenticated'
import { PAGE_BLOCKS } from '../blocks'
import { slugField } from '../fields/slug'
import { redirectOnSlugChange, rememberPublishedSlug } from '../hooks/redirectOnSlugChange'
import { RESERVED_PAGE_SLUGS } from '../lib/routes'

/**
 * Σελίδες του Page Builder (π.χ. αρχική, "Η εταιρεία"). Κάθε σελίδα
 * στήνεται από έτοιμα blocks (Hero, Κείμενο, Αριθμοί κ.λπ.), που
 * προστίθενται, αφαιρούνται και αλλάζουν σειρά με drag-and-drop.
 *
 * Διεύθυνση: στη ρίζα του site (/etaireia). Ποια σελίδα είναι η αρχική
 * ορίζεται στις Ρυθμίσεις site.
 */
export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: {
    singular: 'Σελίδα',
    plural: 'Σελίδες',
  },
  admin: {
    group: 'Περιεχόμενο',
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', '_status', 'updatedAt'],
  },
  access: {
    read: publishedOrAuthenticated,
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  // Πρόχειρα και ιστορικό, όπως στις υπηρεσίες: τίποτα δεν φαίνεται στο site
  // πριν το "Publish", και κάθε προηγούμενη έκδοση μπορεί να επανέλθει.
  versions: {
    drafts: { autosave: { interval: 2000 } },
    maxPerDoc: 25,
  },
  hooks: {
    beforeChange: [rememberPublishedSlug],
    afterChange: [redirectOnSlugChange],
  },
  fields: [
    {
      name: 'title',
      label: 'Τίτλος σελίδας',
      type: 'text',
      required: true,
      admin: {
        description:
          'Για το μενού, τη διαδρομή πλοήγησης και τη Google. Ο μεγάλος τίτλος της σελίδας είναι στο Hero.',
      },
    },
    slugField('title', { reserved: RESERVED_PAGE_SLUGS }),
    {
      name: 'layout',
      label: 'Ενότητες σελίδας',
      type: 'blocks',
      required: true,
      minRows: 1,
      maxRows: 20,
      blocks: PAGE_BLOCKS,
      admin: {
        initCollapsed: true,
        description: 'Πρόσθεσε ενότητες και άλλαξε τη σειρά τους με μεταφορά (drag-and-drop).',
      },
    },
  ],
}
