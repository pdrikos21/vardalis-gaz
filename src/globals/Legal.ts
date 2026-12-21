import type { Field, GlobalConfig, Tab } from 'payload'

import { anyone } from '../access/anyone'
import { isAdmin } from '../access/isAdmin'
import { revalidateLegal } from '../hooks/revalidateContent'
import { LEGAL_DEFAULT_UPDATED, LEGAL_DOCS, LEGAL_PLACEHOLDERS, type LegalKind } from '../lib/legal'
import { DEFAULT_PRIVACY, DEFAULT_TERMS } from '../lib/legal-texts'

const DEFAULTS: Record<LegalKind, object> = { privacy: DEFAULT_PRIVACY, terms: DEFAULT_TERMS }

/** Η λίστα των {θέσεων} για την περιγραφή του πεδίου στο CMS. */
const PLACEHOLDER_HELP = Object.entries(LEGAL_PLACEHOLDERS)
  .map(([name, meaning]) => `{${name}}: ${meaning}`)
  .join(', ')

/** Μία καρτέλα: το κείμενο και η ημερομηνία "Τελευταία ενημέρωση". */
function legalTab(kind: LegalKind): Tab {
  const fields: Field[] = [
    {
      name: 'content',
      label: 'Κείμενο',
      type: 'richText',
      admin: {
        description: `Συμπληρώνονται αυτόματα: ${PLACEHOLDER_HELP}.`,
      },
      hooks: {
        // Όσο η εταιρεία δεν έχει γράψει δικό της κείμενο, ο editor και το
        // site δείχνουν το έτοιμο (lib/legal-texts.ts). Με την πρώτη
        // αποθήκευση γίνεται δικό της. Δεν μπαίνει ως προεπιλογή της βάσης:
        // μια διόρθωση του έτοιμου κειμένου δεν χρειάζεται migration.
        afterRead: [({ value }) => value ?? DEFAULTS[kind]],
      },
    },
    {
      name: 'updatedOn',
      label: 'Τελευταία ενημέρωση',
      type: 'date',
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayOnly', displayFormat: 'dd/MM/yyyy' },
        description: 'Αλλάξτε την όταν αλλάζει ουσιαστικά το κείμενο. Φαίνεται στη σελίδα.',
      },
      hooks: { afterRead: [({ value }) => value ?? LEGAL_DEFAULT_UPDATED] },
    },
  ]
  return { name: kind, label: LEGAL_DOCS[kind].title, fields }
}

/**
 * "Νομικά κείμενα" (κύμα 6.3): η Πολιτική απορρήτου και οι Όροι χρήσης,
 * στις σελίδες /politiki-aporritou και /oroi-xrisis.
 * Τα αλλάζει μόνο ο Διαχειριστής (είναι νομικές δεσμεύσεις της εταιρείας).
 */
export const Legal: GlobalConfig = {
  slug: 'legal',
  label: 'Νομικά κείμενα',
  admin: {
    group: 'Ρυθμίσεις',
    description:
      'Έτοιμο πρότυπο κείμενο για το site. Πριν από το ανέβασμα online, ελέγξτε το με τον νομικό ή τον λογιστή σας.',
  },
  access: {
    read: anyone,
    update: isAdmin,
  },
  // Κάθε αλλαγή φαίνεται αμέσως στις δύο σελίδες (cache, κύμα 7.1).
  hooks: { afterChange: [revalidateLegal] },
  fields: [{ type: 'tabs', tabs: [legalTab('privacy'), legalTab('terms')] }],
}
