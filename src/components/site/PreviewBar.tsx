/**
 * Η μπάρα της προεπισκόπησης: σταθερή στο κάτω μέρος της οθόνης, ώστε ο
 * συντάκτης να ξέρει πάντα ότι βλέπει και ΜΗ δημοσιευμένες αλλαγές, με
 * σύνδεσμο για έξοδο (η σελίδα όπως τη βλέπουν οι επισκέπτες).
 */
import React from 'react'

import { Icon } from '@/components/ui'

import { LivePreviewListener } from './LivePreviewListener'

export function PreviewBar() {
  return (
    <>
      {/* Χώρος στο τέλος της σελίδας: η μπάρα δεν σκεπάζει το κάτω μέρος του footer. */}
      <div aria-hidden className="h-20 bg-night" />
      <div
        role="status"
        className="on-night fixed inset-x-0 bottom-0 z-40 border-t-2 border-gasline px-5 py-3 text-sm"
      >
        <div className="mx-auto flex max-w-(--container-page) flex-wrap items-center justify-between gap-x-6 gap-y-1">
          <p className="flex items-center gap-2 font-semibold">
            <Icon name="alert" size={18} className="text-gasline" />
            Προεπισκόπηση: βλέπετε και αλλαγές που δεν έχουν δημοσιευτεί.
          </p>
          {/* Κανονικό <a>, όχι <Link>: το /preview/exit είναι route του server που
              αλλάζει cookie, άρα θέλει πλήρη πλοήγηση. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/preview/exit" className="font-semibold">
            Έξοδος από την προεπισκόπηση
          </a>
        </div>
      </div>
      <LivePreviewListener />
    </>
  )
}
