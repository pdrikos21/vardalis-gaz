/**
 * Block "Μαρτυρίες": τα λόγια των πελατών σε κάρτες, με όνομα, περιοχή
 * και (αν υπάρχει) σύνδεσμο προς την υπηρεσία που έγινε. Χωρίς αστεράκια
 * και βαθμολογίες: τα αληθινά λόγια πείθουν περισσότερο από ένα "5/5".
 */
import Link from 'next/link'
import React from 'react'

import { Section } from '@/components/ui'
import { relationId } from '@/lib/catalog'
import { listTestimonials } from '@/lib/get-content'
import { orderByIds } from '@/lib/pages'
import { pathFor } from '@/lib/routes'
import type { TestimonialsBlock } from '@/payload-types'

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

  const items = manual
    ? orderByIds(await listTestimonials({ ids }), ids)
    : await listTestimonials({ limit: Math.min(Math.max(block.limit ?? 3, 1), 9) })
  if (items.length === 0) return null

  return (
    <Section
      title={block.title || undefined}
      intro={block.intro || undefined}
      tone={block.tone}
      ruled={ruled}
    >
      <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.id}>
            <figure className="flex h-full flex-col rounded-card border border-rule bg-white p-6 text-night">
              {/* Το ελληνικό εισαγωγικό (U+00AB), διακοσμητικό, στο χρώμα της ταυτότητας. */}
              <span aria-hidden className="font-heading text-5xl leading-none text-meter-deep">
                {'\u00ab'}
              </span>
              <blockquote className="mt-2 flex-1 text-lg">
                <p>{item.quote}</p>
              </blockquote>
              <figcaption className="mt-6 border-t border-rule pt-4 text-sm">
                <span className="font-semibold">{item.name}</span>
                {item.area ? <span className="text-steel">, {item.area}</span> : null}
                {item.service ? (
                  <Link href={pathFor('services', item.service.slug)} className="mt-1 block w-fit">
                    {item.service.title}
                  </Link>
                ) : null}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </Section>
  )
}
