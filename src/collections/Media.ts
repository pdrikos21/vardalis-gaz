import type { CollectionBeforeChangeHook, CollectionConfig } from 'payload'
import sharp from 'sharp'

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
 *  5. Κύμα 9.14: πλάτη 480 (κινητό), 1200 (gallery), 1600 (desktop), 1920
 *     (hero) και 2560 (lightbox) σε WebP, για το lightbox και το στατικό
 *     demo, και μια μικροσκοπική θολή εκδοχή (blurDataURL, ~300 bytes) που
 *     φαίνεται αμέσως, όσο φορτώνει η φωτογραφία.
 *
 * Τα responsive μεγέθη για κάθε οθόνη σε AVIF/WebP τα φτιάχνει το Next.js
 * (<Image>) από το αρχικό, βλ. next.config.ts.
 *
 * Η αποθήκευση στο Cloudflare R2 (CDN) έρχεται σε επόμενο βήμα του Κύματος 2.
 */
/**
 * Η θολή προεπισκόπηση: η εικόνα σε 16 px, ως data URL. Φτιάχνεται μόνο όταν
 * ανεβαίνει νέο αρχείο (όχι σε κάθε αλλαγή του alt).
 */
export const addBlurPlaceholder: CollectionBeforeChangeHook = async ({ data, req }) => {
  const file = req.file
  if (!file?.data || !file.mimetype?.startsWith('image/')) return data
  try {
    const tiny = await sharp(file.data)
      .rotate()
      .resize(16, 16, { fit: 'inside' })
      .webp({ quality: 45 })
      .toBuffer()
    return { ...data, blurDataURL: `data:image/webp;base64,${tiny.toString('base64')}` }
  } catch {
    // Μια εικόνα που δεν διαβάζεται: απλώς χωρίς θολή προεπισκόπηση.
    return data
  }
}

/** Τα πλάτη χωρίς κόψιμο (κρατούν την αναλογία της φωτογραφίας). */
const WIDTHS = [
  ['small', 480],
  ['medium', 1200],
  ['large', 1600],
  ['hero', 1920],
  ['fullscreen', 2560],
] as const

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
  hooks: {
    beforeChange: [addBlurPlaceholder],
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
      ...WIDTHS.map(([name, width]) => ({
        name,
        width,
        withoutEnlargement: true,
        formatOptions: { format: 'webp' as const, options: { quality: 80 } },
      })),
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
    {
      // Η θολή προεπισκόπηση (φτιάχνεται αυτόματα, κύμα 9.14).
      name: 'blurDataURL',
      type: 'text',
      admin: { hidden: true },
    },
  ],
}
