/**
 * Σελίδα του Page Builder (/<slug>, π.χ. /etaireia): οι ενότητες (blocks)
 * της σελίδας, όπως τις έστησε ο συντάκτης στο CMS.
 *
 * - Η σελίδα που έχει οριστεί ως αρχική οδηγεί στο "/" (μία διεύθυνση ανά
 *   σελίδα για τη Google).
 * - Αν το slug δεν υπάρχει (ή είναι πρόχειρο): ανακατεύθυνση (παλιό URL ή
 *   slug που άλλαξε) ή σελίδα 404.
 */
import type { Metadata } from 'next'
import { permanentRedirect } from 'next/navigation'
import React from 'react'

import { RenderBlocks } from '@/components/blocks/RenderBlocks'
import { HOME_CRUMB } from '@/lib/catalog'
import { getPage, redirectOrNotFound } from '@/lib/get-content'
import { getSiteChrome } from '@/lib/get-site-chrome'
import { pageMetadata } from '@/lib/metadata'
import { heroOf } from '@/lib/pages'
import { toSearchString } from '@/lib/redirects'
import { pathFor } from '@/lib/routes'

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const page = await getPage(slug)
  if (!page) return {}
  const hero = heroOf(page)
  return pageMetadata({
    chrome: await getSiteChrome(),
    title: page.title,
    path: pathFor('pages', slug),
    meta: page.meta,
    description: hero?.lead,
    image: hero?.image,
  })
}

export default async function CmsPage({ params, searchParams }: Props) {
  const { slug } = await params
  const page = await getPage(slug)
  if (!page) return redirectOrNotFound(pathFor('pages', slug), toSearchString(await searchParams))

  const chrome = await getSiteChrome()
  if (page.id === chrome.homePageId) permanentRedirect('/')

  return (
    <RenderBlocks
      blocks={page.layout}
      chrome={chrome}
      title={page.title}
      crumbs={[HOME_CRUMB, { label: page.title, href: pathFor('pages', slug) }]}
      path={pathFor('pages', slug)}
    />
  )
}
