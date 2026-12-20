/**
 * Κλείσιμο σελίδας: "Μιλήστε με έναν τεχνικό μας", με κλήση με ένα πάτημα
 * και το κουμπί δράσης του Μενού (π.χ. "Ζητήστε προσφορά"), από το CMS.
 * Αν δεν υπάρχει ούτε τηλέφωνο ούτε κουμπί, δεν εμφανίζεται.
 */
import React, { useId } from 'react'

import { ButtonLink, Container } from '@/components/ui'
import type { SiteChrome } from '@/lib/site-chrome'

export function ContactCta({
  chrome,
  title = 'Μιλήστε με έναν τεχνικό μας',
}: {
  chrome: SiteChrome
  title?: string
}) {
  const headingId = `${useId().replace(/:/g, '')}-cta`
  const { phone, cta } = chrome
  if (!phone && !cta) return null

  return (
    <section aria-labelledby={headingId} className="border-t border-rule bg-white">
      <Container className="grid gap-8 py-14 sm:py-16 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div>
          <h2 id={headingId}>{title}</h2>
          <p className="mt-3 max-w-(--container-measure) text-lg text-steel">
            Πείτε μας τι χρειάζεστε. Θα σας προτείνουμε λύση και θα σας πούμε από πριν το κόστος και
            πότε μπορούμε να έρθουμε.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          {phone ? (
            <ButtonLink href={phone.href} size="lg" icon="phone">
              {phone.display}
            </ButtonLink>
          ) : null}
          {cta ? (
            <ButtonLink href={cta.href} variant="secondary" size="lg">
              {cta.label}
            </ButtonLink>
          ) : null}
        </div>
      </Container>
    </section>
  )
}
