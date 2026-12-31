/**
 * Block "Hero": η εισαγωγή μιας σελίδας.
 *
 * Παραλλαγές:
 *  - split:  λευκό φόντο, κείμενο αριστερά και φωτογραφία δεξιά (από κάτω
 *            στο κινητό).
 *  - night:  σκούρο φόντο πάνω σε "χαρτί μηχανολογικού σχεδίου" (λεπτό
 *            πλέγμα), για τεχνικό, premium ύφος.
 *  - simple: μόνο κείμενο, για απλές εσωτερικές σελίδες.
 *
 * Όταν είναι το πρώτο block, ο τίτλος του είναι ο κύριος τίτλος της σελίδας
 * (h1) και η φωτογραφία φορτώνει αμέσως (είναι το LCP της σελίδας).
 *
 * Φωτογραφία για κινητό (κύμα 9.11, προαιρετική): με <picture> ο browser
 * κατεβάζει ΜΟΝΟ τη λήψη που ταιριάζει στην οθόνη (κάθετη έως 767 px,
 * οριζόντια από εκεί και πάνω). Το πλαίσιο έχει σταθερή αναλογία σε κάθε
 * πλάτος (4:5 στο κινητό, 4:3 μετά), ώστε η σελίδα να μη "χοροπηδά".
 */
import Image, { getImageProps } from 'next/image'
import React from 'react'

import { Breadcrumbs } from '@/components/site/Breadcrumbs'
import { Container, Dimension } from '@/components/ui'
import { cn } from '@/lib/cn'
import { toImage } from '@/lib/media'
import type { SiteChrome } from '@/lib/site-chrome'
import type { Crumb } from '@/lib/structured-data'
import type { HeroBlock } from '@/payload-types'

import { BlockActions, type BlockAction } from './BlockActions'

/**
 * Το πλάτος της φωτογραφίας σε κάθε οθόνη: όλο το πλάτος μείον τα περιθώρια
 * του Container (px-5, sm:px-8) και 34rem δίπλα στο κείμενο από τα 1024 px.
 * Έτσι ο browser διαλέγει το σωστό μέγεθος αρχείου, όχι μεγαλύτερο.
 */
const HERO_SIZES =
  '(min-width: 1024px) 34rem, (min-width: 640px) calc(100vw - 4rem), calc(100vw - 2.5rem)'

type HeroImage = NonNullable<ReturnType<typeof toImage>>

/** Δύο λήψεις (κινητό, υπόλοιπες οθόνες) σε ένα <picture>. */
function HeroPicture({
  desktop,
  mobile,
  first,
}: {
  desktop: HeroImage
  mobile: HeroImage
  first: boolean
}) {
  const {
    props: { srcSet: mobileSrcSet },
  } = getImageProps({
    src: mobile.url,
    width: mobile.width,
    height: mobile.height,
    alt: mobile.alt,
    sizes: HERO_SIZES,
  })
  const { props } = getImageProps({
    src: desktop.url,
    width: desktop.width,
    height: desktop.height,
    alt: desktop.alt,
    sizes: HERO_SIZES,
    // Το preload (<link rel="preload">) θα κατέβαζε την οριζόντια λήψη και
    // στο κινητό. Αντί γι' αυτό, η εικόνα φορτώνει αμέσως με υψηλή
    // προτεραιότητα, και ο browser διαλέγει μόνος του τη σωστή λήψη.
    loading: first ? 'eager' : 'lazy',
    fetchPriority: first ? 'high' : undefined,
  })
  return (
    <picture>
      <source media="(max-width: 767px)" srcSet={mobileSrcSet} sizes={HERO_SIZES} />
      {/* Τα props (srcSet, sizes, διαστάσεις) έρχονται από το getImageProps. */}
      <img {...props} alt={desktop.alt} className="size-full object-cover" />
    </picture>
  )
}

export function HeroSection({
  block,
  chrome,
  first,
  crumbs,
}: {
  block: HeroBlock
  chrome: SiteChrome
  first: boolean
  crumbs?: Crumb[]
}) {
  const night = block.variant === 'night'
  const image = block.variant === 'simple' ? null : toImage(block.image)
  const mobileImage = image ? toImage(block.mobileImage) : null
  const Heading = first ? 'h1' : 'h2'

  return (
    <section
      className={cn(night ? 'on-night blueprint-grid' : 'border-b border-rule bg-white')}
      aria-label={first ? undefined : block.heading}
    >
      <Container className={cn('pt-8 pb-14 sm:pb-20', crumbs?.length ? 'sm:pt-10' : 'sm:pt-16')}>
        {crumbs?.length ? <Breadcrumbs crumbs={crumbs} /> : null}
        <div
          className={cn(
            'grid gap-10',
            Boolean(crumbs?.length) && 'mt-8 sm:mt-10',
            image && 'lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-center',
          )}
        >
          <div>
            <Heading className="max-w-[20ch] text-(length:--text-h1) leading-(--text-h1--line-height)">
              {block.heading}
            </Heading>
            {block.lead ? (
              <p
                className={cn(
                  'mt-6 max-w-(--container-measure) text-lg',
                  night ? 'text-steel-night' : 'text-steel',
                )}
              >
                {block.lead}
              </p>
            ) : null}
            <div className="mt-8">
              <BlockActions
                actions={block.actions as BlockAction[] | null}
                onNight={night}
                emergency={block.showEmergency ? chrome.emergency : null}
              />
            </div>
          </div>
          {image ? (
            <div
              className={cn(
                'aspect-[4/3] overflow-hidden rounded-card',
                mobileImage && 'max-md:aspect-[4/5]',
                night ? 'ring-1 ring-steel' : 'bg-paper',
              )}
            >
              {mobileImage ? (
                <HeroPicture desktop={image} mobile={mobileImage} first={first} />
              ) : (
                <Image
                  src={image.url}
                  width={image.width}
                  height={image.height}
                  alt={image.alt}
                  // Πρώτο block: η μεγαλύτερη εικόνα της σελίδας, φορτώνει αμέσως.
                  preload={first}
                  loading={first ? undefined : 'lazy'}
                  sizes={HERO_SIZES}
                  className="size-full object-cover"
                />
              )}
            </div>
          ) : null}
        </div>
        {block.measure ? <Dimension label={block.measure} className="mt-12 sm:mt-16" /> : null}
      </Container>
    </section>
  )
}
