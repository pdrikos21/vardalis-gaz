/**
 * Block "Φόρμα επικοινωνίας": η ίδια φόρμα με τη σελίδα /epikoinonia, μέσα
 * σε οποιαδήποτε σελίδα. Το αίτημα γράφει από ποια σελίδα στάλθηκε.
 */
import React from 'react'

import { sendInquiry } from '@/app/(frontend)/epikoinonia/actions'
import { InquiryForm } from '@/components/site/InquiryForm'
import { Section } from '@/components/ui'
import { env } from '@/lib/env'
import { listServices } from '@/lib/get-content'
import type { SiteChrome } from '@/lib/site-chrome'
import { createFormToken } from '@/lib/spam'
import type { ContactFormBlock } from '@/payload-types'

export async function ContactFormSection({
  block,
  chrome,
  path,
  ruled,
}: {
  block: ContactFormBlock
  chrome: SiteChrome
  /** Η διαδρομή της σελίδας (γράφεται στο αίτημα). */
  path: string
  ruled: boolean
}) {
  const services = await listServices()

  return (
    <Section title={block.title} intro={block.intro || undefined} tone={block.tone} ruled={ruled}>
      <div className="max-w-3xl">
        <InquiryForm
          action={sendInquiry}
          token={createFormToken(env.PAYLOAD_SECRET)}
          services={services.map((item) => ({ slug: item.slug, title: item.title }))}
          defaultKind={block.kind}
          emergency={chrome.emergency}
          page={path}
        />
      </div>
    </Section>
  )
}
