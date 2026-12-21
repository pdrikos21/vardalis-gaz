/** Block "Κείμενο": ελεύθερο κείμενο από τον editor, σε άνετο πλάτος. */
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import React from 'react'

import { RichText } from '@/components/site/RichText'
import { Section } from '@/components/ui'
import type { ContentBlock } from '@/payload-types'

export function ContentSection({ block, ruled }: { block: ContentBlock; ruled: boolean }) {
  return (
    <Section title={block.title || undefined} tone={block.tone} ruled={ruled}>
      <RichText data={block.content as SerializedEditorState} />
    </Section>
  )
}
