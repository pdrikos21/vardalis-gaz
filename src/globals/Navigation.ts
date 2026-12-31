import type { GlobalConfig } from 'payload'

import { anyone } from '../access/anyone'
import { isAdmin } from '../access/isAdmin'
import { revalidateSiteChrome } from '../hooks/revalidateSiteChrome'
import { linkFields } from '../fields/link'

/**
 * Μενού του site: κύριο μενού (με ένα επίπεδο υπομενού), στήλες του footer
 * και το κουμπί δράσης στο header (π.χ. "Ζητήστε προσφορά").
 * Τα όρια (maxRows) κρατούν το μενού ευανάγνωστο, και στο κινητό.
 */
export const Navigation: GlobalConfig = {
  slug: 'navigation',
  label: 'Μενού',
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
          label: 'Κύριο μενού',
          fields: [
            {
              name: 'header',
              label: 'Επιλογές μενού',
              type: 'array',
              maxRows: 7,
              labels: { singular: 'Επιλογή', plural: 'Επιλογές' },
              admin: {
                initCollapsed: true,
                description:
                  'Ιδανικά έως 4 επιλογές (π.χ. Υπηρεσίες, Έργα, Η εταιρεία, Επικοινωνία). Με περισσότερες, το πλήρες μενού εμφανίζεται μόνο σε οθόνες από 1280 px και το τηλέφωνο από 1536 px. Ο οδηγός και η εξοικονόμηση ταιριάζουν στο υπομενού των Υπηρεσιών.',
              },
              fields: [
                ...linkFields(),
                {
                  name: 'children',
                  label: 'Υπομενού',
                  type: 'array',
                  maxRows: 12,
                  labels: { singular: 'Υποεπιλογή', plural: 'Υποεπιλογές' },
                  admin: { initCollapsed: true },
                  fields: linkFields(),
                },
              ],
            },
            {
              name: 'cta',
              label: 'Κουμπί δράσης',
              type: 'group',
              admin: { description: 'Τονισμένο κουμπί δεξιά στο header.' },
              fields: [
                {
                  name: 'enabled',
                  label: 'Εμφάνιση',
                  type: 'checkbox',
                  defaultValue: true,
                },
                ...linkFields(),
              ],
            },
          ],
        },
        {
          label: 'Footer',
          fields: [
            {
              name: 'footerColumns',
              label: 'Στήλες footer',
              type: 'array',
              maxRows: 4,
              labels: { singular: 'Στήλη', plural: 'Στήλες' },
              fields: [
                { name: 'title', label: 'Τίτλος στήλης', type: 'text', required: true },
                {
                  name: 'links',
                  label: 'Links',
                  type: 'array',
                  maxRows: 10,
                  labels: { singular: 'Link', plural: 'Links' },
                  fields: linkFields(),
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}
