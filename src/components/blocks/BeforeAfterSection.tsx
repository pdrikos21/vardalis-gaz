/**
 * Block "Πριν και μετά": το slider σύγκρισης ενός έργου, με σύνδεσμο προς
 * τη σελίδα του. Αν το έργο δεν είναι δημοσιευμένο ή δεν έχει και τις δύο
 * φωτογραφίες, η ενότητα δεν εμφανίζεται.
 */
import Link from 'next/link'
import React from 'react'

import { BeforeAfterSlider } from '@/components/site/BeforeAfterSlider'
import { Section } from '@/components/ui'
import { formatYear, relationId } from '@/lib/catalog'
import { getProjectById } from '@/lib/get-content'
import { toImage } from '@/lib/media'
import { pathFor } from '@/lib/routes'
import type { BeforeAfterBlock } from '@/payload-types'

export async function BeforeAfterSection({
  block,
  ruled,
}: {
  block: BeforeAfterBlock
  ruled: boolean
}) {
  const id = relationId(block.project)
  const project = id ? await getProjectById(id) : null
  const before = toImage(project?.beforeAfter?.before)
  const after = toImage(project?.beforeAfter?.after)
  if (!project?.slug || !before || !after) return null

  const meta = [project.area?.trim(), formatYear(project.completedAt)].filter(Boolean).join(', ')

  return (
    <Section
      title={block.title || undefined}
      intro={block.intro || undefined}
      tone={block.tone}
      ruled={ruled}
    >
      <figure className="max-w-4xl">
        <BeforeAfterSlider before={before} after={after} />
        <figcaption className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <Link href={pathFor('projects', project.slug)} className="font-semibold">
            {project.title}
          </Link>
          {meta ? (
            <span className="text-sm text-steel in-[.on-night]:text-steel-night">{meta}</span>
          ) : null}
        </figcaption>
      </figure>
    </Section>
  )
}
