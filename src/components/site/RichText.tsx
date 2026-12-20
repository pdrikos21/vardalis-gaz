/**
 * Κείμενο από τον editor του CMS (Lexical) -> HTML του site.
 *
 * Προσαρμογές πάνω στις προεπιλογές του Payload:
 *  - Τίτλος "H1" μέσα στο κείμενο γίνεται h2: η σελίδα έχει ήδη τον δικό της
 *    h1, και ένας δεύτερος μπερδεύει αναγνώστες οθόνης και Google.
 *  - Links προς σελίδες του site (υπηρεσία, έργο) βγαίνουν από το slug
 *    (lib/routes.ts): αν αλλάξει το slug, το link ακολουθεί μόνο του.
 *  - Εικόνες με το <Image> του Next.js (AVIF/WebP στο μέγεθος της οθόνης),
 *    με τη λεζάντα τους από τη βιβλιοθήκη πολυμέσων.
 *  - Χωρίς στοίχιση και εσοχές από τον editor: η εμφάνιση ακολουθεί πάντα
 *    το design system.
 * Η τυπογραφία του κειμένου είναι στην κλάση .rich-text (styles.css).
 */
import type {
  DefaultNodeTypes,
  SerializedHeadingNode,
  SerializedLinkNode,
  SerializedUploadNode,
} from '@payloadcms/richtext-lexical'
import {
  type JSXConverters,
  type JSXConvertersFunction,
  LinkJSXConverter,
  RichText as LexicalRichText,
} from '@payloadcms/richtext-lexical/react'
import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import Image from 'next/image'
import React from 'react'

import { cn } from '@/lib/cn'
import { toImage } from '@/lib/media'
import { isRoutedCollection, pathFor } from '@/lib/routes'

/** Link προς έγγραφο του CMS -> διαδρομή του site. */
function internalDocToHref({ linkNode }: { linkNode: SerializedLinkNode }): string {
  const doc = linkNode.fields.doc
  if (!doc || typeof doc.value !== 'object' || !isRoutedCollection(doc.relationTo)) return '/'
  const slug = doc.value.slug
  return typeof slug === 'string' && slug ? pathFor(doc.relationTo, slug) : '/'
}

const heading: JSXConverters<SerializedHeadingNode>['heading'] = ({ node, nodesToJSX }) => {
  const children = nodesToJSX({ nodes: node.children })
  const Tag = node.tag === 'h1' ? 'h2' : node.tag
  return <Tag>{children}</Tag>
}

const upload: JSXConverters<SerializedUploadNode>['upload'] = ({ node }) => {
  const image = toImage(node.value)
  if (!image) return null
  const caption =
    typeof node.value === 'object' && node.value && 'caption' in node.value
      ? (node.value.caption as string | null)
      : null
  return (
    <figure>
      <Image
        src={image.url}
        width={image.width}
        height={image.height}
        alt={image.alt}
        sizes="(min-width: 768px) 42rem, 100vw"
      />
      {caption ? <figcaption>{caption}</figcaption> : null}
    </figure>
  )
}

const converters: JSXConvertersFunction<DefaultNodeTypes> = ({ defaultConverters }) => ({
  ...defaultConverters,
  ...LinkJSXConverter({ internalDocToHref }),
  heading,
  upload,
})

export function RichText({
  data,
  className,
}: {
  data: SerializedEditorState | null | undefined
  className?: string
}) {
  if (!data?.root?.children?.length) return null
  return (
    <LexicalRichText
      data={data}
      converters={converters}
      disableIndent
      disableTextAlign
      className={cn('rich-text', className)}
    />
  )
}
