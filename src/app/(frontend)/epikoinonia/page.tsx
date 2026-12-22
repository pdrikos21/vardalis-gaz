/**
 * Σελίδα "Επικοινωνία" (/epikoinonia): η φόρμα αιτήματος (προσφορά,
 * ερώτηση, βλάβη) και τα στοιχεία επικοινωνίας από το CMS.
 *
 * Η φόρμα προσυμπληρώνεται από τη διεύθυνση, π.χ. το κουμπί "Ζητήστε
 * προσφορά" μιας υπηρεσίας ανοίγει το /epikoinonia?eidos=prosfora&ypiresia=lebites.
 * Από τον οδηγό "Τι χρειάζομαι;" (&odigos=...) το μήνυμα ξεκινά με τις
 * απαντήσεις του επισκέπτη, ώστε να μη χρειαστεί να τις ξαναγράψει. Το
 * ίδιο από τον υπολογιστή εξοικονόμησης (&ypologismos=...): τα στοιχεία
 * του και η εκτίμηση εξοικονόμησης.
 */
import type { Metadata } from 'next'
import React from 'react'

import { InquiryForm } from '@/components/site/InquiryForm'
import { OpenStatus } from '@/components/site/OpenStatus'
import { PageHeader } from '@/components/site/PageHeader'
import { ButtonLink, Container, Icon } from '@/components/ui'
import { HOME_CRUMB } from '@/lib/catalog'
import { env } from '@/lib/env'
import { getSavingsSettings, listServices } from '@/lib/get-content'
import { getSiteChrome } from '@/lib/get-site-chrome'
import { CONTACT_PATH, kindFromParam } from '@/lib/inquiry'
import { pageMetadata } from '@/lib/metadata'
import { formatOpeningHours } from '@/lib/openingHours'
import { parseSavingsInput, SAVINGS_PARAM, savingsSummary } from '@/lib/savings'
import { createFormToken } from '@/lib/spam'
import { resolveWizard, WIZARD_PARAM, wizardSummary } from '@/lib/wizard'

import { sendInquiry } from './actions'

const TITLE = 'Επικοινωνία'
const LEAD =
  'Ζητήστε προσφορά, κάντε μια ερώτηση ή δηλώστε μια βλάβη. Συμπληρώστε τη φόρμα ή καλέστε μας.'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

/** Η πρώτη τιμή μιας παραμέτρου της διεύθυνσης. */
function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    chrome: await getSiteChrome(),
    title: TITLE,
    path: CONTACT_PATH,
    description: LEAD,
  })
}

