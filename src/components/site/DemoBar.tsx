import React from 'react'

import { Icon } from '@/components/ui/Icon'
import { DEMO_SOURCE_URL } from '@/lib/demo'

/**
 * Η μπάρα του στατικού demo (μόνο όταν IS_DEMO, lib/demo.ts): μία ήσυχη
 * γραμμή στην κορυφή κάθε σελίδας, που λέει ότι πρόκειται για αντίγραφο
 * χωρίς server και δίνει link στον κώδικα. Στα αγγλικά (lang="en"): τη
 * διαβάζουν κυρίως όσοι βλέπουν το portfolio, όχι οι πελάτες της εταιρείας.
 */
export function DemoBar() {
  return (
    <div
      lang="en"
      role="note"
      data-testid="demo-bar"
      className="on-night bg-night px-4 py-2 text-center text-xs text-steel-night"
    >
      <span className="font-semibold text-white">Demo</span>: a static copy of the website, so forms
      and the step-by-step guide are turned off.{' '}
      <a
        href={DEMO_SOURCE_URL}
        target="_blank"
        rel="noopener"
        className="inline-flex items-center gap-1 font-semibold text-white"
      >
        Source code on GitHub
        <Icon name="external" size={12} />
        <span lang="el" className="sr-only">
          (ανοίγει σε νέα καρτέλα)
        </span>
      </a>
    </div>
  )
}
