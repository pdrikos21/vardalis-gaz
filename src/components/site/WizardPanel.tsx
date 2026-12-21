/**
 * Ο οδηγός "Τι χρειάζομαι;" σε ένα σημείο του: η τρέχουσα ερώτηση ή το
 * αποτέλεσμα, και οι απαντήσεις που έχουν δοθεί ως τώρα.
 *
 * Κάθε απάντηση είναι ΣΥΝΔΕΣΜΟΣ προς την επόμενη διεύθυνση του οδηγού
 * (?odigos=...), όχι κουμπί με JavaScript: λειτουργεί σε κάθε browser, με
 * το "Πίσω", και η σελίδα ξαναποδίδεται στον server (μικρή, γρήγορη).
 *
 * Οι απαντήσεις που δόθηκαν σχεδιάζονται σαν διαδρομή σωλήνα (κάθετη
 * γραμμή με κόμβους), όπως στα σχέδια εγκαταστάσεων: δείχνει πού είστε
 * και πώς φτάσατε εκεί. Κάθε κόμβος έχει "Αλλαγή" για να γυρίσει κανείς.
 */
import Link from 'next/link'
import React from 'react'

import { ButtonLink, Card, Icon } from '@/components/ui'
import type { ServiceItem } from '@/lib/catalog'
import { cn } from '@/lib/cn'
import { pathFor } from '@/lib/routes'
import type { SiteChrome } from '@/lib/site-chrome'
import {
  GAS_SAFETY_STEPS,
  WIZARD_PATH,
  wizardHref,
  wizardInquiryHref,
  type WizardState,
} from '@/lib/wizard'

import { FocusOnChange } from './FocusOnChange'
import { TrackHit } from './VisitTracker'

type WizardPanelProps = {
  state: WizardState
  chrome: SiteChrome
  /** Οι υπηρεσίες του αποτελέσματος (πεδίο "Οδηγός" στο CMS). */
  services?: ServiceItem[]
  /** h2 στη δική του σελίδα, h3 μέσα σε block με δικό του τίτλο. */
  headingLevel?: 'h2' | 'h3'
  /** Χωρίς τη στήλη με τις απαντήσεις/εισαγωγή (block: έχει δική του εισαγωγή). */
  compact?: boolean
}

const STEP_HEADING_ID = 'wizard-step'

