/**
 * Κάρτα: για υπηρεσίες, κατηγορίες και έργα.
 *
 * - Λευκή επιφάνεια με λεπτό περίγραμμα, χωρίς σκιά (οι σκιές είναι μόνο
 *   για ό,τι αιωρείται).
 * - Με href, ΟΛΗ η κάρτα πατιέται, αλλά ο σύνδεσμος είναι μόνο ο τίτλος:
 *   ένα αόρατο ::after του συνδέσμου απλώνεται σε όλη την κάρτα. Έτσι ο
 *   αναγνώστης οθόνης ακούει έναν σύντομο σύνδεσμο ("Συντήρηση λέβητα") και
 *   όχι ολόκληρο το κείμενο της κάρτας.
 * - Hover και focus: το περίγραμμα γίνεται μπλε, ο τίτλος υπογραμμίζεται.
 */
import Link from 'next/link'
import React from 'react'

import { cn } from '@/lib/cn'

import { Icon, type IconName } from './Icon'

type CardProps = {
  title: string
  /** Προορισμός: κάνει όλη την κάρτα σύνδεσμο. */
  href?: string
  /** Εικονίδιο πάνω από τον τίτλο (κάρτες υπηρεσιών). */
  icon?: IconName
  /** Εικόνα στην κορυφή (κάρτες έργων). Δίνεται έτοιμη, π.χ. <Image>. */
  media?: React.ReactNode
  /** Μικρή πληροφορία κάτω από τον τίτλο (π.χ. "Περιστέρι, 2026"). */
  meta?: React.ReactNode
  /** Επίπεδο τίτλου: h3 μέσα σε ενότητα με h2. */
  headingLevel?: 'h2' | 'h3'
  className?: string
  children?: React.ReactNode
}

export function Card({
  title,
  href,
  icon,
  media,
  meta,
  headingLevel = 'h3',
  className,
  children,
}: CardProps) {
  const Heading = headingLevel

  return (
    <article
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-card border border-rule bg-white text-night',
        'transition-[border-color] duration-150 ease-precise',
        // Το focus ring εμφανίζεται σε ΟΛΗ την κάρτα όταν ο σύνδεσμος έχει focus.
        href &&
          'hover:border-pipe has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-3 has-[a:focus-visible]:outline-(--focus-color)',
        className,
      )}
    >
      {media ? <div className="aspect-[4/3] overflow-hidden bg-paper">{media}</div> : null}

      <div className="flex flex-1 flex-col p-6">
        {icon ? <Icon name={icon} size={32} className="mb-5 text-pipe" /> : null}

        <Heading className="text-xl">
          {href ? (
            <Link
              href={href}
              className={cn(
                'text-night no-underline group-hover:underline',
                // Το απλωμένο ::after καλύπτει όλη την κάρτα.
                'after:absolute after:inset-0 after:content-[""]',
                // Το focus ring το δείχνει η κάρτα, όχι ο τίτλος.
                'focus-visible:outline-none',
              )}
            >
              {title}
            </Link>
          ) : (
            title
          )}
        </Heading>

        {meta ? <p className="mt-1.5 text-sm text-steel">{meta}</p> : null}
        {children ? <div className="mt-3 text-steel">{children}</div> : null}

        {href ? (
          // Οπτική ένδειξη ότι η κάρτα οδηγεί κάπου (διακοσμητική).
          <span className="mt-auto flex justify-end pt-5 text-pipe">
            <Icon name="arrow" size={20} />
          </span>
        ) : null}
      </div>
    </article>
  )
}
