/**
 * Κάνει διαχειριστή έναν υπάρχοντα χρήστη, απευθείας από τη γραμμή εντολών.
 *
 * Χρήσιμο όταν:
 *  - προστέθηκαν οι ρόλοι σε βάση που είχε ήδη χρήστες (χωρίς ρόλο),
 *  - χάθηκε η πρόσβαση στο admin (π.χ. ο μόνος διαχειριστής έγινε συντάκτης).
 *
 * Χρήση:  pnpm user:make-admin someone@example.com
 *
 * Τρέχει με το "payload run", άρα με τις ίδιες ρυθμίσεις (.env, βάση) που
 * χρησιμοποιεί και η εφαρμογή. Δεν περνά από τους κανόνες πρόσβασης
 * (overrideAccess), γιατί όποιος τρέχει εντολές στον server έχει ήδη τον έλεγχο.
 */
import config from '@payload-config'
import { getPayload } from 'payload'

const email = process.argv[2]?.trim().toLowerCase()

if (!email) {
  console.error('Χρήση: pnpm user:make-admin <email>')
  process.exit(1)
}

const payload = await getPayload({ config })

const { docs } = await payload.find({
  collection: 'users',
  where: { email: { equals: email } },
  limit: 1,
  overrideAccess: true,
})

if (docs.length === 0) {
  console.error(`Δεν βρέθηκε χρήστης με email ${email}`)
  process.exit(1)
}

await payload.update({
  collection: 'users',
  id: docs[0].id,
  data: { role: 'admin' },
  overrideAccess: true,
})

console.log(`Ο χρήστης ${email} είναι πλέον Διαχειριστής.`)
process.exit(0)
