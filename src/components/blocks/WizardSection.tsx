/**
 * Block "Οδηγός Τι χρειάζομαι;": η πρώτη ερώτηση του οδηγού μέσα σε μια
 * σελίδα. Κάθε απάντηση συνεχίζει στη σελίδα /ti-xreiazomai.
 */
import React from 'react'

import { WizardPanel } from '@/components/site/WizardPanel'
import { Section } from '@/components/ui'
import type { SiteChrome } from '@/lib/site-chrome'
import { resolveWizard } from '@/lib/wizard'
import type { WizardBlock } from '@/payload-types'

export function WizardSection({
  block,
  chrome,
  ruled,
}: {
  block: WizardBlock
  chrome: SiteChrome
  ruled: boolean
}) {
  return (
    <Section title={block.title} intro={block.intro || undefined} tone={block.tone} ruled={ruled}>
      <WizardPanel state={resolveWizard(null)} chrome={chrome} headingLevel="h3" compact />
    </Section>
  )
}
