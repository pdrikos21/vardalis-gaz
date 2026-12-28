/**
 * Οι ανακατευθύνσεις από το παλιό site (κύμα 8.2), στη συλλογή
 * "Ανακατευθύνσεις" του CMS. Τις φτιάχνει το "pnpm legacy:import", μετά το
 * περιεχόμενο.
 *
 * Κάθε παλιό URL (και τα ελληνικά, με ή χωρίς τελική κάθετο) οδηγεί με 301
 * (μόνιμη) στη νέα του θέση, ώστε τα παλιά links και η Google να μη βρίσκουν
 * σελίδα 404 και το site να κρατήσει τη θέση του στις αναζητήσεις.
 *
 * Όταν ο προορισμός είναι υπηρεσία, σελίδα ή έργο, η ανακατεύθυνση δείχνει
 * στο ίδιο το ΕΓΓΡΑΦΟ (όχι σε γραμμένη διεύθυνση): αν αλλάξει το slug του,
 * ακολουθεί αυτόματα. Όσο το έγγραφο είναι πρόχειρο, το παλιό URL δείχνει
 * 404 (το site δεν οδηγεί ποτέ σε αδημοσίευτη σελίδα). Μετά το "Publish"
 * δουλεύει αμέσως.
 *
 * Ό,τι υπάρχει ήδη (ίδιο "Από") δεν αλλάζει: ξανατρέχει με ασφάλεια, και
 * όποια ανακατεύθυνση άλλαξε κάποιος με το χέρι στο admin μένει ως έχει.
 */
import type { Payload } from 'payload'

import { legacyRedirects, type LegacyRedirect } from '../../src/lib/legacy/map'

export interface RedirectsReport {
  created: string[]
  existing: string[]
  /** Προορισμοί που δεν βρέθηκαν ως έγγραφα (μπήκαν ως γραμμένη διεύθυνση). */
  notes: string[]
}

export async function importLegacyRedirects({
  payload,
  redirects = legacyRedirects(),
  log = () => {},
}: {
  payload: Payload
  redirects?: LegacyRedirect[]
  log?: (line: string) => void
}): Promise<RedirectsReport> {
  const report: RedirectsReport = { created: [], existing: [], notes: [] }
  for (const redirect of redirects) {
    const found = await payload.find({
      collection: 'redirects',
      where: { from: { equals: redirect.from } },
      limit: 1,
      overrideAccess: true,
    })
    if (found.docs[0]) {
      report.existing.push(redirect.from)
      continue
    }

    // Το έγγραφο του προορισμού (και ως πρόχειρο).
    let target: number | undefined
    if (redirect.reference) {
      const { relationTo, slug } = redirect.reference
      const docs = await payload.find({
        collection: relationTo,
        where: { slug: { equals: slug } },
        limit: 1,
        draft: true,
        overrideAccess: true,
      })
      target = docs.docs[0]?.id
      if (!target) {
        report.notes.push(
          `${redirect.from}: δεν βρέθηκε το έγγραφο, μπήκε η διεύθυνση ${redirect.to}`,
        )
      }
    }

    await payload.create({
      collection: 'redirects',
      data: {
        from: redirect.from,
        to:
          target && redirect.reference
            ? {
                type: 'reference',
                reference: { relationTo: redirect.reference.relationTo, value: target },
              }
            : { type: 'custom', url: redirect.to },
        type: '301',
      },
      overrideAccess: true,
    })
    report.created.push(`${redirect.from} -> ${redirect.to}`)
    log(`[ΝΕΟ] Ανακατεύθυνση: ${redirect.from} -> ${redirect.to}`)
  }
  return report
}
