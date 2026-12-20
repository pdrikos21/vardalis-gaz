/**
 * Κάρτα έργου: φωτογραφία, τίτλος, "Περιοχή, έτος" και σύντομη περιγραφή.
 * Χρησιμοποιείται στη λίστα έργων και στα "σχετικά έργα" των σελίδων.
 */
import Image from 'next/image'
import React from 'react'

import { Card } from '@/components/ui'
import { formatYear } from '@/lib/catalog'
import type { ProjectCardData } from '@/lib/get-content'
import { toImage } from '@/lib/media'
import { pathFor } from '@/lib/routes'

export function ProjectCard({
  project,
  headingLevel = 'h3',
  eager = false,
}: {
  project: ProjectCardData
  headingLevel?: 'h2' | 'h3'
  /** Για τις πρώτες κάρτες μιας σελίδας (ορατές αμέσως): φόρτωση χωρίς καθυστέρηση. */
  eager?: boolean
}) {
  const image = toImage(project.coverImage, 'card')
  const meta = [project.area?.trim(), formatYear(project.completedAt)].filter(Boolean).join(', ')

  return (
    <Card
      title={project.title}
      href={pathFor('projects', project.slug ?? '')}
      headingLevel={headingLevel}
      meta={meta || undefined}
      media={
        image ? (
          <Image
            src={image.url}
            width={image.width}
            height={image.height}
            alt={image.alt}
            loading={eager ? 'eager' : 'lazy'}
            // Η κάρτα πιάνει 1/3 της οθόνης στο desktop, όλη την οθόνη στο κινητό.
            sizes="(min-width: 1024px) 24rem, (min-width: 640px) 50vw, 100vw"
            className="size-full object-cover"
          />
        ) : undefined
      }
    >
      {project.excerpt ? <p className="line-clamp-3">{project.excerpt}</p> : null}
    </Card>
  )
}
