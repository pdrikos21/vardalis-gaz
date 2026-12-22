/**
 * Proxy του Next.js (πρώην "middleware"): τρέχει πριν από κάθε σελίδα του site.
 *
 * Βάζει το Content-Security-Policy με ένα ΝΕΟ τυχαίο nonce σε κάθε σελίδα
 * (lib/security-headers.ts). Το Next.js διαβάζει το nonce από το header του
 * αιτήματος και το βάζει αυτόματα σε όλα τα δικά του scripts.
 *
 * Δεν τρέχει για το admin και το API (το CMS έχει δικούς του κανόνες, στο
 * next.config.ts), ούτε για τα στατικά αρχεία (JS, CSS, εικόνες).
 */
import { type NextRequest, NextResponse } from 'next/server'

import { buildCsp, createNonce } from './lib/security-headers'

export function proxy(request: NextRequest) {
  const nonce = createNonce()
  const csp = buildCsp({
    nonce,
    dev: process.env.NODE_ENV === 'development',
    // Μόνο όταν το site είναι σε HTTPS (όχι στο http://localhost).
    upgradeInsecure: process.env.SITE_URL?.startsWith('https://') ?? false,
  })

  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-nonce', nonce)
  requestHeaders.set('Content-Security-Policy', csp)

  const response = NextResponse.next({ request: { headers: requestHeaders } })
  response.headers.set('Content-Security-Policy', csp)
  return response
}

export const config = {
  matcher: [
    {
      // Όλες οι σελίδες, εκτός από admin, API, αρχεία του build και αρχεία
      // με κατάληξη (π.χ. robots.txt, sitemap.xml, icon.svg).
      source: '/((?!admin|api|_next/static|_next/image|.*\\.[a-z0-9]+$).*)',
      // Όχι στα "προφορτώματα" του Next.js (prefetch): δεν είναι σελίδες.
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
}
