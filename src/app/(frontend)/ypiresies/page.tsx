/**
 * Σελίδα "Υπηρεσίες" (/ypiresies): όλες οι δημοσιευμένες υπηρεσίες, ανά
 * κύρια κατηγορία, με τη σειρά του CMS. Οι υπηρεσίες των υποκατηγοριών
 * μπαίνουν στην κύρια κατηγορία τους, με την υποκατηγορία ως πληροφορία.
 */
import type { Metadata } from 'next'
import Link from 'next/link'
import React from 'react'

import { ContactCta } from '@/components/site/ContactCta'
import { PageHeader } from '@/components/site/PageHeader'
import { Card, Section } from '@/components/ui'
import { groupServicesByCategory, HOME_CRUMB, plural, SERVICES_CRUMB } from '@/lib/catalog'
import { listCategories, listServices } from '@/lib/get-content'
import { getSiteChrome } from '@/lib/get-site-chrome'
import { pageMetadata } from '@/lib/metadata'
import { pathFor } from '@/lib/routes'

const TITLE = 'Υπηρεσίες'
const LEAD =
  'Εγκαταστάσεις φυσικού αερίου, θέρμανση και υδραυλικά. Διαλέξτε μια υπηρεσία για να δείτε τι περιλαμβάνει.'

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    chrome: await getSiteChrome(),
    title: TITLE,
    path: SERVICES_CRUMB.href,
    description: LEAD,
  })
}

export default async function ServicesPage() {
  const [chrome, categories, services] = await Promise.all([
    getSiteChrome(),
    listCategories(),
    listServices(),
  ])
  const groups = groupServicesByCategory(categories, services)
  const count = groups.reduce((total, group) => total + group.services.length, 0)

  return (
    <>
      <PageHeader
        crumbs={[HOME_CRUMB, SERVICES_CRUMB]}
        title={TITLE}
        lead={LEAD}
        measure={
          count > 0
            ? `${plural(count, 'υπηρεσία', 'υπηρεσίες')} σε ${plural(groups.length, 'κατηγορία', 'κατηγορίες')}`
            : undefined
        }
      />

      {groups.length === 0 ? (
        <Section>
          <p className="max-w-(--container-measure) text-lg text-steel">
            Οι υπηρεσίες μας προστίθενται σύντομα. Μέχρι τότε, καλέστε μας για ό,τι χρειάζεστε.
          </p>
        </Section>
      ) : (
        groups.map((group, index) => (
          <Section
            key={group.category.id}
            id={group.category.slug}
            ruled={index > 0}
            title={
              <Link
                href={pathFor('service-categories', group.category.slug)}
                className="text-night no-underline hover:underline"
              >
                {group.category.title}
              </Link>
            }
            intro={group.category.description ?? undefined}
          >
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {group.services.map(({ service, subcategory }) => (
                <Card
                  key={service.id}
                  title={service.title}
                  href={pathFor('services', service.slug)}
                  meta={subcategory?.title}
                >
                  {service.excerpt ? <p>{service.excerpt}</p> : null}
                </Card>
              ))}
            </div>
          </Section>
        ))
      )}

      <ContactCta chrome={chrome} />
    </>
  )
}
