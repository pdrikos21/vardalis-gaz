/**
 * Block "Έργα": κάρτες από το portfolio (τα πιο πρόσφατα, όσα έχουν
 * "Προβολή στην αρχική", ή επιλεγμένα). Μόνο δημοσιευμένα έργα. Αν δεν
 * υπάρχει κανένα, η ενότητα δεν εμφανίζεται.
 */
import React from 'react'

import { ProjectCard } from '@/components/site/ProjectCard'
import { ButtonLink, Section } from '@/components/ui'
import { PROJECTS_CRUMB, relationId } from '@/lib/catalog'
import { listProjects } from '@/lib/get-content'
import { orderByIds } from '@/lib/pages'
import type { ProjectGridBlock } from '@/payload-types'

export async function ProjectGridSection({
  block,
  ruled,
}: {
  block: ProjectGridBlock
  ruled: boolean
}) {
  const manual = block.source === 'manual'
  const ids = (block.projects ?? []).flatMap((project) => relationId(project) ?? [])
  if (manual && ids.length === 0) return null

  const { docs } = await listProjects(
    manual
      ? { ids, limit: ids.length }
      : {
          featured: block.source === 'featured',
          limit: Math.min(Math.max(block.limit ?? 3, 1), 9),
        },
  )
  const projects = manual ? orderByIds(docs, ids) : docs
  if (projects.length === 0) return null

  const night = block.tone === 'night'

  return (
    <Section
      title={block.title || undefined}
      intro={block.intro || undefined}
      tone={block.tone}
      ruled={ruled}
    >
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((project) => (
          <ProjectCard
            key={project.id}
            project={project}
            headingLevel={block.title ? 'h3' : 'h2'}
          />
        ))}
      </div>
      {block.showAllLink ? (
        <div className="mt-10">
          <ButtonLink
            href={PROJECTS_CRUMB.href}
            variant={night ? 'inverse' : 'secondary'}
            iconAfter="arrow"
          >
            Όλα τα έργα
          </ButtonLink>
        </div>
      ) : null}
    </Section>
  )
}
