'use client'

/**
 * Το lightbox του gallery (κύμα 9.14), με το Yet Another React Lightbox
 * (MIT): πλήρης οθόνη, swipe, βέλη και Esc από το πληκτρολόγιο, pinch-to-zoom
 * και διπλό πάτημα για μεγέθυνση (Zoom), λεζάντες (Captions) και μετρητής.
 *
 * Κατεβαίνει ΜΟΝΟ όταν ο επισκέπτης ανοίξει μια φωτογραφία (dynamic import
 * από το ProjectGallery). Κάθε φωτογραφία έχει srcset από τα έτοιμα πλάτη
 * του CMS (480 έως 2560 px): ο browser παίρνει όσο χρειάζεται η οθόνη.
 */
import React from 'react'
import Lightbox, { type Slide } from 'yet-another-react-lightbox'
import Captions from 'yet-another-react-lightbox/plugins/captions'
import Counter from 'yet-another-react-lightbox/plugins/counter'
import Zoom from 'yet-another-react-lightbox/plugins/zoom'
import 'yet-another-react-lightbox/styles.css'
import 'yet-another-react-lightbox/plugins/captions.css'
import 'yet-another-react-lightbox/plugins/counter.css'

export interface LightboxSlide {
  src: string
  width: number
  height: number
  alt: string
  caption: string | null
  srcSet: Array<{ src: string; width: number; height: number }>
}

export default function GalleryLightbox({
  slides,
  index,
  onClose,
  onView,
}: {
  slides: LightboxSlide[]
  index: number
  onClose: () => void
  onView?: (index: number) => void
}) {
  const items: Slide[] = slides.map((slide) => ({
    src: slide.src,
    width: slide.width,
    height: slide.height,
    alt: slide.alt,
    description: slide.caption ?? undefined,
    srcSet: slide.srcSet,
  }))
  return (
    <Lightbox
      open
      index={index}
      close={onClose}
      slides={items}
      plugins={[Zoom, Captions, Counter]}
      on={{ view: ({ index: current }) => onView?.(current) }}
      zoom={{ maxZoomPixelRatio: 2.5, scrollToZoom: true }}
      captions={{ descriptionTextAlign: 'center', descriptionMaxLines: 3 }}
      controller={{ closeOnBackdropClick: true }}
      labels={{
        Previous: 'Προηγούμενη φωτογραφία',
        Next: 'Επόμενη φωτογραφία',
        Close: 'Κλείσιμο',
        'Zoom in': 'Μεγέθυνση',
        'Zoom out': 'Σμίκρυνση',
        Lightbox: 'Φωτογραφίες σε πλήρη οθόνη',
        Carousel: 'Φωτογραφίες',
        Slide: 'Φωτογραφία',
        'Photo gallery': 'Φωτογραφίες',
        '{index} of {total}': '{index} από {total}',
      }}
      styles={{ container: { backgroundColor: 'rgb(11 29 54 / 0.96)' } }}
    />
  )
}
