/**
 * Block "Κάρτες κατηγοριών" ("Τι χρειάζεστε;", κύμα 9.12): έως 4 μεγάλες
 * κάρτες με εικονίδιο, μία για κάθε κύρια κατηγορία υπηρεσιών. Τίτλος,
 * περιγραφή και σύνδεσμος έρχονται από την κατηγορία στο CMS. Κατηγορία που
 * δεν υπάρχει πια παραλείπεται, και χωρίς καμία κάρτα η ενότητα δεν
 * εμφανίζεται (όχι άδειο κουτί).
 */
import React from 'react'

import { Card, Section } from '@/components/ui'
import type { IconName } from '@/components/ui/Icon'
import { relationId } from '@/lib/catalog'
import { listCategories } from '@/lib/get-content'
import { pathFor } from '@/lib/routes'
import type { CategoryCardsBlock } from '@/payload-types'

export async function CategoryCardsSection({
  block,
  ruled,
}: {
  block: CategoryCardsBlock
  ruled: boolean
}) {
  const categories = await listCategories()
  const byId = new Map(categories.map((category) => [category.id, category]))
  const cards = (block.items ?? []).flatMap((item) => {
    const id = relationId(item.category)
    const category = id ? byId.get(id) : undefined
    return category ? [{ key: item.id ?? String(category.id), category, icon: item.icon }] : []
  })
  if (cards.length === 0) return null

  return (
    <Section
      title={block.title || undefined}
      intro={block.intro || undefined}
      tone={block.tone}
      ruled={ruled}
    >
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ key, category, icon }) => (
          <Card
            key={key}
            title={category.title}
            href={pathFor('service-categories', category.slug)}
            icon={icon as IconName}
            headingLevel={block.title ? 'h3' : 'h2'}
            className="min-h-56"
          >
            {category.description ? <p>{category.description}</p> : null}
          </Card>
        ))}
      </div>
    </Section>
  )
}
