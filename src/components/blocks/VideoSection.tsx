/**
 * Block "Video": video από YouTube ή Vimeo που φορτώνει ΜΟΝΟ με το πάτημα
 * του κουμπιού "Αναπαραγωγή" (ClickToLoad). Μέχρι τότε φαίνεται η εικόνα
 * εξωφύλλου από το CMS ή, αν δεν υπάρχει, σκούρο "χαρτί σχεδίου" με τον
 * τίτλο: τίποτα δεν κατεβαίνει από τον πάροχο.
 */
import Image from 'next/image'
import React from 'react'

import { ClickToLoad } from '@/components/site/ClickToLoad'
import { Section } from '@/components/ui'
import { parseVideoUrl, videoEmbedUrl } from '@/lib/embeds'
import { toImage } from '@/lib/media'
import type { VideoBlock } from '@/payload-types'

const PROVIDER_NAME = { youtube: 'YouTube', vimeo: 'Vimeo' } as const

export function VideoSection({ block, ruled }: { block: VideoBlock; ruled: boolean }) {
  const video = parseVideoUrl(block.url)
  if (!video) return null
  const poster = toImage(block.poster)
  const provider = PROVIDER_NAME[video.provider]

  return (
    <Section
      title={block.title || undefined}
      intro={block.intro || undefined}
      tone={block.tone}
      ruled={ruled}
    >
      <figure className="max-w-4xl">
        <ClickToLoad
          src={videoEmbedUrl(video)}
          title={block.videoTitle}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          // Λεπτό περίγραμμα: ξεχωρίζει το video και πάνω σε σκούρο φόντο.
          className="aspect-video bg-night ring-1 ring-steel"
        >
          {poster ? (
            <Image
              src={poster.url}
              width={poster.width}
              height={poster.height}
              alt=""
              sizes="(min-width: 1024px) 56rem, 100vw"
              className="absolute inset-0 size-full object-cover"
            />
          ) : (
            <div aria-hidden className="blueprint-grid absolute inset-0" />
          )}
          {/* Σκούρο φιλτράρισμα κάτω-αριστερά: ο τίτλος διαβάζεται σε κάθε εικόνα. */}
          <div
            aria-hidden
            className="absolute inset-0 bg-linear-to-t from-night/85 via-night/20 to-transparent"
          />
          <button
            type="button"
            data-load
            className="group/play absolute inset-0 flex cursor-pointer flex-col items-start justify-end gap-4 p-6 text-left text-white sm:p-8"
          >
            <span className="flex size-16 items-center justify-center rounded-full bg-meter text-night transition-transform duration-150 ease-precise group-hover/play:scale-105 motion-reduce:transition-none">
              {/* Τρίγωνο αναπαραγωγής (διακοσμητικό: το όνομα το δίνει το κείμενο). */}
              <svg aria-hidden viewBox="0 0 24 24" width="26" height="26" fill="currentColor">
                <path d="M8 5.5v13l10.5-6.5z" />
              </svg>
            </span>
            <span className="text-xl font-semibold sm:text-2xl">
              <span className="sr-only">Αναπαραγωγή: </span>
              {block.videoTitle}
            </span>
          </button>
        </ClickToLoad>
        <figcaption className="mt-3 text-sm text-steel in-[.on-night]:text-steel-night">
          Το video φορτώνει από το {provider} μόλις πατήσετε αναπαραγωγή.
        </figcaption>
      </figure>
    </Section>
  )
}
