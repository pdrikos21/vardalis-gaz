import type { Metadata, Viewport } from 'next'
import React from 'react'

import { colors } from '@/design/tokens'

import { commissionerGreek, commissionerLatin } from './fonts'
import './styles.css'

/**
 * Βασικά metadata του δημόσιου website.
 * Πλήρες SEO ανά σελίδα (από το CMS) έρχεται με τις σελίδες, στο βήμα 3.5.
 */
export const metadata: Metadata = {
  title: 'Vardalis Gaz | Energy solutions',
  description:
    'Vardalis Gaz: εγκαταστάσεις φυσικού αερίου, θέρμανσης και υδραυλικών. Ο νέος ιστότοπος είναι υπό κατασκευή.',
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
 */
export default function FrontendLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="el" className={`${commissionerLatin.variable} ${commissionerGreek.variable}`}>
      <body>
        <main>{children}</main>
      </body>
    </html>
  )
}
