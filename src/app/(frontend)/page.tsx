/**
 * Η αρχική σελίδα (/).
 *
 * - Αν στις Ρυθμίσεις site έχει οριστεί (δημοσιευμένη) "Αρχική σελίδα" του
 *   Page Builder, εμφανίζονται οι ενότητές της.
 * - Αλλιώς, μια απλή σελίδα "υπό κατασκευή", ώστε το site να μην είναι
 *   ποτέ άδειο.
 */
import type { Metadata } from 'next'
import React from 'react'

import { RenderBlocks } from '@/components/blocks/RenderBlocks'
import { getPageById } from '@/lib/get-content'
import { getSiteChrome } from '@/lib/get-site-chrome'
import { pageMetadata } from '@/lib/metadata'
import { heroOf } from '@/lib/pages'
import type { SiteChrome } from '@/lib/site-chrome'

/** Ο τίτλος της αρχικής: "Vardalis Gaz | Energy solutions". */
const homeTitle = (chrome: SiteChrome) =>
  chrome.tagline ? `${chrome.siteName} | ${chrome.tagline}` : chrome.siteName

async function homePage() {
  const chrome = await getSiteChrome()
  const page = chrome.homePageId ? await getPageById(chrome.homePageId) : null
  return { chrome, page }
}

export async function generateMetadata(): Promise<Metadata> {
  const { chrome, page } = await homePage()
  // Η επίσημη διεύθυνση της αρχικής (canonical): χωρίς παραμέτρους (?utm=...).
  if (!page) return { alternates: { canonical: '/' } }
  const hero = heroOf(page)
  return pageMetadata({
    chrome,
    title: page.title,
    fullTitle: homeTitle(chrome),
    path: '/',
    meta: page.meta,
    description: hero?.lead,
    image: hero?.image,
  })
}

/** Προσωρινή σελίδα, μέχρι να οριστεί αρχική στο CMS. */
function ComingSoon() {
  return (
    <section
      aria-labelledby="placeholder-title"
      className="mx-auto flex min-h-svh max-w-(--container-page) flex-col justify-center px-5 py-16 sm:px-8"
    >
      <p className="mb-6 text-lg font-semibold text-pipe">Vardalis Gaz</p>
      <h1 id="placeholder-title" className="max-w-[16ch] text-night">
        Ο νέος μας ιστότοπος είναι υπό κατασκευή
      </h1>
      <p className="mt-6 max-w-(--container-measure) text-lg text-steel">
        Εγκαταστάσεις φυσικού αερίου, θέρμανσης και υδραυλικών. Σύντομα κοντά σας.
      </p>
    </section>
  )
}

export default async function HomePage() {
  const { chrome, page } = await homePage()
  if (!page) return <ComingSoon />
  return <RenderBlocks blocks={page.layout} chrome={chrome} title={page.title} />
}
