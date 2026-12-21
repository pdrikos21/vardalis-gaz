/**
 * Block "Πλέγμα υπηρεσιών": κάρτες υπηρεσιών (όλες, μιας κατηγορίας ή
 * επιλεγμένες). Μόνο δημοσιευμένες υπηρεσίες. Αν δεν υπάρχει καμία, η
 * ενότητα δεν εμφανίζεται καθόλου (όχι άδειο κουτί).
 */
import React from 'react'

import { ButtonLink, Card, Section } from '@/components/ui'
import { pickServices, relationId, SERVICES_CRUMB } from '@/lib/catalog'
import { listCategories, listServices } from '@/lib/get-content'
import { pathFor } from '@/lib/routes'
import type { ServiceGridBlock } from '@/payload-types'

export async function ServiceGridSection({
  block,
  ruled,
}: {
  block: ServiceGridBlock
  ruled: boolean
}) {
  const [services, categories] = await Promise.all([listServices(), listCategories()])
  const picked = pickServices(
    {
      source: block.source,
      categoryId: relationId(block.category),
      serviceIds: (block.services ?? []).flatMap((service) => relationId(service) ?? []),
      limit: block.limit,
    },
    services,
    categories,
  )
  if (picked.length === 0) return null

  const categoryTitle = new Map(categories.map((category) => [category.id, category.title]))
  const night = block.tone === 'night'

  return (
    <Section
      title={block.title || undefined}
      intro={block.intro || undefined}
      tone={block.tone}
      ruled={ruled}
    >
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {picked.map((service) => (
          <Card
            key={service.id}
            title={service.title}
            href={pathFor('services', service.slug)}
            meta={service.category ? categoryTitle.get(service.category) : undefined}
            headingLevel={block.title ? 'h3' : 'h2'}
          >
            {service.excerpt ? <p>{service.excerpt}</p> : null}
          </Card>
        ))}
      </div>
      {block.showAllLink ? (
        <div className="mt-10">
          <ButtonLink
            href={SERVICES_CRUMB.href}
            variant={night ? 'inverse' : 'secondary'}
            iconAfter="arrow"
          >
            Όλες οι υπηρεσίες
          </ButtonLink>
        </div>
      ) : null}
    </Section>
  )
}