export function WizardPanel({
  state,
  chrome,
  services = [],
  headingLevel = 'h2',
  compact = false,
}: WizardPanelProps) {
  const Heading = headingLevel
  const stepNumber = state.trail.length + 1

  return (
    <div className={cn('grid gap-10', !compact && 'lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-14')}>
      {/* Η "διαδρομή" των απαντήσεων. Στο κινητό πάνω, στη μεγάλη οθόνη αριστερά. */}
      <div hidden={compact}>
        {state.trail.length > 0 ? (
          <>
            <p className="text-sm font-semibold text-steel">Οι απαντήσεις σας</p>
            <ol className="mt-3 border-l-2 border-pipe" data-testid="wizard-trail">
              {state.trail.map((step) => (
                <li key={step.changeHref} className="relative pb-5 pl-6 last:pb-0">
                  {/* Κόμβος πάνω στη γραμμή (διακοσμητικός). */}
                  <span
                    aria-hidden
                    className="absolute top-1.5 -left-[7px] size-3 rounded-full border-2 border-pipe bg-white"
                  />
                  <span className="block text-sm text-steel">{step.question}</span>
                  <span className="font-semibold text-night">{step.answer}</span>{' '}
                  <Link
                    href={step.changeHref}
                    scroll={false}
                    className="text-sm"
                    aria-label={`Αλλαγή απάντησης: ${step.question}`}
                  >
                    Αλλαγή
                  </Link>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <p className="text-steel">
            Απαντήστε σε δύο ή τρεις απλές ερωτήσεις. Δεν χρειάζεται να δώσετε στοιχεία.
          </p>
        )}
      </div>

      <div>
        <FocusOnChange targetId={STEP_HEADING_ID} changeKey={state.path.join('.')} />

        {state.status === 'question' ? (
          <>
            <p className="text-sm font-semibold text-steel tabular-nums">Ερώτηση {stepNumber}</p>
            <Heading id={STEP_HEADING_ID} tabIndex={-1} className="mt-1 scroll-mt-32 outline-none">
              {state.question.question}
            </Heading>
            {state.question.hint ? (
              <p className="mt-2 text-lg text-steel">{state.question.hint}</p>
            ) : null}

            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {state.question.answers.map((answer) => (
                <li key={answer.id}>
                  <Link
                    href={wizardHref([...state.path, answer.id])}
                    scroll={false}
                    className={cn(
                      'group flex h-full min-h-20 items-center justify-between gap-4 rounded-control border bg-white p-5 text-night no-underline',
                      'border-rule-strong transition-[border-color,box-shadow] duration-150 ease-precise',
                      'hover:border-pipe hover:shadow-[inset_0_0_0_1px_var(--color-pipe)]',
                    )}
                  >
                    <span>
                      <span className="block text-lg font-semibold">{answer.label}</span>
                      {answer.hint ? (
                        <span className="mt-0.5 block text-sm text-steel">{answer.hint}</span>
                      ) : null}
                    </span>
                    <Icon
                      name="arrow"
                      size={22}
                      className="shrink-0 text-pipe transition-transform duration-150 ease-precise group-hover:translate-x-1"
                    />
                  </Link>
                </li>
              ))}
            </ul>

            {state.trail.length > 0 ? (
              <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                <Link href={state.trail.at(-1)!.changeHref} scroll={false}>
                  Προηγούμενη ερώτηση
                </Link>
                <Link href={WIZARD_PATH} scroll={false}>
                  Από την αρχή
                </Link>
              </p>
            ) : null}
          </>
        ) : (
          <WizardResultView state={state} chrome={chrome} services={services} Heading={Heading} />
        )}
      </div>
    </div>
  )
}

function WizardResultView({
  state,
  chrome,
  services,
  Heading,
}: {
  state: Extract<WizardState, { status: 'result' }>
  chrome: SiteChrome
  services: ServiceItem[]
  Heading: 'h2' | 'h3'
}) {
  const { result } = state

  if (result.urgent) {
    // Επείγον: οδηγίες ασφαλείας και τηλέφωνο. Καμία φόρμα.
    const call = chrome.emergency ?? chrome.phone
    return (
      <div
        data-testid="wizard-result"
        className="rounded-card border-l-4 border-gasline bg-white p-6 sm:p-8"
      >
        {/* Μέτρηση: ο οδηγός έφτασε στο επείγον ("Μυρίζει αέριο"). */}
        <TrackHit type="wizard" label={result.id} />
        <Heading id={STEP_HEADING_ID} tabIndex={-1} className="scroll-mt-32 outline-none">
          {result.title}
        </Heading>
        <p className="mt-3 text-lg text-steel">{result.text}</p>
        <ol className="mt-6 grid list-decimal gap-3 pl-6 text-lg marker:font-semibold">
          {GAS_SAFETY_STEPS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <div className="mt-8 grid gap-3">
          {call ? (
            <ButtonLink
              href={call.href}
              variant="emergency"
              size="lg"
              icon="phone"
              className="sm:w-fit"
            >
              {chrome.emergency ? `Βλάβες 24/7: ${call.display}` : call.display}
            </ButtonLink>
          ) : null}
          <p className="text-steel">
            Καλέστε και τη γραμμή έκτακτης ανάγκης του διαχειριστή φυσικού αερίου της περιοχής σας
            (τη βρίσκετε στον λογαριασμό σας).
          </p>
        </div>
        <p className="mt-8 text-sm">
          <Link href={WIZARD_PATH}>Από την αρχή</Link>
        </p>
      </div>
    )
  }

  return (
    <div data-testid="wizard-result">
      {/* Μέτρηση: ο οδηγός έφτασε σε αποτέλεσμα (ποιο). */}
      <TrackHit type="wizard" label={result.id} />
      <p className="flex items-center gap-2 text-sm font-semibold text-meter-deep">
        <Icon name="check" size={18} />
        Αυτό σας ταιριάζει
      </p>
      <Heading id={STEP_HEADING_ID} tabIndex={-1} className="mt-1 scroll-mt-32 outline-none">
        {result.title}
      </Heading>
      <p className="mt-3 max-w-(--container-measure) text-lg text-steel">{result.text}</p>

      <div className="mt-8 flex flex-wrap gap-3">
        <ButtonLink href={wizardInquiryHref(state, services[0]?.slug)} size="lg" icon="mail">
          {result.kind === 'repair' ? 'Δηλώστε τη βλάβη' : 'Ζητήστε προσφορά'}
        </ButtonLink>
        {chrome.phone ? (
          <ButtonLink href={chrome.phone.href} variant="secondary" size="lg" icon="phone">
            {chrome.phone.display}
          </ButtonLink>
        ) : null}
      </div>

      {services.length > 0 ? (
        <div className="mt-12">
          <p className="font-semibold">Σχετικές υπηρεσίες</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {services.map((service) => (
              <Card
                key={service.id}
                title={service.title}
                href={pathFor('services', service.slug)}
                headingLevel="h3"
              >
                {service.excerpt ? <p>{service.excerpt}</p> : null}
              </Card>
            ))}
          </div>
        </div>
      ) : null}

      <p className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <Link href={state.trail.at(-1)!.changeHref} scroll={false}>
          Προηγούμενη ερώτηση
        </Link>
        <Link href={WIZARD_PATH} scroll={false}>
          Από την αρχή
        </Link>
      </p>
    </div>
  )
}
