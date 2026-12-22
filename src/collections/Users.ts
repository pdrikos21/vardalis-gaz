import type { CollectionConfig } from 'payload'

import { isAdmin } from '../access/isAdmin'
import { isAdminFieldLevel } from '../access/isAdminFieldLevel'
import { isAdminOrSelf } from '../access/isAdminOrSelf'
import { enforcePasswordPolicy } from '../hooks/passwordPolicy'
import { preventLastAdminDelete, protectUserRoles } from '../hooks/userRoles'
import { DEFAULT_ROLE, ROLE_OPTIONS } from '../lib/roles'

/**
 * Χρήστες του CMS (όσοι μπαίνουν στο /admin).
 *
 * Με το `auth` το Payload προσθέτει αυτόματα email, κωδικό (hashed),
 * login/logout και reset κωδικού. Προστασία του login (κύμα 7.3):
 *  - μετά από 5 λάθος κωδικούς ο λογαριασμός κλειδώνει για 15 λεπτά (κανείς
 *    δεν "μαντεύει" κωδικούς). Το μήνυμα για άγνωστο email και για λάθος
 *    κωδικό είναι το ίδιο: δεν αποκαλύπτει ποια email υπάρχουν,
 *  - ισχυρός κωδικός σε κάθε νέο χρήστη και αλλαγή κωδικού (lib/password-policy.ts),
 *  - το cookie της σύνδεσης: μόνο από το δικό μας site (SameSite), μόνο σε
 *    HTTPS όταν το site είναι σε HTTPS, ποτέ προσβάσιμο από JavaScript.
 *
 * Δικαιώματα:
 *  - Διαχειριστής: βλέπει, φτιάχνει, αλλάζει και διαγράφει όλους τους χρήστες.
 *  - Συντάκτης   : βλέπει και αλλάζει ΜΟΝΟ το δικό του προφίλ (όχι τον ρόλο του).
 *  - Χωρίς σύνδεση: τίποτα. Ο πρώτος χρήστης φτιάχνεται από τη σελίδα
 *    "create first user", που το Payload επιτρέπει μόνο όσο η συλλογή είναι άδεια.
 */
export const Users: CollectionConfig = {
  slug: 'users',
  labels: {
    singular: 'Χρήστης',
    plural: 'Χρήστες',
  },
  admin: {
    group: 'Διαχείριση',
    useAsTitle: 'email',
    defaultColumns: ['name', 'email', 'role', 'updatedAt'],
  },
  auth: {
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    // Η σύνδεση λήγει μετά από 8 ώρες (μια εργάσιμη ημέρα).
    tokenExpiration: 8 * 60 * 60,
    cookies: {
      sameSite: 'Lax',
      secure: process.env.SITE_URL?.startsWith('https://') ?? false,
    },
  },
  access: {
    // Στο admin panel μπαίνει κάθε συνδεδεμένος χρήστης (και οι δύο ρόλοι).
    admin: ({ req: { user } }) => Boolean(user),
    read: isAdminOrSelf,
    create: isAdmin,
    update: isAdminOrSelf,
    delete: isAdmin,
  },
  hooks: {
    beforeValidate: [enforcePasswordPolicy],
    beforeChange: [protectUserRoles],
    beforeDelete: [preventLastAdminDelete],
  },
  fields: [
    // Το email (και ο κωδικός) προστίθενται αυτόματα από το auth.
    {
      name: 'name',
      label: 'Ονοματεπώνυμο',
      type: 'text',
    },
    {
      name: 'role',
      label: 'Ρόλος',
      type: 'select',
      options: ROLE_OPTIONS,
      defaultValue: DEFAULT_ROLE,
      // Ο ρόλος μπαίνει και στο login token, ώστε οι έλεγχοι πρόσβασης
      // να μη χρειάζονται επιπλέον ερώτημα στη βάση σε κάθε αίτημα.
      saveToJWT: true,
      // Μόνο ο διαχειριστής ορίζει ή αλλάζει ρόλους.
      access: {
        create: isAdminFieldLevel,
        update: isAdminFieldLevel,
      },
      admin: {
        description:
          'Διαχειριστής: όλα, μαζί με χρήστες και ρυθμίσεις. Συντάκτης: μόνο περιεχόμενο.',
      },
    },
  ],
}
