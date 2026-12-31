/**
 * Σελίδα υπηρεσίας (/ypiresies/<slug>):
 *  - Κεφαλίδα: διαδρομή (Υπηρεσίες / κατηγορίες), τίτλος, σύντομη
 *    περιγραφή, κλήση με ένα πάτημα και φωτογραφία. Με φωτογραφία ΚΑΙ
 *    τεχνικό σχέδιο: επιλογή "Φωτογραφία / Τεχνικό σχέδιο" (κύμα 9.12).
 *  - Το κείμενο της υπηρεσίας από το CMS, με πλαίσιο επικοινωνίας στο πλάι
 *    (σταθερό όσο διαβάζει κανείς, σε μεγάλη οθόνη).
 *  - "Πώς δουλεύουμε": τα βήματα της υπηρεσίας (κύμα 9.12).
 *  - Στο κινητό: σταθερή μπάρα "Κλήση / Προσφορά" κάτω (κύμα 9.11).
 *  - Έργα που έγιναν με αυτή την υπηρεσία και άλλες υπηρεσίες της ίδιας
 *    κατηγορίας.
 *  - Δομημένα δεδομένα Service για τη Google.
 *
 * Αν το slug δεν υπάρχει (ή είναι πρόχειρο): ανακατεύθυνση (αν το slug
 * άλλαξε) ή σελίδα 404.
 */
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import React from 'react'

import { ContactCta } from '@/components/site/ContactCta'
import { JsonLd } from '@/components/site/JsonLd'
import { PageHeader } from '@/components/site/PageHeader'
import { ProjectCard } from '@/components/site/ProjectCard'
import { RichText } from '@/components/site/RichText'
import { ServiceActionBar } from '@/components/site/ServiceActionBar'
import { ServiceMedia } from '@/components/site/ServiceMedia'
import { ServiceSteps } from '@/components/site/ServiceSteps'
import { ButtonLink, Card, Container, Icon, Section } from '@/components/ui'
import { categoryAncestors, categoryCrumbs, relationId } from '@/lib/catalog'
import { env } from '@/lib/env'
import {
  getService,
  listCategories,
  listProjects,
  listServices,
  redirectOrNotFound,
} from '@/lib/get-content'
import { getSiteChrome } from '@/lib/get-site-chrome'
import { inquiryHref } from '@/lib/inquiry'
import { toImage } from '@/lib/media'
import { pageMetadata } from '@/lib/metadata'
import { pathFor } from '@/lib/routes'
import { serviceJsonLd } from '@/lib/structured-data'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const service = await getService(slug)
  if (!service) return {}
  return pageMetadata({
    chrome: await getSiteChrome(),
    title: service.title,
    path: pathFor('services', slug),
    meta: service.meta,
    description: service.excerpt,
    image: service.image,
  })
}

