/**
 * Το footer του site: σκούρο ("νύχτα"), σε κάθε σελίδα.
 *
 * Πάνω μέρος, σε στήλες (μία κάτω από την άλλη στο κινητό):
 *  - Η εταιρεία: λογότυπο, σύνθημα και το κουμπί της γραμμής βλαβών 24/7.
 *  - Επικοινωνία: τηλέφωνα (κλήση με ένα πάτημα), email, διεύθυνση και
 *    link οδηγιών στον χάρτη.
 *  - Ωράριο, όπως ακριβώς είναι στο CMS.
 * Μετά οι στήλες συνδέσμων του Μενού (CMS), η γραμμή διάστασης της
 * ταυτότητας ως διαχωριστικό, και κάτω τα νομικά στοιχεία της εταιρείας
 * (επωνυμία, ΑΦΜ, ΔΟΥ, ΓΕΜΗ, άδειες) με τα social.
 *
 * Server component: χωρίς JavaScript στον browser. Ό,τι λείπει από το CMS
 * απλώς δεν εμφανίζεται (π.χ. χωρίς email, χωρίς τη γραμμή του email).
 */
import Image from 'next/image'
import Link from 'next/link'
import React from 'react'

import { ButtonLink, Container, Dimension, Icon } from '@/components/ui'
import { LEGAL_DOCS } from '@/lib/legal'
import { isInternalHref, type ResolvedLink } from '@/lib/links'
import { formatOpeningHours } from '@/lib/openingHours'
import type { SiteChrome } from '@/lib/site-chrome'

/** Τίτλος στήλης: μικρός, ήσυχος (οι στήλες είναι λίστες, όχι ενότητες κειμένου). */
function ColumnTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-4 text-base font-semibold text-white">{children}</h2>
}

