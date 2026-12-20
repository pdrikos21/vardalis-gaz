/**
 * Δομημένα δεδομένα schema.org (JSON-LD) μέσα στη σελίδα, για τη Google.
 * Ασφαλές: το jsonLdScript "απενεργοποιεί" κάθε "<" του κειμένου, οπότε
 * κείμενο από το CMS δεν μπορεί να κλείσει το <script>.
 */
import React from 'react'

import { jsonLdScript } from '@/lib/structured-data'

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(data) }} />
  )
}
