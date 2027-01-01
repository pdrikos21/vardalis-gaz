/**
 * Block "Αξιολογήσεις" (κύμα 9.14): τα λόγια των πελατών σε κάρτες, σε
 * carousel χωρίς αυτόματη κίνηση (TestimonialsCarousel).
 *
 * Κάθε κάρτα: αστέρια (αν υπάρχουν), τα λόγια του πελάτη, όνομα και περιοχή,
 * ημερομηνία, η υπηρεσία και το έργο (σύνδεσμοι), και για τις αξιολογήσεις
 * Google σύνδεσμος προς την πρωτότυπη. Κάτω, το κουμπί "Αξιολογήστε μας"
 * (σελίδα αξιολόγησης Google της εταιρείας).
 *
 * Στο στατικό demo τα κείμενα είναι ενδεικτικά: το λέει καθαρά μια ετικέτα.
 */
import Link from 'next/link'
import React from 'react'

import { ButtonLink, Section } from '@/components/ui'
import { relationId } from '@/lib/catalog'
import { cn } from '@/lib/cn'
import { IS_DEMO } from '@/lib/demo'
import { listTestimonials, type TestimonialItem } from '@/lib/get-content'
import { getSiteChrome } from '@/lib/get-site-chrome'
import { orderByIds } from '@/lib/pages'
import { pathFor } from '@/lib/routes'
import type { TestimonialsBlock } from '@/payload-types'

import { TestimonialsCarousel } from './TestimonialsCarousel'

const STAR = 'M12 2.8l2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.3l-5.7 3 1.1-6.3-4.6-4.5 6.4-.9z'

/** Τα αστέρια: γεμάτα όσα είναι η βαθμολογία, για τους αναγνώστες οθόνης ως κείμενο. */
export function Stars({ rating }: { rating: number }) {
  return (
    <p className="flex gap-0.5" aria-label={`${rating} στα 5 αστέρια`} role="img">
      {[1, 2, 3, 4, 5].map((value) => (
        <svg key={value} viewBox="0 0 24 24" className="size-5" aria-hidden="true">
          <path
            d={STAR}
            className={value <= rating ? 'fill-gasline' : 'fill-none stroke-rule-strong'}
            strokeWidth={1.4}
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </p>
  )
}

/** Ημερομηνία σε μορφή "Μάρτιος 2026". */
function monthYear(iso: string | null): string | null {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return new Intl.DateTimeFormat('el-GR', { month: 'long', year: 'numeric' }).format(date)
}

export function TestimonialCard({ item }: { item: TestimonialItem }) {
  const when = monthYear(item.publishedAt)
  return (
    <figure className="flex h-full flex-col rounded-card border border-rule bg-white p-6 text-night">
      <div className="flex items-center justify-between gap-3">
        {item.rating ? <Stars rating={item.rating} /> : <span />}
        {item.source === 'google' ? (
          <span className="rounded-control bg-paper px-2 py-0.5 text-sm text-steel">Google</span>
        ) : null}
      </div>
      <blockquote className="mt-4 flex-1 text-lg">
        <p>{item.quote}</p>
      </blockquote>
      <figcaption className="mt-6 border-t border-rule pt-4 text-sm">
        <span className="font-semibold">{item.name}</span>
        {item.area ? <span className="text-steel">, {item.area}</span> : null}
        {when ? <span className="block text-steel">{when}</span> : null}
        {item.service ? (
          <Link href={pathFor('services', item.service.slug)} className="mt-1 block w-fit">
            {item.service.title}
          </Link>
        ) : null}
        {item.project ? (
          <Link href={pathFor('projects', item.project.slug)} className="mt-1 block w-fit">
            Το έργο: {item.project.title}
          </Link>
        ) : null}
        {item.source === 'google' && item.sourceUrl ? (
          <a
            href={item.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 block w-fit"
          >
            Η αξιολόγηση στο Google
            <span className="sr-only"> (ανοίγει σε νέα καρτέλα)</span>
          </a>
        ) : null}
      </figcaption>
    </figure>
  )
}

export async function TestimonialsSection({
  block,
  ruled,
}: {
  block: TestimonialsBlock
  ruled: boolean
}) {
  const manual = block.source === 'manual'
  const ids = (block.testimonials ?? []).flatMap((item) => relationId(item) ?? [])
  if (manual && ids.length === 0) return null

  const limit = Math.min(Math.max(block.limit ?? 3, 1), 9)
  const [items, chrome] = await Promise.all([
    manual
      ? listTestimonials({ ids }).then((list) => orderByIds(list, ids))
      : listTestimonials({ limit, featured: block.source === 'featured' }),
    getSiteChrome(),
  ])
  if (items.length === 0) return null
  const reviewUrl = block.showReviewLink === false ? null : chrome.company.reviewUrl

  return (
    <Section
      title={block.title || undefined}
      intro={block.intro || undefined}
      tone={block.tone}
      ruled={ruled}
    >
      {IS_DEMO ? (
        <p className="-mt-4 mb-6 text-sm text-steel">Ενδεικτικές αξιολογήσεις (demo).</p>
      ) : null}
      <TestimonialsCarousel label="Λίστα αξιολογήσεων">
        {items.map((item) => (
          <li key={item.id} className={cn('w-[min(22rem,85%)] shrink-0 snap-start sm:w-[22rem]')}>
            <TestimonialCard item={item} />
          </li>
        ))}
      </TestimonialsCarousel>
      {reviewUrl ? (
        <div className="mt-8">
          <ButtonLink href={reviewUrl} external variant="outline" iconAfter="external">
            Αξιολογήστε μας
          </ButtonLink>
        </div>
      ) : null}
    </Section>
  )
}
