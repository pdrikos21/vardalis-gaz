/**
 * Το header του site, σε τρία επίπεδα (από πάνω προς τα κάτω):
 *
 *  1. Μπάρα ανακοίνωσης (μόνο αν είναι ενεργή στις Ρυθμίσεις site).
 *  2. Λωρίδα υπηρεσίας (σκούρα): "Ανοιχτά τώρα" αριστερά και η γραμμή
 *     βλαβών 24/7 δεξιά, με κίτρινο, το χρώμα της ασφάλειας. Για εταιρεία
 *     φυσικού αερίου είναι η πιο σημαντική πληροφορία, γι' αυτό είναι
 *     πρώτη σε κάθε σελίδα.
 *  3. Κύρια μπάρα (λευκή, "κολλάει" στην κορυφή όταν κυλά η σελίδα):
 *     λογότυπο, μενού, τηλέφωνο, κουμπί δράσης. Στο κινητό: λογότυπο,
 *     κλήση με ένα πάτημα και κουμπί "Μενού".
 *
 * Κανένα στοιχείο δεν "σπάει" σε δύο γραμμές (κύμα 9.11): οι επιλογές και
 * το τηλέφωνο είναι whitespace-nowrap, και με πάνω από 4 επιλογές στο μενού
 * το πλήρες μενού εμφανίζεται από τα 1280 px (αντί για 1024) και το
 * τηλέφωνο από τα 1536 px (αντί για 1280), πριν συγκρουστούν τα στοιχεία.
 * Μέχρι εκεί δουλεύει το μενού του κινητού.
 *
 * Server component: όλα τα δεδομένα έρχονται έτοιμα από το CMS (SiteChrome).
 * Client είναι μόνο τα κομμάτια που αλλάζουν στον browser: μενού, υπομενού
 * και "Ανοιχτά τώρα".
 */
import Image from 'next/image'
import Link from 'next/link'
import React from 'react'

import { ButtonLink, Container, Icon } from '@/components/ui'
import { cn } from '@/lib/cn'
import type { SiteChrome } from '@/lib/site-chrome'

import { DesktopNav } from './DesktopNav'
import { MobileMenu } from './MobileMenu'
import { OpenStatus } from './OpenStatus'

/** Λογότυπο από το CMS, ή το όνομα του site ως κείμενο αν δεν έχει ανέβει. */
function Logo({ chrome }: { chrome: SiteChrome }) {
  const { logo, siteName } = chrome
  return (
    <Link href="/" className="flex shrink-0 items-center no-underline">
      {logo ? (
        <Image
          src={logo.url}
          width={logo.width}
          height={logo.height}
          alt={siteName}
          // Μικρό αρχείο (ιδανικά SVG): σερβίρεται όπως είναι.
          unoptimized
          className="h-9 w-auto lg:h-11"
        />
      ) : (
        <span className="text-xl font-heading text-pipe [font-variation-settings:var(--font-heading-axes)] lg:text-2xl">
          {siteName}
        </span>
      )}
    </Link>
  )
}

function AnnouncementBar({
  announcement,
}: {
  announcement: NonNullable<SiteChrome['announcement']>
}) {
  const { text, href } = announcement
  // <aside> με όνομα: οι αναγνώστες οθόνης τη βρίσκουν ως "Ανακοίνωση" στη
  // λίστα περιοχών της σελίδας (landmarks), όπως το header και το footer.
  return (
    <aside aria-label="Ανακοίνωση" className="bg-pipe text-white">
      <Container className="py-2 text-center text-sm">
        {href ? (
          <a href={href} className="font-semibold text-white">
            {text}
          </a>
        ) : (
          <p className="font-semibold">{text}</p>
        )}
      </Container>
    </aside>
  )
}

/** Πόσες επιλογές χωρούν στο μενού από τα 1024 px χωρίς να συγκρουστούν. */
export const NAV_ROOMY_MAX = 4

export function SiteHeader({ chrome }: { chrome: SiteChrome }) {
  const { announcement, nav, cta, phone, emergency, hours } = chrome
  const hasServiceStrip = hours.length > 0 || emergency
  // Πολλές επιλογές: το πλήρες μενού και το τηλέφωνο εμφανίζονται ένα "σκαλί"
  // αργότερα. Οι κλάσεις γράφονται ολόκληρες, για να τις βρει το Tailwind.
  const crowded = nav.length > NAV_ROOMY_MAX

  return (
    <>
      {announcement ? <AnnouncementBar announcement={announcement} /> : null}

      {/* Περιοχή με όνομα (landmark): κάθε κομμάτι της σελίδας ανήκει σε μία
          περιοχή, ώστε ο αναγνώστης οθόνης να μη "χάνει" την γραμμή βλαβών. */}
      {hasServiceStrip ? (
        <section aria-label="Ωράριο και γραμμή βλαβών" className="on-night text-sm">
          <Container className="flex min-h-10 items-center justify-between gap-4 py-1.5">
            <OpenStatus hours={hours} />
            {emergency ? (
              <a
                href={emergency.href}
                className="flex items-center gap-2 font-semibold text-gasline no-underline hover:underline"
              >
                <Icon name="phone" size={18} className="shrink-0" />
                <span>
                  Βλάβες 24/7<span className="hidden sm:inline">: {emergency.display}</span>
                </span>
              </a>
            ) : null}
          </Container>
        </section>
      ) : null}

      <header className="sticky top-0 z-40 border-b border-rule bg-white">
        <Container className="flex h-16 items-center gap-6 lg:h-20">
          <Logo chrome={chrome} />

          <DesktopNav items={nav} className={crowded ? 'hidden xl:block' : 'hidden lg:block'} />

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            {phone ? (
              <a
                href={phone.href}
                className={cn(
                  'hidden items-center gap-2 font-semibold whitespace-nowrap text-night no-underline hover:text-pipe',
                  crowded ? '2xl:flex' : 'xl:flex',
                )}
              >
                <Icon name="phone" size={20} className="text-pipe" />
                {phone.display}
              </a>
            ) : null}

            {/* Το κουμπί δράσης από tablet και πάνω (στο κινητό είναι μέσα στο μενού).
                Το "hidden" μπαίνει σε περιτύλιγμα: στο ίδιο το κουμπί θα συγκρουόταν
                με το δικό του inline-flex. */}
            {cta ? (
              <div className="hidden md:block">
                <ButtonLink
                  href={cta.href}
                  variant="accent"
                  external={cta.newTab}
                  className="whitespace-nowrap"
                >
                  {cta.label}
                </ButtonLink>
              </div>
            ) : null}

            {/* Κινητό: κλήση με ένα πάτημα (το όνομα του κουμπιού λέει και τον αριθμό). */}
            {phone ? (
              <a
                href={phone.href}
                aria-label={`Κλήση ${phone.display}`}
                className={cn(
                  'inline-flex size-11 items-center justify-center rounded-control text-pipe ring-1 ring-pipe ring-inset hover:bg-pipe hover:text-white',
                  crowded ? 'xl:hidden' : 'lg:hidden',
                )}
              >
                <Icon name="phone" size={22} />
              </a>
            ) : null}

            <MobileMenu
              nav={nav}
              cta={cta}
              phone={phone}
              emergency={emergency}
              className={crowded ? 'xl:hidden' : 'lg:hidden'}
            />
          </div>
        </Container>
      </header>
    </>
  )
}