export default async function ServicePage({ params }: Props) {
  const { slug } = await params
  const service = await getService(slug)
  if (!service) return redirectOrNotFound(pathFor('services', slug))

  const [chrome, categories, services, projects] = await Promise.all([
    getSiteChrome(),
    listCategories(),
    listServices(),
    listProjects({ serviceId: service.id, limit: 3 }),
  ])
  const path = pathFor('services', slug)
  const categoryId = relationId(service.category)
  const byId = new Map(categories.map((item) => [item.id, item]))
  const category = categoryId ? byId.get(categoryId) : undefined
  const trail = category ? [...categoryAncestors(category, byId), category] : []
  const crumbs = [...categoryCrumbs(trail), { label: service.title, href: path }]
  const siblings = services
    .filter((item) => item.category === categoryId && item.id !== service.id)
    .slice(0, 3)
  const image = toImage(service.image)
  const diagram = toImage(service.technicalDiagram)
  const diagramCaption = service.diagramCaption?.trim() || null
  const content = service.content as SerializedEditorState | null | undefined
  const hasContent = Boolean(content?.root?.children?.length)
  const steps = service.steps ?? []
  const quoteHref = inquiryHref('quote', slug)
  const { phone, emergency } = chrome

  return (
    <>
      <PageHeader
        crumbs={crumbs}
        title={service.title}
        lead={service.excerpt}
        aside={
          image && diagram ? (
            <ServiceMedia photo={image} diagram={diagram} caption={diagramCaption} />
          ) : diagram ? (
            <figure>
              <div className="aspect-[4/3] overflow-hidden rounded-card bg-white">
                <Image
                  src={diagram.url}
                  width={diagram.width}
                  height={diagram.height}
                  alt={diagram.alt}
                  preload
                  sizes="(min-width: 1024px) 30rem, 100vw"
                  className="size-full object-contain p-3"
                />
              </div>
              {diagramCaption ? (
                <figcaption className="mt-3 text-sm text-steel">{diagramCaption}</figcaption>
              ) : null}
            </figure>
          ) : image ? (
            <div className="aspect-[4/3] overflow-hidden rounded-card bg-paper">
              <Image
                src={image.url}
                width={image.width}
                height={image.height}
                alt={image.alt}
                // Η κύρια εικόνα της σελίδας: φορτώνει αμέσως (LCP).
                preload
                sizes="(min-width: 1024px) 30rem, 100vw"
                className="size-full object-cover"
              />
            </div>
          ) : undefined
        }
      >
        <div className="flex flex-wrap gap-3">
          {phone ? (
            <ButtonLink href={phone.href} size="lg" icon="phone">
              {phone.display}
            </ButtonLink>
          ) : null}
          {/* Η φόρμα ανοίγει ήδη με "Αίτηση προσφοράς" και αυτή την υπηρεσία. */}
          <ButtonLink href={quoteHref} variant="secondary" size="lg">
            Ζητήστε προσφορά
          </ButtonLink>
        </div>
      </PageHeader>

      {hasContent ? (
        <Container className="grid gap-12 py-16 sm:py-20 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <RichText data={content} />
          {emergency ? (
            <aside aria-label="Βλάβες" className="lg:sticky lg:top-28 lg:self-start">
              <div className="rounded-card border border-rule bg-white p-6">
                <p className="flex items-center gap-2 font-semibold text-night">
                  <Icon name="alert" size={20} className="text-error" />
                  Βλάβη ή μυρωδιά αερίου;
                </p>
                <p className="mt-2 text-steel">Η γραμμή βλαβών απαντά όλο το 24ωρο, κάθε ημέρα.</p>
                <ButtonLink
                  href={emergency.href}
                  variant="emergency"
                  icon="phone"
                  className="mt-5 w-full"
                >
                  {emergency.display}
                </ButtonLink>
              </div>
            </aside>
          ) : null}
        </Container>
      ) : null}

      <ServiceSteps steps={steps} ruled={hasContent} />

      {projects.docs.length > 0 ? (
        <Section title="Έργα με αυτή την υπηρεσία" ruled={hasContent || steps.length > 0}>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {projects.docs.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
          {projects.totalDocs > projects.docs.length ? (
            <p className="mt-8">
              <Link href={`/erga?ypiresia=${encodeURIComponent(slug)}`}>
                Όλα τα έργα με αυτή την υπηρεσία ({projects.totalDocs})
              </Link>
            </p>
          ) : null}
        </Section>
      ) : null}

      {siblings.length > 0 && category ? (
        <Section title={`Άλλες υπηρεσίες: ${category.title}`} ruled>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {siblings.map((item) => (
              <Card key={item.id} title={item.title} href={pathFor('services', item.slug)}>
                {item.excerpt ? <p>{item.excerpt}</p> : null}
              </Card>
            ))}
          </div>
        </Section>
      ) : null}

      <ContactCta chrome={chrome} />

      <ServiceActionBar phone={phone} quoteHref={quoteHref} />

      <JsonLd
        data={serviceJsonLd(
          {
            title: service.title,
            path,
            description: service.excerpt,
            category: category?.title,
            image: image?.url,
          },
          env.SITE_URL,
        )}
      />
    </>
  )
}
