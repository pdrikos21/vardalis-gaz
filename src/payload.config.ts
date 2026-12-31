/**
 * Κεντρική ρύθμιση του Payload CMS.
 *
 * Το Payload τρέχει ΜΕΣΑ στην εφαρμογή Next.js (ένα ενιαίο app, χωρίς
 * microservices). Εδώ δηλώνονται οι συλλογές, η βάση, ο editor και το admin.
 */
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { Inquiries } from './collections/Inquiries'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Projects } from './collections/Projects'
import { Redirects } from './collections/Redirects'
import { ServiceCategories } from './collections/ServiceCategories'
import { Services } from './collections/Services'
import { Suppliers } from './collections/Suppliers'
import { TeamMembers } from './collections/TeamMembers'
import { Testimonials } from './collections/Testimonials'
import { ErrorLogs } from './collections/ErrorLogs'
import { Users } from './collections/Users'
import { Visits } from './collections/Visits'
import { Contact } from './globals/Contact'
import { Legal } from './globals/Legal'
import { Savings } from './globals/Savings'
import { Navigation } from './globals/Navigation'
import { withContentCache } from './hooks/revalidateContent'
import { SiteSettings } from './globals/SiteSettings'
import { emailAdapter } from './lib/email'
import { env } from './lib/env'
import { LIVE_PREVIEW_BREAKPOINTS, livePreviewUrl } from './lib/live-preview'
import { PREVIEW_COLLECTIONS } from './lib/preview'
import { migrations } from './migrations'
import { seo } from './plugins/seo'
import { storage } from './plugins/storage'

// Ο φάκελος αυτού του αρχείου (το ESM δεν έχει __dirname).
const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    // Ποια συλλογή κάνει login στο /admin.
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    components: {
      // Στην αρχική του admin, πρώτο απ' όλα: τα νέα αιτήματα πελατών, από
      // κάτω οι επισκέψεις των τελευταίων 30 ημερών και (για τον
      // Διαχειριστή) τα σφάλματα του site.
      beforeDashboard: [
        '/components/admin/InquiriesDashboard#InquiriesDashboard',
        '/components/admin/VisitsDashboard#VisitsDashboard',
        '/components/admin/ErrorsDashboard#ErrorsDashboard',
      ],
    },
    meta: {
      // Κείμενο στον τίτλο της καρτέλας του browser, π.χ. "Dashboard | Vardalis Gaz CMS".
      titleSuffix: ' | Vardalis Gaz CMS',
    },
    // Live Preview: δίπλα στη φόρμα, η σελίδα όπως θα είναι (και με τα
    // πρόχειρα), που ανανεώνεται σε κάθε αποθήκευση. Σε κινητό, tablet ή desktop.
    livePreview: {
      url: livePreviewUrl,
      collections: [...PREVIEW_COLLECTIONS],
      breakpoints: LIVE_PREVIEW_BREAKPOINTS,
    },
  },

  // Οι συλλογές (πίνακες) του CMS, με τη σειρά που εμφανίζονται στο μενού
  // του admin. Οι ομάδες ("Περιεχόμενο", "Διαχείριση") ορίζονται σε κάθε συλλογή.
  // Πρώτα τα Αιτήματα πελατών: είναι ό,τι ανοίγει η εταιρεία κάθε μέρα.
  collections: [
    Inquiries,
    // Το περιεχόμενο του site: κάθε αποθήκευση ή διαγραφή ανανεώνει αμέσως
    // την cache των σελίδων που το δείχνουν (hooks/revalidateContent.ts).
    ...withContentCache([
      Pages,
      Services,
      ServiceCategories,
      Projects,
      Suppliers,
      Testimonials,
      TeamMembers,
      Media,
      Redirects,
    ]),
    Users,
    // Σφάλματα του site (μόνο για τον Διαχειριστή).
    ErrorLogs,
    // Κρυφή από το μενού: οι αριθμοί φαίνονται στο πλαίσιο "Επισκέψεις".
    Visits,
  ],

  // Globals: ρυθμίσεις που υπάρχουν μία φορά για όλο το site (ομάδα "Ρυθμίσεις").
  globals: [SiteSettings, Contact, Navigation, Legal, Savings],

  // Αποστολή email (SMTP από το .env). Χωρίς SMTP: τα email στην κονσόλα.
  email: emailAdapter(env),

  // Rich text editor (Lexical) για κείμενα σελίδων και περιγραφές έργων.
  editor: lexicalEditor(),

  // Επικυρωμένο από το src/lib/env: αν λείπει, η εφαρμογή δεν ξεκινά καν.
  secret: env.PAYLOAD_SECRET,

  // Αυτόματη παραγωγή τύπων TypeScript από τις συλλογές (pnpm generate:types).
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },

  // PostgreSQL.
  //  - Ανάπτυξη / tests: το Payload συγχρονίζει αυτόματα τους πίνακες (push).
  //  - Παραγωγή (NODE_ENV=production): ΚΑΘΟΛΟΥ push. Το σχήμα αλλάζει μόνο με
  //    migrations (src/migrations), που τρέχουν αυτόματα όταν ξεκινά ο server.
  //    Έτσι κάθε αλλαγή στη βάση είναι γραμμένη, ελεγμένη και επαναλήψιμη.
  db: postgresAdapter({
    pool: {
      connectionString: env.DATABASE_URL,
    },
    migrationDir: path.resolve(dirname, 'migrations'),
    // Το στατικό demo (pnpm demo, κύμα 9.10) διαβάζει τη βάση ΑΝΑΠΤΥΞΗΣ, που
    // φτιάχτηκε με push: εκεί δεν τρέχουν migrations (θα ζητούσαν επιβεβαίωση
    // και θα την άλλαζαν). Ο server του demo μόνο διαβάζει.
    prodMigrations: process.env.NEXT_PUBLIC_DEMO === '1' ? undefined : migrations,
  }),

  // Επεξεργασία εικόνων (resize, crop, μετατροπή μορφής) στα uploads.
  sharp,

  // Μέγιστο μέγεθος αρχείου ανά ανέβασμα: 15 MB. Προστατεύει τον server
  // από τεράστια αρχεία (κατά λάθος ή κακόβουλα) που θα γέμιζαν μνήμη/δίσκο.
  upload: {
    limits: {
      fileSize: 15 * 1024 * 1024,
    },
  },

  // Plugins: SEO ανά σελίδα και αποθήκευση στο Cloudflare R2 (βλ. src/plugins).
  plugins: [seo, storage],
})
