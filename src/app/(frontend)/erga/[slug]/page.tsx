/**
 * Σελίδα έργου (/erga/<slug>), ως case study (κύμα 9.14). Με τη σειρά:
 *   1. Τίτλος και μεγάλη φωτογραφία σε όλο το πλάτος.
 *   2. Τα βασικά στοιχεία (περιοχή, ολοκλήρωση, διάρκεια, επιφάνεια,
 *      υπηρεσίες, προμηθευτές).
 *   3. Το πρόβλημα του πελάτη.
 *   4. Η τεχνική λύση (και η τεχνική περιγραφή του CMS).
 *   5. Το τεχνικό σχέδιο της υπηρεσίας, με σημεία που ανοίγουν εξήγηση.
 *   6. Οι φάσεις των εργασιών.
 *   7. "Πριν και μετά" (slider σύγκρισης) και το gallery (masonry, φίλτρα,
 *      lightbox).
 *   8. Μετρήσιμα αποτελέσματα (μόνο επιβεβαιωμένα, με την πηγή τους).
 *   9. Η αξιολόγηση του πελάτη για το έργο.
 *  10. Σχετικά έργα.
 *  11. "Ζητήστε παρόμοια προσφορά" (με την υπηρεσία του έργου στη φόρμα).
 * Κάθε ενότητα εμφανίζεται μόνο αν έχει περιεχόμενο.
 *
 * Αν το slug δεν υπάρχει (ή είναι πρόχειρο): ανακατεύθυνση (αν το slug
 * άλλαξε) ή σελίδα 404.
 */
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import React from 'react'

import { TestimonialCard } from '@/components/blocks/TestimonialsSection'
import { BeforeAfterSlider } from '@/components/site/BeforeAfterSlider'
import { Breadcrumbs } from '@/components/site/Breadcrumbs'
import { Hotspots } from '@/components/site/hero3d/Hotspots'
import { ProjectCard } from '@/components/site/ProjectCard'
import { type GalleryItem, ProjectGallery } from '@/components/site/ProjectGallery'
import { RichText } from '@/components/site/RichText'
import { TrackHit } from '@/components/site/VisitTracker'
import { ButtonLink, Container, Icon, Section } from '@/components/ui'
import { formatMonthYear, HOME_CRUMB, PROJECTS_CRUMB } from '@/lib/catalog'
import { IS_DEMO } from '@/lib/demo'
import { formatNumber } from '@/lib/format'
import { getProject, listProjects, listTestimonials, redirectOrNotFound } from '@/lib/get-content'
import { getSiteChrome } from '@/lib/get-site-chrome'
import { inquiryHref } from '@/lib/inquiry'
import { imageSources, toImage } from '@/lib/media'
import { pageMetadata } from '@/lib/metadata'
import { pathFor } from '@/lib/routes'
import type { Service, Supplier } from '@/payload-types'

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
    description: project.overview?.trim() || project.excerpt,
    image: project.coverImage,
  })
}

/** Ένα βασικό στοιχείο: εικονίδιο, τίτλος, τιμή. */
function Fact({
  icon,
  label,
  children,
  wide = false,
}: {
  icon: React.ComponentProps<typeof Icon>['name']
  label: string
  children: React.ReactNode
  wide?: boolean
}) {
  return (
    <div className={wide ? 'sm:col-span-2' : undefined}>
      <dt className="flex items-center gap-2 text-sm text-steel">
        <Icon name={icon} size={18} className="shrink-0 text-pipe" />
        {label}
      </dt>
      <dd className="mt-1 text-lg font-semibold">{children}</dd>
    </div>
  )
}

