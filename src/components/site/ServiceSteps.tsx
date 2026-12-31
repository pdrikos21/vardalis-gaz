/**
 * "Πώς δουλεύουμε" (κύμα 9.12): τα βήματα μιας υπηρεσίας, με τη σειρά τους.
 *
 * Αριθμημένη λίστα (<ol>): τα βήματα ΕΙΝΑΙ σειρά. Βήμα με περιγραφή ανοίγει
 * με <details>/<summary> (δουλεύει χωρίς JavaScript, με πληκτρολόγιο και
 * αναγνώστη οθόνης), όπως οι συχνές ερωτήσεις. Βήμα χωρίς περιγραφή είναι
 * απλή γραμμή.
 */
import React from 'react'

import { Icon, Section } from '@/components/ui'

export interface ServiceStep {
  id?: string | null
  title: string
  text?: string | null
}

export function ServiceSteps({ steps, ruled }: { steps: ServiceStep[]; ruled: boolean }) {
  const items = steps.filter((step) => step.title?.trim())
  if (items.length === 0) return null

  return (
    <Section title="Πώς δουλεύουμε" ruled={ruled}>
      <ol className="max-w-(--container-measure) border-b border-rule">
        {items.map((step, index) => {
          const number = (
            <span className="w-8 shrink-0 font-heading text-pipe tabular-nums">
              {String(index + 1).padStart(2, '0')}
            </span>
          )
          return (
            <li key={step.id ?? index} className="border-t border-rule">
              {step.text?.trim() ? (
                <details className="group/step">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center gap-4 py-5 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                    {number}
                    <span className="flex-1">{step.title}</span>
                    <Icon
                      name="chevron"
                      size={22}
                      className="shrink-0 text-pipe transition-transform duration-200 ease-precise group-open/step:rotate-180 motion-reduce:transition-none"
                    />
                  </summary>
                  <p className="pb-6 pl-12 text-steel">{step.text}</p>
                </details>
              ) : (
                <p className="flex items-center gap-4 py-5 text-lg font-semibold">
                  {number}
                  {step.title}
                </p>
              )}
            </li>
          )
        })}
      </ol>
    </Section>
  )
}
