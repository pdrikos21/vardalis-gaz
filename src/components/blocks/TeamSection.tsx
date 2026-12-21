/**
 * Block "Ομάδα": οι άνθρωποι της εταιρείας, με φωτογραφία (ή τα αρχικά
 * τους), όνομα, ειδικότητα και λίγα λόγια. Ο πελάτης βλέπει ποιος θα έρθει
 * στο σπίτι του.
 */
import Image from 'next/image'
import React from 'react'

import { Section } from '@/components/ui'
import { cn } from '@/lib/cn'
import { listTeam } from '@/lib/get-content'
import { initials } from '@/lib/pages'
import type { TeamBlock } from '@/payload-types'

export async function TeamSection({ block, ruled }: { block: TeamBlock; ruled: boolean }) {
  const team = await listTeam()
  if (team.length === 0) return null
  const night = block.tone === 'night'
  const HeadingTag = block.title ? 'h3' : 'h2'

  return (
    <Section
      title={block.title || undefined}
      intro={block.intro || undefined}
      tone={block.tone}
      ruled={ruled}
    >
      <ul className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
        {team.map((member) => (
          <li key={member.id}>
            <div className="aspect-[4/5] overflow-hidden rounded-card bg-paper">
              {member.photo ? (
                <Image
                  src={member.photo.url}
                  width={member.photo.width}
                  height={member.photo.height}
                  // Το όνομα είναι ακριβώς από κάτω: η φωτογραφία δεν χρειάζεται περιγραφή.
                  alt=""
                  sizes="(min-width: 1024px) 17rem, 50vw"
                  className="size-full object-cover"
                />
              ) : (
                <div
                  aria-hidden
                  className="blueprint-grid flex size-full items-center justify-center bg-night font-heading text-5xl text-white [font-variation-settings:var(--font-heading-axes)]"
                >
                  {initials(member.name)}
                </div>
              )}
            </div>
            <HeadingTag className="mt-4 text-xl">{member.name}</HeadingTag>
            <p className={cn('mt-1 font-semibold', night ? 'text-meter' : 'text-pipe')}>
              {member.role}
            </p>
            {member.bio ? (
              <p className={cn('mt-2 text-sm', night ? 'text-steel-night' : 'text-steel')}>
                {member.bio}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </Section>
  )
}