export default async function ContactPage({ searchParams }: { searchParams: SearchParams }) {
  const [chrome, services, params, savings] = await Promise.all([
    getSiteChrome(),
    listServices(),
    searchParams,
    getSavingsSettings(),
  ])
  // Οι απαντήσεις του οδηγού: ΜΟΝΟ αν η διαδρομή είναι ολόκληρη και σωστή.
  const wizard = resolveWizard(first(params[WIZARD_PARAM]))
  const fromWizard = wizard.status === 'result' && !wizard.result.urgent ? wizard : null
  // Τα στοιχεία του υπολογιστή εξοικονόμησης: ΜΟΝΟ αν είναι έγκυρα. Η
  // περίληψη φτιάχνεται εδώ, με τις τιμές του CMS, όχι από κείμενο της διεύθυνσης.
  const fromSavings = parseSavingsInput(first(params[SAVINGS_PARAM]))
  const defaultMessage = fromSavings
    ? `${savingsSummary(fromSavings, savings)}\n\n`
    : fromWizard
      ? `${wizardSummary(fromWizard.trail)}\n\n`
      : undefined
  const kind = kindFromParam(first(params.eidos)) ?? fromWizard?.result.kind ?? ('quote' as const)
  // Μόνο υπαρκτή υπηρεσία προσυμπληρώνεται (όχι ό,τι γράψει κανείς στη διεύθυνση).
  const serviceSlug = first(params.ypiresia)
  const service = services.find((item) => item.slug === serviceSlug)?.slug ?? null
  const { phone, phones, emergency, emails, address } = chrome
  const hours = formatOpeningHours(chrome.hours)

  return (
    <>
      <PageHeader
        crumbs={[HOME_CRUMB, { label: TITLE, href: CONTACT_PATH }]}
        title={TITLE}
        lead={LEAD}
      >
        {phone || emergency ? (
          <div className="flex flex-wrap gap-3">
            {phone ? (
              <ButtonLink href={phone.href} size="lg" icon="phone">
                {phone.display}
              </ButtonLink>
            ) : null}
            {emergency ? (
              <ButtonLink href={emergency.href} variant="emergency" size="lg" icon="phone">
                Βλάβες 24/7: {emergency.display}
              </ButtonLink>
            ) : null}
          </div>
        ) : null}
      </PageHeader>

      <Container className="grid gap-14 py-14 sm:py-16 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-16">
        <section aria-labelledby="inquiry-heading">
          <h2 id="inquiry-heading">Στείλτε μας μήνυμα</h2>
          <p className="mt-3 mb-8 max-w-(--container-measure) text-lg text-steel">
            Πείτε μας τι χρειάζεστε και πού. Θα σας καλέσουμε για να το δούμε μαζί.
          </p>
          <InquiryForm
            action={sendInquiry}
            token={createFormToken(env.PAYLOAD_SECRET)}
            services={services.map((item) => ({ slug: item.slug, title: item.title }))}
            defaultKind={kind}
            defaultService={service}
            defaultMessage={defaultMessage}
            emergency={emergency}
            page={CONTACT_PATH}
          />
        </section>

        <aside aria-labelledby="contact-details-heading" className="lg:pt-2">
          <h2 id="contact-details-heading" className="text-2xl">
            Στοιχεία επικοινωνίας
          </h2>
          <ul className="mt-6 grid gap-5">
            {phones.map((item) => (
              <li key={item.href} className="flex items-start gap-3">
                <Icon name="phone" size={20} className="mt-0.5 shrink-0 text-steel" />
                <span>
                  {item.label ? (
                    <span className="block text-sm text-steel">{item.label}</span>
                  ) : null}
                  <a href={item.href} className="font-semibold">
                    {item.display}
                  </a>
                </span>
              </li>
            ))}
            {emails.map((entry) => (
              <li key={entry.email} className="flex items-start gap-3">
                <Icon name="mail" size={20} className="mt-0.5 shrink-0 text-steel" />
                <span className="min-w-0">
                  {entry.label ? (
                    <span className="block text-sm text-steel">{entry.label}</span>
                  ) : null}
                  <a href={`mailto:${entry.email}`} className="break-all">
                    {entry.email}
                  </a>
                </span>
              </li>
            ))}
            {address ? (
              <li className="flex items-start gap-3">
                <Icon name="pin" size={20} className="mt-0.5 shrink-0 text-steel" />
                <span>
                  <address className="not-italic">
                    {address.street ? <span className="block">{address.street}</span> : null}
                    {[address.postalCode, address.city].filter(Boolean).join(' ')}
                  </address>
                  {address.mapUrl ? (
                    <a
                      href={address.mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-block text-sm"
                    >
                      Οδηγίες στον χάρτη
                    </a>
                  ) : null}
                </span>
              </li>
            ) : null}
          </ul>

          {hours.length > 0 ? (
            <div className="mt-8 border-t border-rule pt-6">
              <h3 className="text-lg">Ωράριο</h3>
              <div className="mt-3 text-sm">
                <OpenStatus hours={chrome.hours} />
              </div>
              <dl className="mt-4 grid gap-3">
                {hours.map((row) => (
                  <div key={row.days} className="flex justify-between gap-4">
                    <dt className="text-steel">{row.days}</dt>
                    <dd className="font-semibold tabular-nums">{row.hours}</dd>
                  </div>
                ))}
              </dl>
              {chrome.hoursNote ? (
                <p className="mt-4 text-sm text-steel">{chrome.hoursNote}</p>
              ) : null}
            </div>
          ) : null}
        </aside>
      </Container>
    </>
  )
}
