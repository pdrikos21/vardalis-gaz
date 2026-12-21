import type { GlobalConfig } from 'payload'

import { anyone } from '../access/anyone'
import { isAdmin } from '../access/isAdmin'
import { revalidateSiteChrome } from '../hooks/revalidateSiteChrome'
import { textCheck } from '../fields/validation'
import { isValidHref } from '../lib/validators'

/**
 * Γενικές ρυθμίσεις του site: όνομα, λογότυπα, προεπιλογές SEO και μπάρα
 * ανακοινώσεων. Υπάρχουν μία φορά (global), όχι ως λίστα εγγράφων.
 * Τις αλλάζει μόνο ο Διαχειριστής, γιατί επηρεάζουν όλο το site.
 */
export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Ρυθμίσεις site',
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
          label: 'Γενικά',
          fields: [
            {
              name: 'siteName',
              label: 'Όνομα site',
              type: 'text',
              required: true,
              defaultValue: 'Vardalis Gaz',
            },
            {
              name: 'tagline',
              label: 'Σύνθημα',
              type: 'text',
              defaultValue: 'Energy solutions',
            },
            {
              name: 'homePage',
              label: 'Αρχική σελίδα',
              type: 'relationship',
              relationTo: 'pages',
              // Μόνο το id: η σελίδα διαβάζεται ξεχωριστά, ώστε η cache του
              // header/footer να μην κουβαλά όλο το περιεχόμενό της.
              maxDepth: 0,
              admin: {
                description:
                  'Η σελίδα του Page Builder που εμφανίζεται στο "/". Μέχρι να οριστεί (και να δημοσιευτεί), το site δείχνει "υπό κατασκευή".',
              },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'logo',
                  label: 'Λογότυπο (για ανοιχτό φόντο)',
                  type: 'upload',
                  relationTo: 'media',
                },
                {
                  name: 'logoOnDark',
                  label: 'Λογότυπο (για σκούρο φόντο)',
                  type: 'upload',
                  relationTo: 'media',
                },
              ],
            },
          ],
        },
        {
          label: 'SEO',
          name: 'seo',
          fields: [
            {
              name: 'titleSuffix',
              label: 'Κατάληξη τίτλων',
              type: 'text',
              defaultValue: ' | Vardalis Gaz',
              admin: {
                description:
                  'Μπαίνει μετά τον τίτλο κάθε σελίδας, π.χ. "Υπηρεσίες | Vardalis Gaz".',
              },
            },
            {
              name: 'defaultDescription',
              label: 'Προεπιλεγμένη περιγραφή',
              type: 'textarea',
              maxLength: 160,
              admin: {
                description:
                  'Για σελίδες χωρίς δική τους περιγραφή. Έως 160 χαρακτήρες (τόσους δείχνει η Google).',
              },
            },
            {
              name: 'ogImage',
              label: 'Εικόνα κοινοποίησης',
              type: 'upload',
              relationTo: 'media',
              admin: {
                description: 'Εμφανίζεται όταν κάποιος μοιράζεται το site σε Facebook, Viber κ.λπ.',
              },
            },
          ],
        },
        {
          label: 'Ανακοίνωση',
          name: 'announcement',
          description: 'Λεπτή μπάρα στην κορυφή όλων των σελίδων, π.χ. για προσφορές ή αργίες.',
          fields: [
            {
              name: 'enabled',
              label: 'Εμφάνιση',
              type: 'checkbox',
              defaultValue: false,
            },
            {
              name: 'text',
              label: 'Κείμενο',
              type: 'text',
              maxLength: 120,
              validate: (
                value: unknown,
                { siblingData }: { siblingData: { enabled?: boolean } },
              ) => (!siblingData?.enabled || value ? true : 'Γράψε το κείμενο της ανακοίνωσης.'),
            },
            {
              name: 'url',
              label: 'Link (προαιρετικό)',
              type: 'text',
              validate: textCheck(
                isValidHref,
                'Μη έγκυρη διεύθυνση, π.χ. /prosfores ή https://...',
              ),
            },
          ],
        },
      ],
    },
  ],
}
