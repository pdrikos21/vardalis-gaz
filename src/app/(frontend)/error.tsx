'use client'

/**
 * Σελίδα σφάλματος: κάτι απέτυχε στη δημιουργία της σελίδας (π.χ. η βάση
 * δεν απάντησε). Αντί για λευκή οθόνη, ο επισκέπτης βλέπει τι έγινε και
 * πώς να συνεχίσει: ξαναδοκιμή, αρχική σελίδα, ή τηλέφωνο.
 *
 * Ο "κωδικός" (digest) είναι ο ίδιος με αυτόν στη συλλογή "Σφάλματα" του
 * admin: αν ένας πελάτης τον αναφέρει, το σφάλμα βρίσκεται αμέσως.
 * Σφάλματα του browser (όχι του server) στέλνονται κι αυτά στο admin.
 */
import React, { useEffect } from 'react'

import { reportError } from '@/components/site/ErrorReporter'
import { Button, ButtonLink, Container, Dimension } from '@/components/ui'

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // Με digest: σφάλμα του server, ήδη καταγεγραμμένο (instrumentation.ts).
    if (!error.digest) reportError(error.message, error.stack ?? '')
  }, [error])

  return (
    <header className="border-b border-rule bg-white">
      <Container className="py-16 sm:py-24">
        <Dimension label="Σφάλμα" className="max-w-xs" />
        <h1 className="mt-8 max-w-[18ch]">Κάτι δεν πήγε καλά</h1>
        <p className="mt-5 max-w-(--container-measure) text-lg text-steel">
          Η σελίδα δεν φόρτωσε σωστά. Δοκιμάστε ξανά σε λίγο. Αν επαναληφθεί, τηλεφωνήστε μας: θα
          σας εξυπηρετήσουμε αμέσως.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button size="lg" onClick={() => reset()}>
            Δοκιμάστε ξανά
          </Button>
          <ButtonLink href="/" variant="secondary" size="lg">
            Αρχική σελίδα
          </ButtonLink>
        </div>
        {error.digest ? (
          <p className="mt-8 text-sm text-steel">Κωδικός σφάλματος: {error.digest}</p>
        ) : null}
      </Container>
    </header>
  )
}