/** Κείμενο του CMS σε παραγράφους (κενή γραμμή = νέα παράγραφος). */
function Paragraphs({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/\n\s*\n/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean)
        .map((paragraph, index) => (
          <p key={index} className={index > 0 ? 'mt-4' : undefined}>
            {paragraph}
          </p>
        ))}
    </>
  )
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params
  const project = await getProject(slug)
  if (!project) return redirectOrNotFound(pathFor('projects', slug))

  const [chrome, more, testimonials] = await Promise.all([
    getSiteChrome(),
    listProjects({ exclude: project.id, limit: 3 }),
    listTestimonials({ project: project.id, limit: 1 }),
  ])
  const path = pathFor('projects', slug)
  const cover = toImage(project.coverImage, 'hero') ?? toImage(project.coverImage)
  const completed = formatMonthYear(project.completedAt)
  // Μόνο δημοσιευμένες υπηρεσίες (οι υπόλοιπες έρχονται ως σκέτο id).
  const services = (project.services ?? []).filter(
    (service): service is Service => typeof service === 'object' && Boolean(service.slug),
  )
  const suppliers = (project.suppliers ?? []).filter(
    (supplier): supplier is Supplier => typeof supplier === 'object' && Boolean(supplier?.name),
  )
  const content = project.content as SerializedEditorState | null | undefined
  const hasContent = Boolean(content?.root?.children?.length)
  const before = toImage(project.beforeAfter?.before)
  const after = toImage(project.beforeAfter?.after)
  const gallery: GalleryItem[] = (project.gallery ?? []).flatMap((item) => {
    const image = toImage(item.image)
    const caption =
      item.caption?.trim() ||
      (typeof item.image === 'object' ? item.image?.caption?.trim() : null) ||
      null
    return image
      ? [
          {
            id: item.id ?? image.url,
            image,
            caption,
            stage: item.stage ?? null,
            sources: imageSources(item.image),
          },
        ]
      : []
  })
  // Το τεχνικό σχέδιο: της πρώτης υπηρεσίας του έργου που έχει.
  const diagramService = services.find((service) => toImage(service.technicalDiagram))
  const diagram = diagramService ? toImage(diagramService.technicalDiagram) : null
  const points = (diagramService?.diagramPoints ?? []).map((point, index) => ({
    id: `point-${index + 1}`,
    title: point.title,
    text: point.text,
    x: point.x / 100,
    y: point.y / 100,
  }))
  const phases = project.phases ?? []
  const metrics = project.metrics ?? []
  const testimonial = testimonials[0] ?? null
  const quoteHref = inquiryHref('quote', services[0]?.slug ?? null)
  const caseStudy = [project.challenge, project.solution, project.results].some((text) =>
    text?.trim(),
  )

  return (
    <>
      <TrackHit type="project" label={slug} />

      {/* 1. Τίτλος και μεγάλη φωτογραφία. */}
      <header className="border-b border-rule bg-white">
        <Container className="pt-8 pb-10 sm:pt-10 sm:pb-12">
          <Breadcrumbs
            crumbs={[HOME_CRUMB, PROJECTS_CRUMB, { label: project.title, href: path }]}
          />
          <h1 className="mt-8 max-w-[24ch]">{project.title}</h1>
          {project.overview?.trim() || project.excerpt ? (
            <p className="mt-5 max-w-[60ch] text-(length:--text-lead) leading-(--text-lead--line-height) text-steel">
              {project.overview?.trim() || project.excerpt}
            </p>
          ) : null}
        </Container>
        {cover ? (
          <div className="aspect-[4/3] w-full overflow-hidden bg-paper sm:aspect-[16/9] lg:aspect-[21/9]">
            <Image
              src={cover.url}
              width={cover.width}
              height={cover.height}
              alt={cover.alt}
              // Η κύρια εικόνα της σελίδας: φορτώνει αμέσως (LCP).
              preload
              sizes="100vw"
              {...(cover.blurDataURL
                ? { placeholder: 'blur' as const, blurDataURL: cover.blurDataURL }
                : {})}
              style={cover.position ? { objectPosition: cover.position } : undefined}
              className="size-full object-cover"
            />
          </div>
        ) : null}

        {/* 2. Τα βασικά στοιχεία. */}
        <Container className="py-10">
          <dl className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
            {project.area ? (
              <Fact icon="pin" label="Περιοχή">
                {project.area}
              </Fact>
            ) : null}
            {completed ? (
              <Fact icon="calendar" label="Ολοκλήρωση">
                {completed}
              </Fact>
            ) : null}
            {project.durationDays ? (
              <Fact icon="clock" label="Διάρκεια εργασιών">
                {formatNumber(project.durationDays)}{' '}
                {project.durationDays === 1 ? 'ημέρα' : 'ημέρες'}
              </Fact>
            ) : null}
            {project.areaSqm ? (
              <Fact icon="ruler" label="Επιφάνεια">
                {formatNumber(project.areaSqm)} m²
              </Fact>
            ) : null}
            {services.length > 0 ? (
              <Fact icon="wrench" label="Υπηρεσίες" wide>
                <ul className="flex flex-wrap gap-x-4 gap-y-1">
                  {services.map((service) => (
                    <li key={service.id}>
                      <Link href={pathFor('services', service.slug ?? '')}>{service.title}</Link>
                    </li>
                  ))}
                </ul>
              </Fact>
            ) : null}
            {suppliers.length > 0 ? (
              <Fact icon="shield" label="Εξοπλισμός" wide>
                {suppliers.map((supplier) => supplier.name).join(', ')}
              </Fact>
            ) : null}
          </dl>
        </Container>
      </header>

      {/* 3-4. Το πρόβλημα, η λύση, τα αποτελέσματα. */}
      {caseStudy ? (
        <Section title="Το έργο">
          {IS_DEMO ? (
            <p className="-mt-4 mb-8 text-sm text-steel">Ενδεικτικά στοιχεία (demo).</p>
          ) : null}
          <div className="grid gap-10 lg:grid-cols-3">
            {project.challenge?.trim() ? (
              <div>
                <h3 className="text-xl">Το πρόβλημα</h3>
                <div className="mt-3 text-steel">
                  <Paragraphs text={project.challenge} />
                </div>
              </div>
            ) : null}
            {project.solution?.trim() ? (
              <div>
                <h3 className="text-xl">Η τεχνική λύση</h3>
                <div className="mt-3 text-steel">
                  <Paragraphs text={project.solution} />
                </div>
              </div>
            ) : null}
            {project.results?.trim() ? (
              <div>
                <h3 className="text-xl">Το αποτέλεσμα</h3>
                <div className="mt-3 text-steel">
                  <Paragraphs text={project.results} />
                </div>
              </div>
            ) : null}
          </div>
        </Section>
      ) : null}

      {hasContent ? (
        <Section title={caseStudy ? 'Τεχνική περιγραφή' : undefined} tone="white" ruled={caseStudy}>
          <RichText data={content} />
        </Section>
      ) : null}

      {/* 5. Το τεχνικό σχέδιο, με σημεία που ανοίγουν εξήγηση. */}
      {diagram ? (
        <Section title="Το τεχνικό σχέδιο" ruled>
          <figure className="max-w-4xl">
            <div className="relative overflow-hidden rounded-card border border-rule bg-white">
              <Image
                src={diagram.url}
                width={diagram.width}
                height={diagram.height}
                alt={diagram.alt}
                loading="lazy"
                sizes="(min-width: 1024px) 56rem, 100vw"
                className="h-auto w-full"
              />
              {points.length > 0 ? (
                <Hotspots
                  items={points}
                  positions={Object.fromEntries(points.map((point) => [point.id, point]))}
                  night={false}
                />
              ) : null}
            </div>
            <figcaption className="mt-3 text-sm text-steel">
              {(diagramService?.diagramCaption?.trim() || 'Ενδεικτικό σχέδιο').replace(/\.?$/, '.')}
              {points.length > 0 ? ' Πατήστε τα αριθμημένα σημεία για εξήγηση.' : ''}
            </figcaption>
          </figure>
        </Section>
      ) : null}

      {/* 6. Οι φάσεις των εργασιών. */}
      {phases.length > 0 ? (
        <Section title="Οι εργασίες" tone="white" ruled>
          <ol className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {phases.map((phase, index) => (
              <li key={phase.id ?? index} className="border-t-2 border-pipe pt-4">
                <p className="flex items-baseline gap-3 text-sm">
                  <span className="font-semibold text-pipe tabular-nums">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  {phase.duration ? <span className="text-steel">{phase.duration}</span> : null}
                </p>
                <h3 className="mt-2 text-xl">{phase.title}</h3>
                {phase.text ? <p className="mt-2 text-steel">{phase.text}</p> : null}
              </li>
            ))}
          </ol>
        </Section>
      ) : null}

      {/* 7. Πριν και μετά, και οι φωτογραφίες. */}
      {before && after ? (
        <Section title="Πριν και μετά" ruled>
          <div className="max-w-4xl">
            <BeforeAfterSlider before={before} after={after} />
          </div>
        </Section>
      ) : null}

      {gallery.length > 0 ? (
        <Section title="Φωτογραφίες" ruled>
          <ProjectGallery items={gallery} projectSlug={slug} />
        </Section>
      ) : null}

      {/* 8. Μετρήσιμα αποτελέσματα. */}
      {metrics.length > 0 ? (
        <Section title="Τα αποτελέσματα σε αριθμούς" tone="night">
          {IS_DEMO ? (
            <p className="-mt-4 mb-8 text-sm text-steel-night">Ενδεικτικά στοιχεία (demo).</p>
          ) : null}
          <dl className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {metrics.map((metric, index) => (
              // Στο DOM πρώτα το τι μετράει (dt), μετά η τιμή (dd): έτσι το
              // διαβάζει ο αναγνώστης οθόνης. Στην οθόνη, η τιμή μπαίνει πάνω.
              <div key={metric.id ?? index} className="flex flex-col border-t border-steel pt-5">
                <dt className="order-2 mt-3 text-steel-night">{metric.label}</dt>
                <dd className="order-1 text-5xl leading-none font-[750] tracking-[-0.03em] tabular-nums">
                  {formatNumber(metric.value)}
                  {metric.unit ? (
                    <span className="ml-1 text-2xl text-meter">{metric.unit}</span>
                  ) : null}
                </dd>
                {metric.source ? (
                  <dd className="order-3 mt-1 text-sm text-steel-night">Πηγή: {metric.source}</dd>
                ) : null}
              </div>
            ))}
          </dl>
        </Section>
      ) : null}

      {/* 9. Η αξιολόγηση του πελάτη. */}
      {testimonial ? (
        <Section title="Τι είπε ο πελάτης" ruled={metrics.length === 0}>
          <div className="max-w-xl">
            <TestimonialCard item={testimonial} />
          </div>
        </Section>
      ) : null}

      {/* 10. Σχετικά έργα. */}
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

      {/* 11. Παρόμοια προσφορά. */}
      <section aria-labelledby="similar-quote" className="border-t border-rule bg-paper">
        <Container className="py-16 sm:py-20">
          <h2 id="similar-quote">Θέλετε κάτι παρόμοιο;</h2>
          <p className="mt-4 max-w-[55ch] text-steel">
            Πείτε μας για τον χώρο σας: κάνουμε αυτοψία και σας δίνουμε γραπτή πρόταση με το κόστος.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href={quoteHref} size="lg">
              Ζητήστε παρόμοια προσφορά
            </ButtonLink>
            {chrome.phone ? (
              <ButtonLink href={chrome.phone.href} size="lg" variant="contact" icon="phone">
                {chrome.phone.display}
              </ButtonLink>
            ) : null}
          </div>
        </Container>
      </section>
    </>
  )
}
