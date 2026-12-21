/**
 * Block "Αριθμοί": π.χ. "25+ χρόνια εμπειρίας", "600 εγκαταστάσεις".
 * Κάθε αριθμός "μετριέται" με τη γραμμή διάστασης (StatsCounter).
 */
import React from 'react'

import { Section } from '@/components/ui'
import type { StatsBlock } from '@/payload-types'

import { StatsCounter } from './StatsCounter'

export function StatsSection({ block, ruled }: { block: StatsBlock; ruled: boolean }) {
  const items = (block.items ?? []).map((item) => ({
    value: item.value,
    suffix: item.suffix?.trim() || null,
    label: item.label,
  }))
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
