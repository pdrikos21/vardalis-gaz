'use client'

/**
 * Η φόρμα επικοινωνίας: αίτηση προσφοράς, ερώτηση ή βλάβη.
 *
 * Πώς δουλεύει:
 *  - Στέλνει τα στοιχεία σε Server Action (useActionState). Λειτουργεί και
 *    ΧΩΡΙΣ JavaScript (π.χ. αργό κινητό, πριν φορτώσει η σελίδα): τότε η
 *    σελίδα απλώς ξαναφορτώνει με το αποτέλεσμα.
 *  - Ο έλεγχος που μετρά γίνεται στον server. Στον browser μόνο τα βασικά
 *    (required, μέγιστο μήκος), για άμεση βοήθεια.
 *  - Μετά από σφάλμα: τα στοιχεία μένουν στη θέση τους, ένα πλαίσιο λέει τι
 *    να διορθωθεί και η εστίαση πηγαίνει στο πρώτο λάθος πεδίο.
 *  - Μετά την επιτυχία: η φόρμα αντικαθίσταται από την επιβεβαίωση, που
 *    παίρνει την εστίαση (ο αναγνώστης οθόνης τη διαβάζει αμέσως).
 *
 * Προστασία από spam χωρίς CAPTCHA (src/lib/spam.ts): ένα κρυφό πεδίο-παγίδα
 * και ένα υπογεγραμμένο "εισιτήριο" χρόνου. Ο επισκέπτης δεν βλέπει τίποτα.
 */
import Link from 'next/link'
import React, { useActionState, useEffect, useRef, useState } from 'react'

import { Button, ButtonLink, Field, Icon } from '@/components/ui'
import { cn } from '@/lib/cn'
import { IS_DEMO } from '@/lib/demo'
import {
  INQUIRY_KIND_HINTS,
  INQUIRY_KIND_LABELS,
  INQUIRY_KINDS,
  INQUIRY_LIMITS,
  newRequestId,
  REQUEST_ID_FIELD,
  type InquiryKind,
  type InquiryState,
} from '@/lib/inquiry'
import { LEGAL_DOCS } from '@/lib/legal'
import type { PhoneLink } from '@/lib/site-chrome'

import { sendHit } from './VisitTracker'

type InquiryAction = (state: InquiryState, formData: FormData) => Promise<InquiryState>

type InquiryFormProps = {
  /** Η Server Action που καταχωρίζει το αίτημα. */
  action: InquiryAction
  /** Το αρχικό "εισιτήριο" της φόρμας (το φτιάχνει ο server). */
  token: string
  /** Οι υπηρεσίες για τη λίστα "Υπηρεσία". */
  services: Array<{ slug: string; title: string }>
  defaultKind?: InquiryKind
  defaultService?: string | null
  /** Αρχικό κείμενο του μηνύματος (π.χ. οι απαντήσεις του οδηγού). */
  defaultMessage?: string
  /** Η γραμμή βλαβών, για την επιλογή "Βλάβη". */
  emergency?: PhoneLink | null
  /** Η σελίδα όπου βρίσκεται η φόρμα (γράφεται στο αίτημα). */
  page: string
}

/** Τι να γράψει ο επισκέπτης στο μήνυμα, ανάλογα με το είδος. */
const MESSAGE_HINTS: Record<InquiryKind, string> = {
  quote:
    'Τι θέλετε να γίνει; Βοηθούν: είδος κτιρίου (διαμέρισμα, μονοκατοικία), τετραγωνικά και τι υπάρχει σήμερα.',
  question: 'Γράψτε την ερώτησή σας. Αν αφορά κάποια συσκευή, πείτε μας τη μάρκα και το μοντέλο.',
  repair:
    'Τι συμβαίνει; Π.χ. "ο λέβητας δεν ανάβει, δείχνει σφάλμα E10". Μάρκα και μοντέλο βοηθούν.',
}

