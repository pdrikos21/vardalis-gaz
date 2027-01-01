/**
 * Block "Αριθμοί": π.χ. "40 χρόνια εμπειρίας", "600 εγκαταστάσεις".
 * Κάθε αριθμός "μετριέται" με τη γραμμή διάστασης (StatsCounter).
 *
 * Κύμα 9.14: οι αυτόματοι αριθμοί (πηγή) υπολογίζονται εδώ: τα χρόνια από
 * το έτος ίδρυσης, τα έργα, οι υπηρεσίες και οι προμηθευτές από το CMS. Ένας
 * αυτόματος αριθμός χωρίς δεδομένα (π.χ. χωρίς έτος ίδρυσης) παραλείπεται.
 */
import React from 'react'

import { Section } from '@/components/ui'
import { yearsSince } from '@/lib/company-years'
import { countContent } from '@/lib/get-content'
import { getSiteChrome } from '@/lib/get-site-chrome'
import type { StatsBlock } from '@/payload-types'

import { StatsCounter } from './StatsCounter'

export async function StatsSection({ block, ruled }: { block: StatsBlock; ruled: boolean }) {
  const list = block.items ?? []
  const automatic = list.some((item) => item.source && item.source !== 'manual')
  const [chrome, counts] = automatic
    ? await Promise.all([getSiteChrome(), countContent()])
    : [null, null]

  const items = list.flatMap((item) => {
    const source = item.source ?? 'manual'
    let value: number | null = null
    if (source === 'manual') value = typeof item.value === 'number' ? item.value : null
    else if (source === 'years')
      value = yearsSince(chrome?.company.foundedYear, chrome?.company.foundedOn)
    else value = counts?.[source] ?? null
    if (value === null || (source !== 'manual' && value === 0)) return []
    return [{ value, suffix: item.suffix?.trim() || null, label: item.label }]
  })
  if (items.length === 0) return null

  return (
    <Section
      title={block.title || undefined}
      intro={block.intro || undefined}
      tone={block.tone}
      ruled={ruled}
    >
      <StatsCounter items={items} />
    </Section>
  )
}
