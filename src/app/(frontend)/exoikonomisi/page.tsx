/**
 * Σελίδα "Υπολογιστής εξοικονόμησης" (/exoikonomisi, κύμα 10.1): πόσα θα
 * γλίτωνε κανείς αν περνούσε από πετρέλαιο σε φυσικό αέριο.
 *
 * Τα στοιχεία ενός υπολογισμού μπορούν να έρθουν στη διεύθυνση
 * (?ypologismos=...), π.χ. από ένα link που έστειλε κάποιος. Για τη Google
 * υπάρχει ΜΙΑ σελίδα: όλες οι παραλλαγές δείχνουν (canonical) στη βασική.
 */
import type { Metadata } from 'next'
import React from 'react'

import { PageHeader } from '@/components/site/PageHeader'
import { SavingsCalculator } from '@/components/site/SavingsCalculator'
import { Container } from '@/components/ui'
import { HOME_CRUMB } from '@/lib/catalog'
import { getSavingsSettings } from '@/lib/get-content'
import { getSiteChrome } from '@/lib/get-site-chrome'
import { pageMetadata } from '@/lib/metadata'
import {
  DEFAULT_INPUT,
  formatDecimal,
  KWH_PER_LITRE,
  parseSavingsInput,
  SAVINGS_PARAM,
  SAVINGS_PATH,
} from '@/lib/savings'

const TITLE = 'Υπολογιστής εξοικονόμησης'
const LEAD =
  'Πόσα θα γλιτώνατε τον χρόνο αν περνούσατε από το πετρέλαιο στο φυσικό αέριο, και σε πόσα χρόνια αποσβένεται η μετατροπή. Ο υπολογισμός αλλάζει μπροστά σας.'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    chrome: await getSiteChrome(),
    title: TITLE,
    path: SAVINGS_PATH,
    description: LEAD,
  })
}

export default async function SavingsPage({ searchParams }: { searchParams: SearchParams }) {
  const [settings, params] = await Promise.all([getSavingsSettings(), searchParams])
  const raw = params[SAVINGS_PARAM]
  const initial = parseSavingsInput(Array.isArray(raw) ? raw[0] : raw) ?? DEFAULT_INPUT

  return (
    <>
      <PageHeader
        crumbs={[HOME_CRUMB, { label: TITLE, href: SAVINGS_PATH }]}
        title={TITLE}
        lead={LEAD}
      />
      <Container className="py-14 sm:py-16">
        <SavingsCalculator settings={settings} initial={initial} headingLevel="h2" />

        <section aria-labelledby="savings-method" className="mt-16 max-w-(--container-measure)">
          <h2 id="savings-method" className="text-2xl">
            Πώς υπολογίζουμε
          </h2>
          <ul className="mt-5 grid list-disc gap-3 pl-5 text-steel marker:text-pipe">
            <li>
              Από ό,τι μας δίνετε βρίσκουμε πόση θερμότητα χρειάζεται το σπίτι σας τον χρόνο. Ένα
              λίτρο πετρέλαιο δίνει περίπου {KWH_PER_LITRE} kWh, αλλά ένας λέβητας πετρελαίου χάνει
              ένα μέρος τους, περισσότερο όσο παλιώνει.
            </li>
            <li>
              Ένας σύγχρονος λέβητας αερίου συμπύκνωσης αξιοποιεί περίπου το{' '}
              {formatDecimal(settings.gasEfficiency, 0)}% της ενέργειας. Για την ίδια θερμότητα
              χρειάζεται λιγότερη ενέργεια, και φθηνότερη.
            </li>
            <li>
              Στο κόστος του αερίου μετράμε και τις πάγιες χρεώσεις. Στην απόσβεση μετράμε το
              ενδεικτικό κόστος της μετατροπής: λέβητας, σωληνώσεις και εργασία.
            </li>
            <li>
              Ο υπολογισμός είναι ενδεικτικός. Κάθε σπίτι διαφέρει: την ακριβή εικόνα τη δίνουμε
              μετά από αυτοψία.
            </li>
          </ul>
        </section>
      </Container>
    </>
  )
}
