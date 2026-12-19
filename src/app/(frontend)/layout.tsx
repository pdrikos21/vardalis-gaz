import type { Metadata, Viewport } from 'next'
import React from 'react'

import './styles.css'

/**
 * Βασικά metadata του δημόσιου website.
 * Πλήρες SEO (Open Graph, structured data, ανά σελίδα) έρχεται στο Κύμα 7.
 */
export const metadata: Metadata = {
  title: 'Vardalis Gaz | Energy solutions',
  description:
    'Vardalis Gaz: εγκαταστάσεις φυσικού αερίου, θέρμανσης και υδραυλικών. Ο νέος ιστότοπος είναι υπό κατασκευή.',
}

/**
 * Ρυθμίσεις viewport για κινητά (mobile-first) και χρώμα της μπάρας
 * του browser στο κινητό (σκούρο μπλε της ταυτότητας).
 */
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0C192C',
}

/**
 * Το κοινό "κέλυφος" όλων των δημόσιων σελίδων.
 * lang="el": σωστή προφορά από αναγνώστες οθόνης και σωστό SEO για ελληνικά.
 */
export default function FrontendLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="el">
      <body>
        <main>{children}</main>
      </body>
    </html>
  )
}
