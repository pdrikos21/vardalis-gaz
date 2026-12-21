/**
 * Η σελίδα ενός "Νομικού κειμένου" (Πολιτική απορρήτου, Όροι χρήσης).
 *
 * Το κείμενο έρχεται από το CMS (Ρυθμίσεις > Νομικά κείμενα) και οι
 * {θέσεις} του συμπληρώνονται εδώ: στοιχεία της εταιρείας από το
 * "Επικοινωνία & ωράριο", χρόνοι διατήρησης από τον κώδικα (lib/legal.ts).
 */
import type { Metadata } from 'next'
import React from 'react'

import { Container } from '@/components/ui'
import { HOME_CRUMB } from '@/lib/catalog'
import { getLegalDocument } from '@/lib/get-content'
import { getSiteChrome } from '@/lib/get-site-chrome'
import { fillPlaceholders, LEGAL_DOCS, legalValues, type LegalKind } from '@/lib/legal'
import { pageMetadata } from '@/lib/metadata'

import { PageHeader } from './PageHeader'
import { RichText } from './RichText'

const LEADS: Record<LegalKind, string> = {
  privacy: 'Ποια στοιχεία συλλέγει το site, γιατί, για πόσο τα κρατάμε και ποια δικαιώματα έχετε.',
  terms: 'Οι όροι για τη χρήση του site και των πληροφοριών του.',
}

/** "21/12/2026" (ημερομηνία Ελλάδας). */
function formatDate(value: string): string {
  return new Intl.DateTimeFormat('el-GR', {
    timeZone: 'Europe/Athens',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(value))
}

export async function legalMetadata(kind: LegalKind): Promise<Metadata> {
  const { title, path } = LEGAL_DOCS[kind]
  return pageMetadata({ chrome: await getSiteChrome(), title, path, description: LEADS[kind] })
}

export async function LegalPage({ kind }: { kind: LegalKind }) {
  const [chrome, legal] = await Promise.all([getSiteChrome(), getLegalDocument(kind)])
  const { title, path } = LEGAL_DOCS[kind]
  const content = legal.content ? fillPlaceholders(legal.content, legalValues(chrome)) : null

  return (
    <>
      <PageHeader
        crumbs={[HOME_CRUMB, { label: title, href: path }]}
        title={title}
        lead={LEADS[kind]}
        measure={<>Τελευταία ενημέρωση: {formatDate(legal.updatedOn)}</>}
      />
      <Container className="py-16 sm:py-20">
        <RichText data={content} />
      </Container>
    </>
  )
}