/** Σύνδεσμος του footer: εσωτερικός με <Link>, εξωτερικός σε νέα καρτέλα. */
function FooterLink({ link }: { link: ResolvedLink }) {
  const className = 'text-steel-night no-underline hover:text-white hover:underline'
  if (isInternalHref(link.href) && !link.newTab) {
    return (
      <Link href={link.href} className={className}>
        {link.label}
      </Link>
    )
  }
  return (
    <a
      href={link.href}
      className={className}
      {...(link.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {link.label}
    </a>
  )
}

export function SiteFooter({ chrome }: { chrome: SiteChrome }) {
  const { address, company, emails, emergency, phones, social, footerColumns } = chrome
  const hours = formatOpeningHours(chrome.hours)
  const logo = chrome.logoOnDark
  const year = new Date().getFullYear()

  // Τα νομικά στοιχεία, μόνο όσα έχουν συμπληρωθεί.
  const legal = [
    company.vatNumber ? `ΑΦΜ ${company.vatNumber}` : null,
    company.taxOffice ? `ΔΟΥ ${company.taxOffice}` : null,
    company.gemi ? `ΓΕΜΗ ${company.gemi}` : null,
  ].filter(Boolean)

  return (
    // Λεπτή γραμμή στην κορυφή: χωρίζει το footer από ένα σκούρο block ακριβώς από πάνω (π.χ. CTA).
    <footer className="on-night border-t border-steel">
      <Container className="py-16 sm:py-20">
        <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-12">
          {/* Η εταιρεία */}
          <div className="sm:col-span-2 lg:col-span-5">
            <Link href="/" className="inline-flex no-underline">
              {logo ? (
                <Image
                  src={logo.url}
                  width={logo.width}
                  height={logo.height}
                  alt={chrome.siteName}
                  unoptimized
                  className="h-11 w-auto"
                />
              ) : (
                <span className="text-2xl font-heading text-white [font-variation-settings:var(--font-heading-axes)]">
                  {chrome.siteName}
                </span>
              )}
            </Link>
            {chrome.tagline ? (
              <p className="mt-3 max-w-sm text-steel-night">{chrome.tagline}</p>
            ) : null}
            {emergency ? (
              <div className="mt-8">
                <p className="mb-3 text-sm text-steel-night">
                  Διαρροή αερίου ή βλάβη; Καλέστε μας οποιαδήποτε ώρα.
                </p>
                <ButtonLink href={emergency.href} variant="emergency" size="lg" icon="phone">
                  Βλάβες 24/7: {emergency.display}
                </ButtonLink>
              </div>
            ) : null}
          </div>

          {/* Επικοινωνία */}
          {phones.length > 0 || emails.length > 0 || address ? (
            <div className="lg:col-span-4">
              <ColumnTitle>Επικοινωνία</ColumnTitle>
              <ul className="grid gap-3">
                {phones.map((phone) => (
                  <li key={phone.href} className="flex items-start gap-3">
                    <Icon name="phone" size={20} className="mt-0.5 shrink-0 text-steel-night" />
                    <span>
                      {phone.label ? (
                        <span className="block text-sm text-steel-night">{phone.label}</span>
                      ) : null}
                      <a href={phone.href} className="font-semibold">
                        {phone.display}
                      </a>
                    </span>
                  </li>
                ))}
                {emails.map((entry) => (
                  <li key={entry.email} className="flex items-start gap-3">
                    <Icon name="mail" size={20} className="mt-0.5 shrink-0 text-steel-night" />
                    <span className="min-w-0">
                      {entry.label ? (
                        <span className="block text-sm text-steel-night">{entry.label}</span>
                      ) : null}
                      {/* break-all: μεγάλα email δεν βγαίνουν έξω από την οθόνη του κινητού. */}
                      <a href={`mailto:${entry.email}`} className="break-all">
                        {entry.email}
                      </a>
                    </span>
                  </li>
                ))}
                {address ? (
                  <li className="flex items-start gap-3">
                    <Icon name="pin" size={20} className="mt-0.5 shrink-0 text-steel-night" />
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
            </div>
          ) : null}

          {/* Ωράριο */}
          {hours.length > 0 ? (
            <div className="lg:col-span-3">
              <ColumnTitle>Ωράριο</ColumnTitle>
              <dl className="grid gap-3">
                {hours.map((row) => (
                  <div key={row.days}>
                    <dt className="text-sm text-steel-night">{row.days}</dt>
                    <dd className="font-semibold tabular-nums">{row.hours}</dd>
                  </div>
                ))}
              </dl>
              {chrome.hoursNote ? (
                <p className="mt-4 text-sm text-steel-night">{chrome.hoursNote}</p>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Στήλες συνδέσμων του Μενού */}
        {footerColumns.length > 0 ? (
          <nav aria-label="Σύνδεσμοι footer" className="mt-14">
            <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
              {footerColumns.map((column) => (
                <div key={column.title}>
                  <ColumnTitle>{column.title}</ColumnTitle>
                  <ul className="grid gap-2.5">
                    {column.links.map((link) => (
                      <li key={`${link.href}-${link.label}`}>
                        <FooterLink link={link} />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </nav>
        ) : null}

        {/* Η γραμμή διάστασης της ταυτότητας, ως διαχωριστικό. */}
        <Dimension className="mt-14" />

        {/* Νομικά στοιχεία και social */}
        <div className="mt-8 flex flex-col gap-6 text-sm text-steel-night lg:flex-row lg:items-start lg:justify-between">
          <div className="grid gap-1">
            <p>
              &copy; {year} {company.legalName ?? chrome.siteName}
            </p>
            {/* Πολιτική απορρήτου και Όροι χρήσης: σε κάθε σελίδα (κύμα 6.3). */}
            <ul aria-label="Νομικά" className="flex flex-wrap gap-x-4 gap-y-1">
              {Object.values(LEGAL_DOCS).map((item) => (
                <li key={item.path}>
                  <Link href={item.path} className="font-semibold">
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
            {legal.length > 0 ? (
              <p className="flex flex-wrap gap-x-4 gap-y-1">
                {legal.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </p>
            ) : null}
            {company.licenses ? (
              <p className="max-w-2xl whitespace-pre-line">{company.licenses}</p>
            ) : null}
          </div>

          {social.length > 0 ? (
            <ul aria-label="Social media" className="flex flex-wrap gap-x-5 gap-y-2">
              {social.map((entry) => (
                <li key={entry.url}>
                  <a
                    href={entry.url}
                    target="_blank"
                    // "me": δηλώνει ότι ο λογαριασμός ανήκει σε αυτό το site.
                    rel="me noopener noreferrer"
                    className="font-semibold"
                  >
                    {entry.label}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {/*
          Η "υπογραφή" του δημιουργού: ένα ήσυχο κουμπί-ετικέτα στο τέλος, που
          ανοίγει το portfolio του σε νέα καρτέλα. Στο hover το περίγραμμα και η
          υπογράμμιση παίρνουν το κίτρινο της γραμμής αερίου και το βελάκι
          "φεύγει" προς τα πάνω-δεξιά (χωρίς κίνηση, για όσους την έχουν κλείσει).
          lang="en": ο αναγνώστης οθόνης το προφέρει στα αγγλικά.
        */}
        <div className="mt-10 flex border-t border-steel pt-6 lg:justify-end">
          <a
            href="https://pdrikos21.github.io/"
            target="_blank"
            rel="noopener"
            lang="en"
            className="group inline-flex items-center gap-1.5 rounded-full border border-steel px-4 py-2 text-xs text-steel-night no-underline transition-colors duration-200 hover:border-gasline hover:text-white"
          >
            <span>Designed by</span>{' '}
            <span className="font-semibold text-white underline decoration-gasline/50 decoration-2 underline-offset-4 transition-[text-decoration-color] duration-200 group-hover:decoration-gasline">
              Panagiotis Drikos
            </span>
            <Icon
              name="external"
              size={14}
              className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
            <span lang="el" className="sr-only">
              (ανοίγει σε νέα καρτέλα)
            </span>
          </a>
        </div>
      </Container>
    </footer>
  )
}
