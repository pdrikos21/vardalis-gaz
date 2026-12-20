/**
 * Σελίδα κατηγορίας (/katigories/<slug>): οι υποκατηγορίες της και όλες οι
 * υπηρεσίες της (μαζί με των υποκατηγοριών), με διαδρομή πλοήγησης από την
 * κύρια κατηγορία.
 *
 * Αν το slug δεν υπάρχει: ανακατεύθυνση (αν το slug άλλαξε) ή σελίδα 404.
 */
import type { Metadata } from 'next'
import React from 'react'

import { ContactCta } from '@/components/site/ContactCta'
import { PageHeader } from '@/components/site/PageHeader'
import { Card, Section } from '@/components/ui'
import { categoryAncestors, categoryCrumbs, categoryWithDescendants, plural } from '@/lib/catalog'
import {
  getCategory,
  listCategories,
  listServices,
  redirectOrNotFound,
  toCategoryItem,
} from '@/lib/get-content'
import { getSiteChrome } from '@/lib/get-site-chrome'
import { pageMetadata } from '@/lib/metadata'
import { pathFor } from '@/lib/routes'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const category = await getCategory(slug)
  if (!category) return {}
  return pageMetadata({
    chrome: await getSiteChrome(),
    title: category.title,
    path: pathFor('service-categories', slug),
    meta: category.meta,
    description: category.description,
  })
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params
  const doc = await getCategory(slug)
  if (!doc) return redirectOrNotFound(pathFor('service-categories', slug))

  const [chrome, categories, services] = await Promise.all([
    getSiteChrome(),
    listCategories(),
    listServices(),
  ])
  const category = toCategoryItem(doc)
  const byId = new Map(categories.map((item) => [item.id, item]))
  const trail = [...categoryAncestors(category, byId), category]
  const children = categories.filter((item) => item.parent === category.id)

  // Υπηρεσίες της κατηγορίας ΚΑΙ των υποκατηγοριών της (σε κάθε βάθος).
  const ids = new Set(categoryWithDescendants(category.id, categories))
  const own = services.filter((service) => service.category !== null && ids.has(service.category))
  const countIn = (id: number) => {
    const nested = new Set(categoryWithDescendants(id, categories))
    return services.filter((service) => service.category !== null && nested.has(service.category))
      .length
  }

  return (
    <>
      <PageHeader
        crumbs={categoryCrumbs(trail)}
        title={category.title}
        lead={category.description ?? undefined}
        measure={own.length > 0 ? plural(own.length, 'υπηρεσία', 'υπηρεσίες') : undefined}
      />

      {children.length > 0 ? (
        <Section title="Κατηγορίες">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {children.map((child) => (
              <Card
                key={child.id}
                title={child.title}
                href={pathFor('service-categories', child.slug)}
                meta={plural(countIn(child.id), 'υπηρεσία', 'υπηρεσίες')}
              >
                {child.description ? <p className="line-clamp-3">{child.description}</p> : null}
              </Card>
            ))}
          </div>
        </Section>
      ) : null}

      <Section title="Υπηρεσίες" ruled={children.length > 0}>
        {own.length === 0 ? (
          <p className="max-w-(--container-measure) text-lg text-steel">
            Οι υπηρεσίες αυτής της κατηγορίας προστίθενται σύντομα.
          </p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {own.map((service) => {
              const sub =
                service.category !== category.id ? byId.get(service.category ?? 0) : undefined
              return (
                <Card
                  key={service.id}
                  title={service.title}
                  href={pathFor('services', service.slug)}
                  meta={sub?.title}
                >
                  {service.excerpt ? <p>{service.excerpt}</p> : null}
                </Card>
              )
            })}
          </div>
        )}
      </Section>

      <ContactCta chrome={chrome} />
    </>
  )
}
