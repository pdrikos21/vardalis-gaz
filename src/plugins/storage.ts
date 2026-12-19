/**
 * Αποθήκευση των πολυμέσων στο Cloudflare R2 (επίσημο plugin S3 του Payload).
 *
 * Ενεργό ΜΟΝΟ όταν υπάρχουν και τα 4 κλειδιά R2 στο περιβάλλον (.env ή
 * ρυθμίσεις του server). Αλλιώς οι εικόνες μένουν στον φάκελο "media",
 * όπως στην ανάπτυξη και στα tests.
 *
 * Τα αρχεία σερβίρονται μέσα από το Payload (/api/media/file/...), οπότε
 * ισχύουν οι ίδιοι κανόνες πρόσβασης με τον τοπικό δίσκο.
 */
import { s3Storage } from '@payloadcms/storage-s3'

import { env } from '../lib/env'
import { r2Settings } from '../lib/storage'

const r2 = r2Settings(env)

export const storage = s3Storage({
  enabled: r2 !== null,
  // Τα πεδία του plugin (π.χ. "prefix") μπαίνουν στη βάση ΠΑΝΤΑ, ενεργό ή όχι.
  // Έτσι το σχήμα είναι ίδιο με και χωρίς R2, και οι migrations ισχύουν και
  // στα δύο (αλλιώς η ενεργοποίηση του R2 στην παραγωγή θα χρειαζόταν νέα).
  alwaysInsertFields: true,
  collections: {
    // Τα αρχεία μπαίνουν σε υποφάκελο "media/" του bucket.
    media: { prefix: 'media' },
  },
  bucket: r2?.bucket ?? '',
  config: {
    endpoint: r2?.endpoint,
    // Το R2 δεν έχει περιοχές όπως το AWS: η τιμή "auto" είναι η σωστή.
    region: 'auto',
    credentials: {
      accessKeyId: r2?.accessKeyId ?? '',
      secretAccessKey: r2?.secretAccessKey ?? '',
    },
    // Διευθύνσεις τύπου endpoint/bucket/αρχείο (το R2 τις υποστηρίζει πάντα).
    forcePathStyle: true,
  },
})
