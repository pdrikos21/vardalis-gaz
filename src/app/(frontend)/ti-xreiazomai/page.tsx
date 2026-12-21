/**
 * Σελίδα "Τι χρειάζομαι;" (/ti-xreiazomai): ο οδηγός που, με δύο-τρεις
 * ερωτήσεις, καταλήγει στη σωστή υπηρεσία και σε έτοιμη αίτηση προσφοράς.
 *
 * Η θέση στον οδηγό είναι στη διεύθυνση (?odigos=...). Για τη Google
 * υπάρχει ΜΙΑ σελίδα: όλα τα βήματα δείχνουν (canonical) στη βασική
 * διεύθυνση, ώστε να μη θεωρηθούν δεκάδες "ίδιες" σελίδες.
 */
import type { Metadata } from 'next'
import React from 'react'

import { PageHeader } from '@/components/site/PageHeader'
import { WizardPanel } from '@/components/site/WizardPanel'
import { Container } from '@/components/ui'
import { HOME_CRUMB } from '@/lib/catalog'
import { listWizardServices } from '@/lib/get-content'
import { getSiteChrome } from '@/lib/get-site-chrome'
import { pageMetadata } from '@/lib/metadata'
import { resolveWizard, WIZARD_PARAM, WIZARD_PATH } from '@/lib/wizard'

const TITLE = 'Τι χρειάζομαι;'
const LEAD =
  'Δεν ξέρετε ποια υπηρεσία σας ταιριάζει; Απαντήστε σε λίγες απλές ερωτήσεις και θα σας πούμε, με έτοιμη την αίτηση προσφοράς.'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    chrome: await getSiteChrome(),
    title: TITLE,
    path: WIZARD_PATH,
    description: LEAD,
  })
}

export default async function WizardPage({ searchParams }: { searchParams: SearchParams }) {
  const [chrome, params] = await Promise.all([getSiteChrome(), searchParams])
  const raw = params[WIZARD_PARAM]
  const state = resolveWizard(Array.isArray(raw) ? raw[0] : raw)
  // Οι υπηρεσίες του CMS που ταιριάζουν στο αποτέλεσμα (πεδίο "Οδηγός").
  const services =
    state.status === 'result' && !state.result.urgent
      ? await listWizardServices(state.result.id)
      : []

  return (
    <>
      <PageHeader
        crumbs={[HOME_CRUMB, { label: TITLE, href: WIZARD_PATH }]}
        title={TITLE}
        lead={LEAD}
      />
      <Container className="py-14 sm:py-16">
        <WizardPanel state={state} chrome={chrome} services={services} />
      </Container>
    </>
  )
}
