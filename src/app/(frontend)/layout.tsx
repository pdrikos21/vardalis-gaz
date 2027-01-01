import type { Metadata, Viewport } from 'next'
import React from 'react'

import { DemoBar } from '@/components/site/DemoBar'
import { PreviewBar } from '@/components/site/PreviewBar'
import { SiteFooter } from '@/components/site/SiteFooter'
import { ErrorReporter } from '@/components/site/ErrorReporter'
import { SiteHeader } from '@/components/site/SiteHeader'
import { VisitTracker } from '@/components/site/VisitTracker'
import { assetUrl } from '@/lib/asset-url'
import { colors } from '@/design/tokens'
import { IS_DEMO } from '@/lib/demo'
import { getPreviewUser } from '@/lib/draft'
import { env } from '@/lib/env'
import { getSiteChrome } from '@/lib/get-site-chrome'
import { jsonLdScript, localBusinessJsonLd } from '@/lib/structured-data'

import { commissionerGreek, commissionerLatin } from './fonts'
import './styles.css'

/**
 * Τα βασικά metadata όλων των σελίδων, από τις Ρυθμίσεις site του CMS:
 *  - metadataBase: οι σχετικές διευθύνσεις (canonical, εικόνες κοινοποίησης)
 *    γίνονται πλήρεις με το SITE_URL.
 *  - Τίτλος: "Σελίδα | Vardalis Gaz" (η κατάληξη από το CMS). Κάθε σελίδα
 *    με δικό της SEO (lib/metadata.ts) ορίζει τον πλήρη τίτλο της.
 *  - Μέχρι το τελικό site (ALLOW_INDEXING=true) κάθε σελίδα έχει "noindex".
 */
export async function generateMetadata(): Promise<Metadata> {
  const chrome = await getSiteChrome()
  const description =
    chrome.seo.defaultDescription ??
    'Vardalis Gaz: εγκαταστάσεις φυσικού αερίου, θέρμανσης και υδραυλικών.'
  const image = chrome.seo.ogImage

  return {
    metadataBase: new URL(env.SITE_URL),
    title: {
      default: chrome.tagline ? `${chrome.siteName} | ${chrome.tagline}` : chrome.siteName,
      template: `%s${chrome.seo.titleSuffix}`,
    },
    description,
    openGraph: {
      type: 'website',
      locale: 'el_GR',
      siteName: chrome.siteName,
      description,
      // Χωρίς εικόνα από το CMS: η εικόνα κοινοποίησης με το λογότυπο (κύμα 9.14).
      images: image
        ? [{ url: image.url, width: image.width, height: image.height, alt: image.alt }]
        : [
            {
              url: assetUrl('/brand/social-preview.webp'),
              width: 1200,
              height: 630,
              alt: chrome.siteName,
            },
          ],
    },
    ...(env.ALLOW_INDEXING ? {} : { robots: { index: false, follow: false } }),
  }
}

/**
 * Ρυθμίσεις viewport για κινητά (mobile-first) και χρώμα της μπάρας
 * του browser στο κινητό (η "Νύχτα" της παλέτας).
 */
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: colors.night,
}

/**
 * Το κοινό "κέλυφος" όλων των δημόσιων σελίδων.
 * - lang="el": σωστή προφορά από αναγνώστες οθόνης και σωστό SEO για ελληνικά.
 * - Οι κλάσεις των γραμματοσειρών ορίζουν τις μεταβλητές --font-commissioner-*.
 * - Header και footer από το CMS (μενού, τηλέφωνα, ωράριο, στοιχεία εταιρείας).
 * - Δομημένα δεδομένα schema.org για τη Google (lib/structured-data.ts).
 * - "Μετάβαση στο περιεχόμενο": ο πρώτος σύνδεσμος της σελίδας, ορατός μόνο
 *   όταν πάρει focus με το Tab. Όποιος πλοηγείται με πληκτρολόγιο προσπερνά
 *   το μενού με ένα πάτημα (WCAG 2.4.1).
 * - Σε προεπισκόπηση (συνδεδεμένος συντάκτης, από το Live Preview): η μπάρα
 *   "Προεπισκόπηση" και η αυτόματη ανανέωση σε κάθε αποθήκευση.
 * - Μετρήσεις επισκεψιμότητας χωρίς cookies (VisitTracker, κύμα 6.2).
 * - Αναφορά σφαλμάτων του browser στο admin (ErrorReporter, κύμα 7.3).
 * - Στο στατικό demo (lib/demo.ts): η μπάρα "Demo" στην κορυφή, και χωρίς
 *   μετρήσεις ή αναφορά σφαλμάτων (δεν υπάρχει server να τις δεχτεί).
 */
export default async function FrontendLayout({ children }: { children: React.ReactNode }) {
  const [chrome, previewUser] = await Promise.all([getSiteChrome(), getPreviewUser()])

  return (
    <html lang="el" className={`${commissionerLatin.variable} ${commissionerGreek.variable}`}>
      <body>
        {IS_DEMO ? <DemoBar /> : null}
        <a
          href="#main"
          className="sr-only rounded-control bg-white px-4 py-3 font-semibold shadow-float focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
        >
          Μετάβαση στο περιεχόμενο
        </a>
        <SiteHeader chrome={chrome} />
        {/* tabIndex -1: ο σύνδεσμος παράκαμψης μεταφέρει εδώ και το focus. */}
        <main id="main" tabIndex={-1} className="focus:outline-none">
          {children}
        </main>
        <SiteFooter chrome={chrome} />
        {previewUser ? <PreviewBar /> : null}
        {IS_DEMO ? null : <VisitTracker />}
        {IS_DEMO ? null : <ErrorReporter />}
        <script
          type="application/ld+json"
          // Ασφαλές: το jsonLdScript "απενεργοποιεί" κάθε "<" του κειμένου.
          dangerouslySetInnerHTML={{
            __html: jsonLdScript(localBusinessJsonLd(chrome, env.SITE_URL)),
          }}
        />
      </body>
    </html>
  )
}
