/**
 * Σελίδα έργου (/erga/<slug>):
 *  - Κεφαλίδα: διαδρομή, τίτλος, σύντομη περιγραφή, περιοχή, ημερομηνία
 *    ολοκλήρωσης, υπηρεσίες (links) και η κύρια φωτογραφία.
 *  - Τεχνική περιγραφή από το CMS.
 *  - "Πριν και μετά" και gallery με λεζάντες.
 *  - Περισσότερα έργα και κλείσιμο με επικοινωνία.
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
import { PageHeader } from '@/components/site/PageHeader'
import { ProjectCard } from '@/components/site/ProjectCard'
import { RichText } from '@/components/site/RichText'
import { Container, Icon, Section } from '@/components/ui'
import { formatMonthYear, HOME_CRUMB, PROJECTS_CRUMB } from '@/lib/catalog'
import { getProject, listProjects, redirectOrNotFound } from '@/lib/get-content'
import { getSiteChrome } from '@/lib/get-site-chrome'
import { toImage, type ImageData } from '@/lib/media'
import { pageMetadata } from '@/lib/metadata'
import { pathFor } from '@/lib/routes'
import type { Service } from '@/payload-types'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const project = await getProject(slug)
  if (!project) return {}
  return pageMetadata({
    chrome: await getSiteChrome(),
    title: project.title,
    path: pathFor('projects', slug),
    meta: project.meta,
    description: project.excerpt,
    image: project.coverImage,
  })
}

/** Φωτογραφία με λεζάντα, σε πλαίσιο 4:3 (gallery, πριν/μετά). */
function Photo({
  image,
  caption,
  label,
}: {
  image: ImageData
  caption?: string | null
  label?: string
}) {
  return (
    <figure>
      <div className="relative aspect-[4/3] overflow-hidden rounded-card bg-paper">
        <Image
          src={image.url}
          width={image.width}
          height={image.height}
          alt={image.alt}
          sizes="(min-width: 1024px) 24rem, (min-width: 640px) 50vw, 100vw"
          className="size-full object-cover"
        />
        {label ? (
          <span className="absolute top-3 left-3 rounded-control bg-night px-3 py-1 text-sm font-semibold text-white">
            {label}
          </span>
        ) : null}
      </div>
      {caption ? <figcaption className="mt-2 text-sm text-steel">{caption}</figcaption> : null}
    </figure>
  )
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params
  const project = await getProject(slug)
  if (!project) return redirectOrNotFound(pathFor('projects', slug))

  const [chrome, more] = await Promise.all([
    getSiteChrome(),
    listProjects({ exclude: project.id, limit: 3 }),
  ])
  const path = pathFor('projects', slug)
  const cover = toImage(project.coverImage)
  const completed = formatMonthYear(project.completedAt)
  // Μόνο δημοσιευμένες υπηρεσίες (οι υπόλοιπες έρχονται ως σκέτο id).
  const services = (project.services ?? []).filter(
    (service): service is Service => typeof service === 'object' && Boolean(service.slug),
  )
  const content = project.content as SerializedEditorState | null | undefined
  const before = toImage(project.beforeAfter?.before)
  const after = toImage(project.beforeAfter?.after)
  const gallery = (project.gallery ?? []).flatMap((item) => {
    const image = toImage(item.image)
    const caption =
      item.caption?.trim() ||
      (typeof item.image === 'object' ? item.image?.caption?.trim() : null) ||
      null
    return image ? [{ id: item.id ?? image.url, image, caption }] : []
  })
  const hasContent = Boolean(content?.root?.children?.length)

  return (
    <>
      <PageHeader
        crumbs={[HOME_CRUMB, PROJECTS_CRUMB, { label: project.title, href: path }]}
        title={project.title}
        lead={project.excerpt}
        aside={
          cover ? (
            <div className="aspect-[4/3] overflow-hidden rounded-card bg-paper">
              <Image
                src={cover.url}
                width={cover.width}
                height={cover.height}
                alt={cover.alt}
                // Η κύρια εικόνα της σελίδας: φορτώνει αμέσως (LCP).
                preload
                sizes="(min-width: 1024px) 30rem, 100vw"
                className="size-full object-cover"
              />
            </div>
          ) : undefined
        }
      >
        <dl className="grid gap-4 sm:grid-cols-2">
          {project.area ? (
            <div className="flex items-start gap-3">
              <Icon name="pin" size={20} className="mt-0.5 shrink-0 text-pipe" />
              <div>
                <dt className="text-sm text-steel">Περιοχή</dt>
                <dd className="font-semibold">{project.area}</dd>
              </div>
            </div>
          ) : null}
          {completed ? (
            <div className="flex items-start gap-3">
              <Icon name="calendar" size={20} className="mt-0.5 shrink-0 text-pipe" />
              <div>
                <dt className="text-sm text-steel">Ολοκλήρωση</dt>
                <dd className="font-semibold">{completed}</dd>
              </div>
            </div>
          ) : null}
          {services.length > 0 ? (
            <div className="flex items-start gap-3 sm:col-span-2">
              <Icon name="wrench" size={20} className="mt-0.5 shrink-0 text-pipe" />
              <div>
                <dt className="text-sm text-steel">Υπηρεσίες</dt>
                <dd>
                  <ul className="flex flex-wrap gap-x-4 gap-y-1">
                    {services.map((service) => (
                      <li key={service.id}>
                        <Link
                          href={pathFor('services', service.slug ?? '')}
                          className="font-semibold"
                        >
                          {service.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            </div>
          ) : null}
        </dl>
      </PageHeader>

      {hasContent ? (
        <Container className="py-16 sm:py-20">
          <RichText data={content} />
        </Container>
      ) : null}

      {before && after ? (
        <Section title="Πριν και μετά" ruled={hasContent}>
          <div className="grid gap-5 sm:grid-cols-2">
            <Photo image={before} label="Πριν" />
            <Photo image={after} label="Μετά" />
          </div>
        </Section>
      ) : null}

      {gallery.length > 0 ? (
        <Section title="Φωτογραφίες" ruled={hasContent || Boolean(before && after)}>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {gallery.map((item) => (
              <Photo key={item.id} image={item.image} caption={item.caption} />
            ))}
          </div>
        </Section>
      ) : null}

      {more.docs.length > 0 ? (
        <Section title="Περισσότερα έργα" tone="white" ruled>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {more.docs.map((item) => (
              <ProjectCard key={item.id} project={item} />
            ))}
          </div>
          <p className="mt-8">
            <Link href={PROJECTS_CRUMB.href}>Όλα τα έργα</Link>
          </p>
        </Section>
      ) : null}

      <ContactCta chrome={chrome} title="Θέλετε κάτι παρόμοιο;" />
    </>
  )
}
