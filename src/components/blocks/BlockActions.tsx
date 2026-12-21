/**
 * Τα κουμπιά ενός block: τα κουμπιά που όρισε ο συντάκτης και, αν ζητηθεί,
 * κλήση με ένα πάτημα ή η γραμμή βλαβών 24/7 (από την Επικοινωνία).
 *
 * Σε σκούρο φόντο τα χρώματα αλλάζουν αυτόματα (πράσινο αντί για μπλε,
 * λευκό περίγραμμα αντί για μπλε), ώστε να διαβάζονται πάντα σωστά.
 */
import React from 'react'

import { ButtonLink } from '@/components/ui'
import { resolveLink, type CmsLink } from '@/lib/links'
import type { PhoneLink } from '@/lib/site-chrome'

export type BlockAction = CmsLink & {
  appearance?: 'primary' | 'secondary' | null
  id?: string | null
}

export function BlockActions({
  actions,
  onNight = false,
  phone,
  emergency,
}: {
  actions?: BlockAction[] | null
  onNight?: boolean
  /** Κουμπί κλήσης με το κύριο τηλέφωνο. */
  phone?: PhoneLink | null
  /** Κουμπί της γραμμής βλαβών 24/7. */
  emergency?: PhoneLink | null
}) {
  const links = (actions ?? []).flatMap((action) => {
    const link = resolveLink(action)
    return link ? [{ ...link, appearance: action.appearance ?? 'primary', key: action.id }] : []
  })
  if (links.length === 0 && !phone && !emergency) return null

  return (
    <div className="flex flex-wrap gap-3">
      {links.map((link, index) => (
        <ButtonLink
          key={link.key ?? `${link.href}-${index}`}
          href={link.href}
          size="lg"
          external={link.newTab}
          variant={
            link.appearance === 'secondary'
              ? onNight
                ? 'inverse'
                : 'secondary'
              : onNight
                ? 'accent'
                : 'primary'
          }
        >
          {link.label}
        </ButtonLink>
      ))}
      {phone ? (
        <ButtonLink
          href={phone.href}
          size="lg"
          icon="phone"
          variant={
            links.length > 0 ? (onNight ? 'inverse' : 'secondary') : onNight ? 'accent' : 'primary'
          }
        >
          {phone.display}
        </ButtonLink>
      ) : null}
      {emergency ? (
        <ButtonLink href={emergency.href} size="lg" icon="phone" variant="emergency">
          Βλάβες 24/7: {emergency.display}
        </ButtonLink>
      ) : null}
    </div>
  )
}
