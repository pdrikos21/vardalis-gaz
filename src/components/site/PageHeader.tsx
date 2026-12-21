/**
 * Η "κεφαλίδα" κάθε εσωτερικής σελίδας: διαδρομή πλοήγησης, τίτλος (το
 * μοναδικό h1 της σελίδας), εισαγωγή και προαιρετικά κουμπιά, πληροφορίες
 * και εικόνα στο πλάι (σε μεγάλη οθόνη).
 *
 * Στο κάτω μέρος, η γραμμή διάστασης της ταυτότητας "μετρά" τη σελίδα,
 * π.χ. "8 υπηρεσίες σε 3 κατηγορίες": πληροφορία, όχι διακόσμηση.
 */
import React from 'react'

import { Container, Dimension } from '@/components/ui'
import { cn } from '@/lib/cn'
import type { Crumb } from '@/lib/structured-data'

import { Breadcrumbs } from './Breadcrumbs'

type PageHeaderProps = {
  /** Διαδρομή πλοήγησης (χωρίς: π.χ. στην αρχική). */
  crumbs?: Crumb[]
  title: string
  lead?: React.ReactNode
  /** Κουμπιά ή πληροφορίες κάτω από την εισαγωγή. */
  children?: React.ReactNode
  /** Στο πλάι σε μεγάλη οθόνη, από κάτω στο κινητό (π.χ. φωτογραφία). */
  aside?: React.ReactNode
  /** Η τιμή της γραμμής διάστασης στο κάτω μέρος. */
  measure?: React.ReactNode
}

export function PageHeader({ crumbs, title, lead, children, aside, measure }: PageHeaderProps) {
  return (
    <header className="border-b border-rule bg-white">
      <Container className="pt-8 pb-12 sm:pt-10 sm:pb-16">
        {crumbs?.length ? <Breadcrumbs crumbs={crumbs} /> : null}
        <div
          className={cn(
            'grid gap-10',
            Boolean(crumbs?.length) && 'mt-8 sm:mt-10',
            Boolean(aside) && 'lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-center',
          )}
        >
          <div>
            <h1 className="max-w-[22ch]">{title}</h1>
            {lead ? (
              <p className="mt-5 max-w-(--container-measure) text-lg text-steel">{lead}</p>
            ) : null}
            {children ? <div className="mt-8">{children}</div> : null}
          </div>
          {aside ? <div>{aside}</div> : null}
        </div>
        {measure ? <Dimension label={measure} className="mt-12" /> : null}
      </Container>
    </header>
  )
}
