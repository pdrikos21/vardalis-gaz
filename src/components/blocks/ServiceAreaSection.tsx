/**
 * Block "Περιοχές εξυπηρέτησης": οι περιοχές σε λίστα και, αν υπάρχουν
 * συντεταγμένες στην Επικοινωνία, χάρτης του OpenStreetMap γύρω από την
 * έδρα. Ο χάρτης φορτώνει ΜΟΝΟ με το πάτημα "Εμφάνιση χάρτη"
 * (ClickToLoad). Πάντα υπάρχει και σύνδεσμος για άνοιγμα σε νέα καρτέλα.
 */
import React from 'react'

import { ClickToLoad } from '@/components/site/ClickToLoad'
import { Icon, Section } from '@/components/ui'
import { cn } from '@/lib/cn'
import { mapEmbedUrl, mapLinkUrl, type MapZoom } from '@/lib/embeds'
import type { SiteChrome } from '@/lib/site-chrome'
import type { ServiceAreaBlock } from '@/payload-types'

export function ServiceAreaSection({
  block,
  chrome,
  ruled,
}: {
  block: ServiceAreaBlock
  chrome: SiteChrome
  ruled: boolean
}) {
  const areas = (block.areas ?? []).map((area) => area.name.trim()).filter(Boolean)
  if (areas.length === 0) return null

  const night = block.tone === 'night'
  const { address } = chrome
  const coords =
    block.showMap && address?.latitude != null && address.longitude != null
      ? { lat: address.latitude, lon: address.longitude }
      : null
  const zoom = (block.mapZoom ?? 'city') as MapZoom
  const place = [address?.street, address?.city].filter(Boolean).join(', ')

  return (
    <Section
      title={block.title || undefined}
      intro={block.intro || undefined}
      tone={block.tone}
      ruled={ruled}
    >
      <div className={cn('grid gap-10', coords && 'lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]')}>
        <ul className="flex flex-wrap content-start gap-2.5">
          {areas.map((area, index) => (
            <li
              key={`${area}-${index}`}
              className={cn(
                'flex items-center gap-1.5 rounded-control border px-3 py-1.5 font-semibold',
                night ? 'border-steel text-white' : 'border-rule bg-white text-night',
              )}
            >
              <Icon name="pin" size={16} className={night ? 'text-meter' : 'text-pipe'} />
              {area}
            </li>
          ))}
        </ul>

        {coords ? (
          <figure>
            <ClickToLoad
              src={mapEmbedUrl(coords.lat, coords.lon, zoom)}
              title={`Χάρτης: ${place || chrome.siteName}`}
              className="aspect-[4/3] border border-rule bg-night"
            >
              <div aria-hidden className="blueprint-grid absolute inset-0" />
              <button
                type="button"
                data-load
                className="absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-3 p-6 text-center text-white"
              >
                <span className="flex size-14 items-center justify-center rounded-full bg-meter text-night">
                  <Icon name="pin" size={26} />
                </span>
                <span className="text-lg font-semibold">Εμφάνιση χάρτη</span>
                {place ? <span className="text-sm text-steel-night">{place}</span> : null}
              </button>
            </ClickToLoad>
            <figcaption className={cn('mt-3 text-sm', night ? 'text-steel-night' : 'text-steel')}>
              Ο χάρτης φορτώνει από το OpenStreetMap μόλις τον ζητήσετε.{' '}
              <a
                href={mapLinkUrl(coords.lat, coords.lon, zoom)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Άνοιγμα σε νέα καρτέλα
              </a>
            </figcaption>
          </figure>
        ) : null}
      </div>
    </Section>
  )
}
