import type { CollectionConfig } from 'payload'

import { anyone } from '../access/anyone'
import { authenticated } from '../access/authenticated'

/**
 * Βιβλιοθήκη πολυμέσων (φωτογραφίες έργων, λογότυπα προμηθευτών κ.λπ.).
 *
 * Δικαιώματα:
 *  - Ανάγνωση: δημόσια, γιατί οι εικόνες εμφανίζονται στο website.
 *  - Ανέβασμα, αλλαγή, διαγραφή: κάθε συνδεδεμένος χρήστης (Διαχειριστής ή Συντάκτης).
 *
 * Επεξεργασία κάθε εικόνας κατά το ανέβασμα (με τη βιβλιοθήκη sharp):
 *  1. Αυτόματη περιστροφή με βάση τα EXIF (φωτογραφίες κινητού "όρθιες").
 *  2. Μέγιστο μέγεθος 2560 px: μια φωτογραφία κινητού 12 MP (4000 px, 5+ MB)
 *     μικραίνει χωρίς ορατή διαφορά στην οθόνη.
 *  3. Αφαίρεση ΟΛΩΝ των metadata (EXIF): οι φωτογραφίες κινητού περιέχουν
 *     GPS, δηλαδή τη διεύθυνση του πελάτη όπου έγινε το έργο. Δεν πρέπει
 *     να φτάνουν δημόσια στο website.
 *  4. Έτοιμα κομμένα μεγέθη (thumbnail, κάρτα, social) γύρω από το focal point.
 *
 * Τα responsive μεγέθη για κάθε οθόνη σε AVIF/WebP τα φτιάχνει το Next.js
 * (<Image>) από το αρχικό, βλ. next.config.ts.
 *
 * Η αποθήκευση στο Cloudflare R2 (CDN) έρχεται σε επόμενο βήμα του Κύματος 2.
 */
export const Media: CollectionConfig = {
  slug: 'media',
  labels: {
    singular: 'Αρχείο πολυμέσων',
    plural: 'Πολυμέσα',
  },
  admin: {
    group: 'Περιεχόμενο',
    defaultColumns: ['filename', 'alt', 'width', 'height', 'updatedAt'],
  },
  access: {
    read: anyone,
    create: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  upload: {
    // ΜΟΝΟ εικόνες raster. Το SVG αποκλείεται σκόπιμα: είναι κώδικας (XML)
    // και μπορεί να κρύβει JavaScript (κίνδυνος XSS). Τα λογότυπα ανεβαίνουν
    // ως PNG ή WebP με διαφανές φόντο.
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif'],

    // Μέγιστο μέγεθος του αρχικού: χωράει σε 2560x2560, κρατά τις αναλογίες
    // (fit: inside) και δεν μεγαλώνει ποτέ μικρότερες εικόνες.
    resizeOptions: {
      width: 2560,
      height: 2560,
      fit: 'inside',
      withoutEnlargement: true,
    },

    // Στο admin: επιλογή του "σημαντικού σημείου" της φωτογραφίας (focal
    // point) και χειροκίνητο κόψιμο (crop). Τα κομμένα μεγέθη παρακάτω
    // κόβονται γύρω από αυτό το σημείο, ώστε να μη χάνεται το θέμα.
    focalPoint: true,
    crop: true,

    // Η μικρογραφία που δείχνει το admin στις λίστες.
    adminThumbnail: 'thumbnail',

    imageSizes: [
      {
        // Μικρογραφία: λίστες του admin, μικρά previews (4:3).
        name: 'thumbnail',
        width: 400,
        height: 300,
        formatOptions: { format: 'webp', options: { quality: 80 } },
      },
      {
        // Κάρτα: πλέγματα έργων και υπηρεσιών (4:3).
        name: 'card',
        width: 800,
        height: 600,
        formatOptions: { format: 'webp', options: { quality: 80 } },
      },
      {
        // Social: η εικόνα που εμφανίζεται όταν κάποιος μοιράζεται ένα link
        // σε Facebook, Viber, LinkedIn (Open Graph, 1200x630). Σε JPEG, γιατί
        // δεν διαβάζουν όλα τα δίκτυα WebP.
        name: 'og',
        width: 1200,
        height: 630,
        formatOptions: { format: 'jpeg', options: { quality: 85 } },
      },
    ],
  },
  fields: [
    {
      // Εναλλακτικό κείμενο: το διαβάζουν οι αναγνώστες οθόνης και οι μηχανές
      // αναζήτησης. Υποχρεωτικό για accessibility (WCAG) και SEO.
      name: 'alt',
      label: 'Εναλλακτικό κείμενο (alt)',
      type: 'text',
      required: true,
      admin: {
        description:
          'Περιγραφή της εικόνας με λίγα λόγια, π.χ. "Εγκατάσταση λέβητα φυσικού αερίου σε διαμέρισμα".',
      },
    },
    {
      // Προαιρετική λεζάντα που εμφανίζεται κάτω από την εικόνα (π.χ. σε gallery).
      name: 'caption',
      label: 'Λεζάντα',
      type: 'text',
    },
  ],
}