export function InquiryForm({
  action,
  token,
  services,
  defaultKind = 'quote',
  defaultService = null,
  defaultMessage,
  emergency = null,
  page,
}: InquiryFormProps) {
  const [state, formAction, pending] = useActionState(action, {
    status: 'idle',
    token,
    attempt: 0,
  })
  // Το είδος που διάλεξε ο επισκέπτης: αλλάζει τη βοήθεια του μηνύματος
  // και δείχνει τη γραμμή βλαβών όταν διαλέξει κανείς "Βλάβη".
  const [kind, setKind] = useState<InquiryKind>(defaultKind)
  const formRef = useRef<HTMLFormElement>(null)
  const requestIdRef = useRef<HTMLInputElement>(null)
  const alertRef = useRef<HTMLDivElement>(null)
  const successRef = useRef<HTMLDivElement>(null)

  // Στο στατικό demo (lib/demo.ts) δεν υπάρχει server: η αποστολή δεν
  // γίνεται και εμφανίζεται μήνυμα στη θέση της.
  const [demoBlocked, setDemoBlocked] = useState(false)

  const values = state.values ?? {}
  const errors = state.errors ?? {}
  const errorCount = Object.keys(errors).length

  // Μετά από κάθε αποστολή, η εστίαση πηγαίνει εκεί που πρέπει να δει ο επισκέπτης.
  useEffect(() => {
    if (state.status === 'success') {
      successRef.current?.focus()
      // Κύμα 9.14: μέτρηση "αίτημα από τη φόρμα" (χωρίς κανένα στοιχείο του επισκέπτη).
      sendHit('contact')
    } else if (state.status === 'error') {
      const invalid = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')
      ;(invalid ?? alertRef.current)?.focus()
    }
  }, [state])

  if (state.status === 'success') {
    return (
      <div
        ref={successRef}
        tabIndex={-1}
        role="status"
        data-testid="inquiry-success"
        className="rounded-card border border-rule bg-white p-6 outline-none sm:p-8"
      >
        <p className="flex items-center gap-3 text-xl font-semibold text-night">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-meter text-night">
            <Icon name="check" size={22} />
          </span>
          Λάβαμε το αίτημά σας
        </p>
        <div className="mt-5 grid gap-2 text-lg">
          {state.reference ? (
            <p>
              Αριθμός αιτήματος: <strong className="tabular-nums">{state.reference}</strong>
            </p>
          ) : null}
          {state.phone ? (
            <p>
              Θα επικοινωνήσουμε μαζί σας στο{' '}
              <strong className="tabular-nums">{state.phone}</strong>.
            </p>
          ) : (
            <p>Θα επικοινωνήσουμε μαζί σας σύντομα.</p>
          )}
          {state.email ? (
            <p className="text-steel">
              Στείλαμε επιβεβαίωση στο <span className="break-all">{state.email}</span>.
            </p>
          ) : null}
        </div>
        {emergency ? (
          <p className="mt-6 border-t border-rule pt-5 text-steel">
            Κάτι επείγει; Καλέστε τη γραμμή βλαβών:{' '}
            <a href={emergency.href} className="font-semibold">
              {emergency.display}
            </a>
          </p>
        ) : null}
      </div>
    )
  }

  return (
    // noValidate: τα μηνύματα λάθους είναι τα δικά μας (ελληνικά, ίδια παντού),
    // όχι τα "συννεφάκια" του browser. Το required μένει για τους αναγνώστες οθόνης.
    <form
      ref={formRef}
      action={formAction}
      noValidate
      className="relative grid gap-7"
      onSubmit={(event) => {
        if (IS_DEMO) {
          event.preventDefault()
          setDemoBlocked(true)
          return
        }
        // Κωδικός αποστολής (κύμα 9.12): μπαίνει στην πρώτη αποστολή και
        // μένει ίδιος σε κάθε ξαναπάτημα (διπλό κλικ, επανάληψη), ώστε το
        // αίτημα να σωθεί ΜΙΑ φορά. Το React διαβάζει τη φόρμα ΜΕΤΑ από αυτό.
        const input = requestIdRef.current
        if (input && !input.value) input.value = newRequestId()
      }}
    >
      {demoBlocked ? (
        <p
          role="status"
          data-testid="inquiry-demo"
          className="rounded-control border border-rule bg-white p-4 font-semibold text-night"
        >
          Αυτό είναι demo: η φόρμα δεν στέλνει μηνύματα.
        </p>
      ) : null}
      {state.status === 'error' ? (
        <div
          ref={alertRef}
          tabIndex={-1}
          role="alert"
          className="rounded-control border border-error bg-white p-4 outline-none"
        >
          <p className="flex items-start gap-2 font-semibold text-error">
            <Icon name="alert" size={20} className="mt-0.5 shrink-0" />
            <span>
              {errorCount > 0
                ? errorCount === 1
                  ? 'Ένα πεδίο χρειάζεται διόρθωση.'
                  : `${errorCount} πεδία χρειάζονται διόρθωση.`
                : state.message}
            </span>
          </p>
        </div>
      ) : null}

      {/* Το "εισιτήριο" και η σελίδα: κρυφά, τα ελέγχει ο server. */}
      <input type="hidden" name="token" value={state.token} />
      <input ref={requestIdRef} type="hidden" name={REQUEST_ID_FIELD} defaultValue="" />
      <input type="hidden" name="page" value={page} />

      {/*
        Παγίδα για bots: εκτός οθόνης και κρυφή από αναγνώστες οθόνης
        (aria-hidden) και πληκτρολόγιο (tabIndex -1). Ο άνθρωπος δεν τη
        βλέπει ποτέ. Αν συμπληρωθεί, το αίτημα πετιέται αθόρυβα.
      */}
      <div aria-hidden="true" className="absolute top-0 -left-[10000px] h-px w-px overflow-hidden">
        <label htmlFor="inquiry-website">Αφήστε αυτό το πεδίο κενό</label>
        <input id="inquiry-website" type="text" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      {/*
        key: μετά από κάθε αποστολή το React "καθαρίζει" τη φόρμα. Με νέο key
        οι επιλογές ξαναστήνονται με ό,τι είχε διαλέξει ο επισκέπτης, ώστε
        να μη γυρίσουν στην αρχική επιλογή της σελίδας.
      */}
      <fieldset key={`kind-${state.attempt}`}>
        <legend className="font-semibold">Τι χρειάζεστε;</legend>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {INQUIRY_KINDS.map((option) => (
            <label
              key={option}
              className={cn(
                'relative flex cursor-pointer flex-col gap-1 rounded-control border bg-white p-4',
                'transition-[border-color,box-shadow] duration-150 ease-precise',
                // Επιλεγμένο: μπλε περίγραμμα, πιο παχύ (όχι μόνο χρώμα).
                'border-rule-strong has-checked:border-pipe has-checked:shadow-[inset_0_0_0_1px_var(--color-pipe)]',
                // Εστίαση με πληκτρολόγιο: το περίγραμμα εστίασης του site.
                'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-(--focus-color)',
              )}
            >
              <span className="flex items-center gap-2.5 font-semibold text-night">
                <input
                  type="radio"
                  name="kind"
                  value={option}
                  defaultChecked={kind === option}
                  onChange={() => setKind(option)}
                  className="size-5 shrink-0 accent-pipe"
                />
                {INQUIRY_KIND_LABELS[option]}
              </span>
              <span className="pl-7.5 text-sm text-steel">{INQUIRY_KIND_HINTS[option]}</span>
            </label>
          ))}
        </div>
        {errors.kind ? (
          <p className="mt-2 text-sm font-semibold text-error">{errors.kind}</p>
        ) : null}
      </fieldset>

      {kind === 'repair' && emergency ? (
        <div
          data-testid="inquiry-emergency"
          className="flex flex-col gap-4 rounded-control border-l-4 border-gasline bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <p>
            <strong>Επείγουσα βλάβη ή μυρωδιά αερίου;</strong> Μην περιμένετε απάντηση: καλέστε τώρα
            τη γραμμή βλαβών.
          </p>
          <ButtonLink href={emergency.href} variant="emergency" icon="phone" className="shrink-0">
            {emergency.display}
          </ButtonLink>
        </div>
      ) : null}

      {/* key: μετά από κάθε αποστολή τα πεδία ξαναγεμίζουν με ό,τι είχε γραφτεί. */}
      <div key={state.attempt} className="grid gap-6">
        <div className="grid gap-6 sm:grid-cols-2">
          <Field
            label="Ονοματεπώνυμο"
            name="name"
            required
            autoComplete="name"
            hint="Ή η επωνυμία της εταιρείας σας."
            maxLength={INQUIRY_LIMITS.name.max}
            defaultValue={values.name}
            error={errors.name}
          />
          <Field
            label="Τηλέφωνο"
            name="phone"
            type="tel"
            required
            autoComplete="tel"
            hint="Θα σας καλέσουμε εμείς."
            maxLength={40}
            defaultValue={values.phone}
            error={errors.phone}
          />
          <Field
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            hint="Για να σας στείλουμε επιβεβαίωση."
            maxLength={INQUIRY_LIMITS.email.max}
            defaultValue={values.email}
            error={errors.email}
          />
          <Field
            label="Περιοχή"
            name="area"
            autoComplete="address-level2"
            hint="Για να υπολογίσουμε πότε μπορούμε να έρθουμε."
            placeholder="π.χ. Νίκαια"
            maxLength={INQUIRY_LIMITS.area.max}
            defaultValue={values.area}
            error={errors.area}
          />
        </div>

        {services.length > 0 ? (
          <Field
            label="Υπηρεσία"
            name="service"
            type="select"
            placeholder="Δεν είμαι σίγουρος / Άλλο"
            options={services.map((service) => ({ label: service.title, value: service.slug }))}
            defaultValue={values.service ?? defaultService ?? ''}
          />
        ) : null}

        <Field
          label="Μήνυμα"
          name="message"
          type="multiline"
          required
          rows={6}
          hint={MESSAGE_HINTS[kind]}
          maxLength={INQUIRY_LIMITS.message.max}
          defaultValue={values.message ?? defaultMessage}
          error={errors.message}
        />
      </div>

      <div className="grid gap-4 sm:flex sm:items-center sm:gap-6">
        <Button type="submit" size="lg" icon="mail" disabled={pending} className="sm:min-w-56">
          {pending ? 'Αποστολή...' : 'Αποστολή'}
        </Button>
        <p className="text-sm text-steel">
          Χρησιμοποιούμε τα στοιχεία σας μόνο για να απαντήσουμε στο αίτημά σας. Δείτε την{' '}
          <Link href={LEGAL_DOCS.privacy.path}>Πολιτική απορρήτου</Link>.
        </p>
      </div>
    </form>
  )
}
