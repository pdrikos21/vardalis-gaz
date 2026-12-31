/**
 * Σελίδα "Έργα" (/erga): τα δημοσιευμένα έργα, νεότερα πρώτα, 12 ανά σελίδα.
 *
 * Φίλτρο ανά υπηρεσία (?ypiresia=<slug>) και σελίδες (?selida=2) με απλούς
 * συνδέσμους: δουλεύουν χωρίς JavaScript, ανοίγουν σε νέα καρτέλα και
 * μοιράζονται. Στο φίλτρο εμφανίζονται μόνο υπηρεσίες με έργα.
 *
 * SEO: η φιλτραρισμένη λίστα δεν μπαίνει στη Google (noindex), για να μη
 * μετρά ως διπλό περιεχόμενο. Οι σελίδες 2, 3... έχουν δική τους διεύθυνση.
 */
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import React from 'react'

import { ContactCta } from '@/components/site/ContactCta'
import { PageHeader } from '@/components/site/PageHeader'
import { ProjectCard } from '@/components/site/ProjectCard'
import { Container, Icon } from '@/components/ui'
import { HOME_CRUMB, plural, PROJECTS_CRUMB } from '@/lib/catalog'
import { cn } from '@/lib/cn'
import { listProjects, listServicesWithProjects } from '@/lib/get-content'
import { getSiteChrome } from '@/lib/get-site-chrome'
import { pageMetadata } from '@/lib/metadata'

const TITLE = 'Έργα'
const LEAD = 'Εγκαταστάσεις που ολοκληρώσαμε, με φωτογραφίες και τεχνική περιγραφή.'
const PER_PAGE = 12

type SearchParams = Promise<Record<string, string | string[] | undefined>>
type Props = { searchParams: SearchParams }

/** Οι παράμετροι της διεύθυνσης: ?ypiresia=<slug>&selida=<αριθμός>. */
async function readParams(searchParams: SearchParams) {
  const params = await searchParams
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)
  const page = Number.parseInt(first(params.selida) ?? '1', 10)
  return {
    serviceSlug: first(params.ypiresia)?.trim() || null,
    page: Number.isFinite(page) && page > 1 ? page : 1,
  }
}

/** Διεύθυνση της λίστας με φίλτρο και σελίδα (χωρίς τις προεπιλογές). */
function listHref(serviceSlug: string | null, page = 1): string {
  const query = new URLSearchParams()
  if (serviceSlug) query.set('ypiresia', serviceSlug)
  if (page > 1) query.set('selida', String(page))
  const search = query.toString()
  return search ? `${PROJECTS_CRUMB.href}?${search}` : PROJECTS_CRUMB.href
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { serviceSlug, page } = await readParams(searchParams)
  return pageMetadata({
    chrome: await getSiteChrome(),
    title: page > 1 ? `${TITLE}: σελίδα ${page}` : TITLE,
    path: listHref(null, serviceSlug ? 1 : page),
    description: LEAD,
    noindex: Boolean(serviceSlug),
  })
}

export default async function ProjectsPage({ searchParams }: Props) {
  const { serviceSlug, page } = await readParams(searchParams)
  const [chrome, filters] = await Promise.all([getSiteChrome(), listServicesWithProjects()])
  // Άγνωστη υπηρεσία στο φίλτρο: εμφανίζονται όλα τα έργα.
  const active = filters.find((service) => service.slug === serviceSlug) ?? null
  const result = await listProjects({ serviceId: active?.id, page, limit: PER_PAGE })
  if (page > 1 && page > result.totalPages) notFound()

  const measure =
    result.totalDocs > 0
      ? active
        ? `${plural(result.totalDocs, 'έργο', 'έργα')}: ${active.title}`
        : plural(result.totalDocs, 'ολοκληρωμένο έργο', 'ολοκληρωμένα έργα')
      : undefined

  return (
    <>
      <PageHeader crumbs={[HOME_CRUMB, PROJECTS_CRUMB]} title={TITLE} lead={LEAD} measure={measure}>
        {filters.length > 1 ? (
          <nav aria-label="Φίλτρο έργων ανά υπηρεσία">
            <ul className="flex flex-wrap gap-2">
              {[null, ...filters].map((service) => {
                const current = (service?.id ?? null) === (active?.id ?? null)
                return (
                  <li key={service?.id ?? 'all'}>
                    <Link
                      href={listHref(service?.slug ?? null)}
                      aria-current={current ? 'page' : undefined}
                      className={cn(
                        'inline-flex min-h-11 items-center gap-1.5 rounded-control border px-4 text-base font-semibold no-underline',
                        current
                          ? 'border-pipe bg-pipe text-white'
                          : 'border-rule bg-white text-night hover:border-pipe',
                      )}
                    >
                      {/* Η ενεργή επιλογή έχει και σημάδι, όχι μόνο χρώμα (κύμα 9.11). */}
                      {current ? <Icon name="check" size={18} className="shrink-0" /> : null}
                      {service?.title ?? 'Όλα'}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>
        ) : null}
      </PageHeader>

      <Container className="py-16 sm:py-20">
        {result.docs.length === 0 ? (
          <p className="max-w-(--container-measure) text-lg text-steel">
            Τα πρώτα μας έργα προστίθενται σύντομα.
          </p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {result.docs.map((project, index) => (
              // h2: η λίστα δεν έχει δικό της τίτλο ενότητας κάτω από το h1.
              // Η πρώτη σειρά καρτών φαίνεται αμέσως: φορτώνει χωρίς καθυστέρηση.
              <ProjectCard key={project.id} project={project} headingLevel="h2" eager={index < 3} />
            ))}
          </div>
        )}

        {result.totalPages > 1 ? (
          <nav
            aria-label="Σελίδες έργων"
            className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-6"
          >
            {result.hasPrevPage ? (
              <Link
                href={listHref(active?.slug ?? null, page - 1)}
                className="inline-flex items-center gap-2 font-semibold"
              >
                <Icon name="arrow" size={20} className="rotate-180" />
                Προηγούμενη σελίδα
              </Link>
            ) : (
              <span />
            )}
            <p className="text-steel">
              Σελίδα {page} από {result.totalPages}
            </p>
            {result.hasNextPage ? (
              <Link
                href={listHref(active?.slug ?? null, page + 1)}
                className="inline-flex items-center gap-2 font-semibold"
              >
                Επόμενη σελίδα
                <Icon name="arrow" size={20} />
              </Link>
            ) : (
              <span />
            )}
          </nav>
        ) : null}
      </Container>

      <ContactCta chrome={chrome} />
    </>
  )
}
