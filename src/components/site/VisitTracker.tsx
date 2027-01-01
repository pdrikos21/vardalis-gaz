'use client'

/**
 * Το μικρό script των μετρήσεων (κύμα 6.2): χωρίς cookies, χωρίς
 * υπηρεσίες τρίτων, λίγες γραμμές JavaScript.
 *
 *  - Σε κάθε σελίδα που ανοίγει (και στις αλλαγές σελίδας μέσα στο site)
 *    στέλνει μία "προβολή". Μόνο στην πρώτη σελίδα λέει και από ποιο
 *    site ήρθε ο επισκέπτης (π.χ. google.com).
 *  - Ένας ακροατής σε όλη τη σελίδα πιάνει τα πατήματα σε τηλέφωνα (tel:)
 *    και email (mailto:), όπου κι αν βρίσκονται (header, footer, blocks).
 *  - Η προβολή στέλνεται όταν "ησυχάσει" η σελίδα (requestIdleCallback):
 *    ποτέ την ώρα που ο browser ζωγραφίζει και ζωντανεύει τη σελίδα.
 *  - Η αποστολή γίνεται με sendBeacon: ο browser τη στέλνει στο παρασκήνιο,
 *    ακόμα κι αν ο επισκέπτης φεύγει από τη σελίδα (π.χ. ανοίγει η κλήση).
 *    Δεν καθυστερεί τίποτα και δεν περιμένει απάντηση.
 *  - Αν ο browser ζητά "μην με παρακολουθείτε" (Do Not Track ή Global
 *    Privacy Control), δεν στέλνεται τίποτα.
 */
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

import { IS_DEMO } from '@/lib/demo'
import { type HitType, referrerHost, VISITS_ENDPOINT } from '@/lib/visits'

// Μόνο η πρώτη σελίδα της επίσκεψης έχει "προέλευση" (το document.referrer
// δεν αλλάζει στις αλλαγές σελίδας μέσα στο site).
let firstPageview = true

// Ίδια μέτρηση μέσα σε 1,5 δευτερόλεπτο στέλνεται μία φορά (π.χ. διπλό
// πάτημα, ή το διπλό τρέξιμο των effects σε development). Κρατάμε ΟΛΕΣ τις
// πρόσφατες: μια σελίδα στέλνει συχνά δύο μαζί (προβολή και οδηγός).
const recentHits = new Map<string, number>()

/**
 * Εκτελεί κάτι όταν ο browser δεν έχει άλλη δουλειά (το πολύ σε 2
 * δευτερόλεπτα). Ο Safari δεν έχει requestIdleCallback: εκεί, λίγο αργότερα.
 */
function whenIdle(task: () => void): void {
  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(task, { timeout: 2_000 })
  } else {
    setTimeout(task, 200)
  }
}

function trackingAllowed(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean }
  return nav.doNotTrack !== '1' && nav.globalPrivacyControl !== true
}

/** Στέλνει μία μέτρηση στον server, στο παρασκήνιο. Δεν πετά ποτέ σφάλμα. */
export function sendHit(type: HitType, label = '', path = window.location.pathname): void {
  try {
    // Στο στατικό demo δεν υπάρχει server για τις μετρήσεις.
    if (IS_DEMO || !trackingAllowed()) return
    // Η προέλευση δεν μετρά στη σύγκριση: μία σελίδα, μία προβολή.
    const key = `${type}|${path}|${type === 'pageview' ? '' : label}`
    const now = Date.now()
    if (now - (recentHits.get(key) ?? 0) < 1_500) return
    if (recentHits.size > 50) recentHits.clear()
    recentHits.set(key, now)

    const body = JSON.stringify({ type, path, label })
    // text/plain: "απλό" αίτημα για τον browser, χωρίς επιπλέον έλεγχο (preflight).
    if (navigator.sendBeacon?.(VISITS_ENDPOINT, new Blob([body], { type: 'text/plain' }))) return
    void fetch(VISITS_ENDPOINT, { method: 'POST', body, keepalive: true }).catch(() => {})
  } catch {
    // Οι μετρήσεις δεν πρέπει ΠΟΤΕ να χαλάσουν τη σελίδα.
  }
}

export function VisitTracker() {
  const pathname = usePathname()

  // Μία προβολή για κάθε σελίδα, όταν ησυχάσει ο browser.
  useEffect(() => {
    const label = firstPageview ? referrerHost(document.referrer, window.location.hostname) : ''
    firstPageview = false
    whenIdle(() => sendHit('pageview', label, pathname))
  }, [pathname])

  // Πατήματα σε τηλέφωνα και email, σε όλη τη σελίδα (capture: πριν από
  // οποιονδήποτε άλλον ακροατή).
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null
      const link = target?.closest?.('a[href]')
      const href = link?.getAttribute('href') ?? ''
      if (href.startsWith('tel:')) sendHit('call', href.slice(4).replace(/[^\d+]/g, ''))
      else if (href.startsWith('mailto:')) sendHit('email')
      else if (href.includes('eidos=prosfora')) {
        // Κύμα 9.14: "Ζητήστε προσφορά" (και για ποια υπηρεσία, αν φαίνεται).
        const service = new URL(href, window.location.origin).searchParams.get('ypiresia') ?? ''
        sendHit('quote', /^[a-z0-9-]{1,80}$/.test(service) ? service : '')
      }
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [])

  return null
}

/** Στέλνει μία μέτρηση όταν εμφανιστεί (π.χ. το αποτέλεσμα του οδηγού). */
export function TrackHit({ type, label }: { type: HitType; label: string }) {
  useEffect(() => {
    whenIdle(() => sendHit(type, label))
  }, [type, label])
  return null
}
