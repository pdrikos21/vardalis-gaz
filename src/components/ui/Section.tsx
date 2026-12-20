/**
 * Δομικά στοιχεία σελίδας: Container (πλάτος και περιθώρια) και Section
 * (ενότητα με φόντο, τίτλο και εισαγωγή).
 *
 * Κάθε ενότητα με τίτλο συνδέεται με αυτόν (aria-labelledby), οπότε οι
 * αναγνώστες οθόνης τη βρίσκουν στη λίστα "περιοχών" της σελίδας.
 */
import React, { useId } from 'react'

import { cn } from '@/lib/cn'

/** Οριζόντιο πλαίσιο: μέγιστο πλάτος σελίδας, κεντραρισμένο, με περιθώρια. */
export function Container({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn('mx-auto w-full max-w-(--container-page) px-5 sm:px-8', className)}>
      {children}
    </div>
  )
}

export type SectionTone = 'paper' | 'white' | 'night'

/**
 * Φόντο ενότητας. Οι ενότητες ΔΕΝ έχουν στρογγυλεμένες γωνίες ούτε σκιές:
 * χωρίζονται μόνο με το φόντο (και, όπου θέλουμε, με λεπτή γραμμή).
 */
const tones: Record<SectionTone, string> = {
  paper: 'bg-paper text-night',
  white: 'bg-white text-night',
  // .on-night (styles.css): λευκό κείμενο, λευκά links, κίτρινο focus ring.
  night: 'on-night',
}

type SectionProps = {
  /** Τίτλος της ενότητας (h2 από προεπιλογή). */
  title?: React.ReactNode
  /** Σύντομη εισαγωγή κάτω από τον τίτλο. */
  intro?: React.ReactNode
  tone?: SectionTone
  /** Επίπεδο τίτλου: h2 για ενότητες σελίδας, h1 μόνο για την πρώτη. */
  headingLevel?: 'h1' | 'h2'
  /** Σταθερό id, για συνδέσμους μέσα στη σελίδα (π.χ. /#ypiresies). */
  id?: string
  /** Λεπτή γραμμή στο πάνω μέρος (για δύο συνεχόμενες ενότητες ίδιου φόντου). */
  ruled?: boolean
  className?: string
  children?: React.ReactNode
}

export function Section({
  title,
  intro,
  tone = 'paper',
  headingLevel = 'h2',
  id,
  ruled = false,
  className,
  children,
}: SectionProps) {
  // Μοναδικό id για τη σύνδεση τίτλου και ενότητας (ίδιο σε server και browser).
  const autoId = useId()
  const headingId = `${id ?? autoId.replace(/:/g, '')}-title`
  const Heading = headingLevel

  return (
    <section
      id={id}
      aria-labelledby={title ? headingId : undefined}
      data-tone={tone}
      className={cn(
        'py-16 sm:py-24',
        tones[tone],
        ruled && (tone === 'night' ? 'border-t border-steel' : 'border-t border-rule'),
        className,
      )}
    >
      <Container>
        {title ? (
          <header className="mb-10 max-w-(--container-measure) sm:mb-14">
            <Heading id={headingId}>{title}</Heading>
            {intro ? (
              <p
                className={cn('mt-4 text-lg', tone === 'night' ? 'text-steel-night' : 'text-steel')}
              >
                {intro}
              </p>
            ) : null}
          </header>
        ) : null}
        {children}
      </Container>
    </section>
  )
}
