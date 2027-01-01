'use client'

/**
 * Το 3D hero (κύμα 9.14): η εγκατάσταση θέρμανσης σε 3D, με "progressive
 * enhancement".
 *
 *  1. Αμέσως: η στατική εικόνα της ίδιας σκηνής (webp, κάτω από 200 KB), με
 *     τα hotspots στη θέση τους. Είναι το LCP της σελίδας: φορτώνει γρήγορα
 *     και σε αργό κινητό.
 *  2. Με την πρώτη κίνηση του επισκέπτη (ποντίκι, scroll, άγγιγμα, πλήκτρο)
 *     και ΜΟΝΟ σε ικανή συσκευή (WebGL2, αρκετή μνήμη και πυρήνες, όχι
 *     "εξοικονόμηση δεδομένων", οθόνη από 768 px): κατεβαίνει η 3D σκηνή
 *     (three.js και HDRI) και παίρνει τη θέση της εικόνας.
 *  3. Με "μειωμένη κίνηση", χωρίς WebGL ή σε κινητό: μένει η εικόνα, με τα
 *     ίδια hotspots. Τίποτα δεν χάνεται.
 *
 * Η σκηνή σταματά όταν φύγει από την οθόνη ή κρυφτεί η καρτέλα. Αν χαθεί το
 * WebGL, γυρνά στην εικόνα (χωρίς μαύρο κουτί).
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'

import { assetUrl } from '@/lib/asset-url'
import { cn } from '@/lib/cn'

import { type HotspotItem, Hotspots } from './Hotspots'
import {
  HOTSPOT_ANCHORS,
  HOTSPOT_PARTS,
  type HotspotPart,
  projectToFrame,
  SMALL_SCREEN_HIDDEN,
} from './layout'
import type { HeroEngineScene } from './HeroEngineScene'

/** poster: η εικόνα, loading: κατεβαίνει η σκηνή, live: παίζει η 3D σκηνή. */
type Mode = 'poster' | 'loading' | 'live'

/** Οι κινήσεις που "ξυπνούν" τη σκηνή (και το ποντίκι, όχι μόνο scroll). */
const WAKE_EVENTS = ['pointermove', 'scroll', 'wheel', 'pointerdown', 'touchstart', 'keydown']

/** Μετά από τόση ώρα (ms από το άνοιγμα) η σκηνή μπαίνει έτοιμη, χωρίς συναρμολόγηση. */
const ASSEMBLY_WINDOW_MS = 4000

/**
 * Μπορεί αυτή η συσκευή να παίξει άνετα τη σκηνή;
 *
 * Αυτοματοποιημένοι browsers (tests, crawlers: navigator.webdriver) δεν
 * φορτώνουν 3D, εκτός αν το ζητήσει η διεύθυνση με ?engine=force (τα E2E
 * της σκηνής). Το ?engine=force παρακάμπτει και τον έλεγχο της συσκευής
 * (ΟΧΙ τη μειωμένη κίνηση ή την έλλειψη WebGL2).
 */
export function canRunEngine(): boolean {
  if (typeof window === 'undefined') return false
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  const forced = new URLSearchParams(window.location.search).get('engine') === 'force'
  if (!forced && navigator.webdriver) return false
  if (forced) {
    try {
      return Boolean(document.createElement('canvas').getContext('webgl2'))
    } catch {
      return false
    }
  }
  if (!window.matchMedia('(min-width: 768px)').matches) return false
  const connection = (navigator as { connection?: { saveData?: boolean } }).connection
  if (connection?.saveData) return false
  const memory = (navigator as { deviceMemory?: number }).deviceMemory ?? 8
  if (memory < 4 || (navigator.hardwareConcurrency ?? 4) < 4) return false
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'))
  } catch {
    return false
  }
}

/** Η αναλογία της φαρδιάς "σκηνής" (desktop) και της στατικής της εικόνας. */
export const STAGE_ASPECT = 12 / 5

/** Οι αρχικές θέσεις των hotspots: η προβολή της κάμερας στο κάδρο. */
function positionsFor(aspect: number): Record<HotspotPart, { x: number; y: number }> {
  return Object.fromEntries(
    HOTSPOT_PARTS.map((part) => [part, projectToFrame(HOTSPOT_ANCHORS[part], aspect)]),
  ) as Record<HotspotPart, { x: number; y: number }>
}

export function HeroEngine({
  hotspots,
  alt,
  first,
  stage,
}: {
  hotspots: HotspotItem[]
  /** Φαρδιά "σκηνή" σε όλο το πλάτος του hero από 1024 px (αλλιώς κουτί 4:3). */
  stage: boolean
  /** Περιγραφή της εικόνας (alt). */
  alt: string
  /** Πρώτο block της σελίδας: η εικόνα φορτώνει αμέσως, με υψηλή προτεραιότητα. */
  first: boolean
}) {
  const frameRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [mode, setMode] = useState<Mode>('poster')
  // Τα hotspots κρύβονται όσο κρατά η συναρμολόγηση (δεν υπάρχουν ακόμα τα εξαρτήματα).
  const [assembling, setAssembling] = useState(false)
  const positions = useMemo(() => positionsFor(4 / 3), [])
  const widePositions = useMemo(() => positionsFor(STAGE_ASPECT), [])

  useEffect(() => {
    const frame = frameRef.current
    const canvas = canvasRef.current
    if (!frame || !canvas || !canRunEngine()) return
    let scene: HeroEngineScene | null = null
    let cancelled = false
    let visible = true

    /** Οι θέσεις των hotspots σε κάθε frame: κατευθείαν στο DOM. */
    const moveHotspots = (list: Array<{ part: HotspotPart; x: number; y: number }>) => {
      for (const { part, x, y } of list) {
        const element = frame.querySelector<HTMLElement>(`[data-hotspot="${part}"]`)
        if (!element) continue
        element.style.left = `${x * 100}%`
        element.style.top = `${y * 100}%`
      }
    }

    const wake = () => {
      for (const event of WAKE_EVENTS) window.removeEventListener(event, wake, true)
      setMode('loading')
      const assembled = performance.now() > ASSEMBLY_WINDOW_MS
      if (!assembled) setAssembling(true)
      import('./HeroEngineScene')
        .then(({ createHeroEngineScene }) =>
          createHeroEngineScene(canvas, {
            environmentUrl: assetUrl('/3d/lab.exr'),
            // Η σκηνή είναι πάντα σε σκούρο blueprint (όπως η στατική της εικόνα).
            night: true,
            assembled,
            // Τα hotspots εμφανίζονται όταν "κάτσουν" τα εξαρτήματα.
            onAssembled: () => setAssembling(false),
            onFrame: moveHotspots,
            onContextLost: () => {
              scene?.dispose()
              scene = null
              setMode('poster')
              setAssembling(false)
              // Πίσω στις θέσεις της εικόνας (οι κλάσεις CSS ανά πλάτος οθόνης).
              for (const element of frame.querySelectorAll<HTMLElement>('[data-hotspot]')) {
                element.style.removeProperty('left')
                element.style.removeProperty('top')
              }
            },
          }),
        )
        .then((created) => {
          if (cancelled) {
            created.dispose()
            return
          }
          scene = created
          // Μετρήσεις για τα tests (όρια: 100.000 τρίγωνα, 50 draw calls).
          const stats = created.stats()
          canvas.dataset.triangles = String(stats.triangles)
          canvas.dataset.calls = String(stats.calls)
          setMode('live')
          if (visible && !document.hidden) created.start()
        })
        .catch(() => {
          // Χωρίς 3D (π.χ. δεν κατέβηκε το HDRI): μένει η εικόνα.
          if (!cancelled) {
            setMode('poster')
            setAssembling(false)
          }
        })
    }
    for (const event of WAKE_EVENTS) {
      window.addEventListener(event, wake, { capture: true, passive: true })
    }

    // Παίζει μόνο όσο φαίνεται.
    const observer = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting)
      if (!scene) return
      if (visible && !document.hidden) scene.start()
      else scene.stop()
    })
    observer.observe(frame)
    const onVisibility = () => {
      if (!scene) return
      if (document.hidden || !visible) scene.stop()
      else scene.start()
    }
    document.addEventListener('visibilitychange', onVisibility)

    // Κλίση με το ποντίκι: η θέση του σε σχέση με το κέντρο του κάδρου.
    const onPointer = (event: PointerEvent) => {
      if (!scene || event.pointerType === 'touch') return
      const rect = frame.getBoundingClientRect()
      const x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      const y = ((event.clientY - rect.top) / rect.height) * 2 - 1
      scene.pointer(x, y)
    }
    window.addEventListener('pointermove', onPointer, { passive: true })
    const onResize = () => scene?.resize()
    window.addEventListener('resize', onResize)

    return () => {
      cancelled = true
      for (const event of WAKE_EVENTS) window.removeEventListener(event, wake, true)
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('resize', onResize)
      scene?.dispose()
    }
  }, [])

  return (
    <div
      ref={frameRef}
      data-hero-engine={mode}
      className={cn(
        'relative aspect-[4/3] overflow-hidden rounded-card bg-night ring-1 ring-white/10',
        stage && 'lg:absolute lg:inset-0 lg:aspect-auto lg:rounded-none lg:ring-0',
      )}
    >
      {/* Η στατική εικόνα της ίδιας σκηνής: το LCP, και ό,τι βλέπει όποιος δεν
          παίζει 3D. Απλό <picture>: έτοιμα αρχεία (φαρδύ για desktop, 4:3 για
          κινητό) σε δύο πλάτη, χωρίς τον optimizer του Next. */}
      <picture>
        {stage ? (
          <source
            media="(min-width: 1024px)"
            srcSet={`${assetUrl('/3d/hero-wide-1280.webp')} 1280w, ${assetUrl('/3d/hero-wide-1920.webp')} 1920w`}
            sizes="100vw"
            width={1920}
            height={800}
          />
        ) : null}
        <img
          src={assetUrl('/3d/hero-box-1200.webp')}
          srcSet={`${assetUrl('/3d/hero-box-800.webp')} 800w, ${assetUrl('/3d/hero-box-1200.webp')} 1200w`}
          sizes="(min-width: 1024px) 34rem, (min-width: 640px) calc(100vw - 4rem), calc(100vw - 2.5rem)"
          width={1200}
          height={900}
          alt={alt}
          loading={first ? 'eager' : 'lazy'}
          fetchPriority={first ? 'high' : undefined}
          decoding="async"
          className={cn(
            'absolute inset-0 size-full object-cover transition-opacity duration-500 ease-precise',
            mode === 'live' && 'opacity-0',
          )}
        />
      </picture>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={cn(
          'absolute inset-0 size-full transition-opacity duration-500 ease-precise',
          mode === 'live' ? 'opacity-100' : 'opacity-0',
        )}
      />
      {hotspots.length > 0 ? (
        <div
          className={cn(
            'transition-opacity duration-500 ease-precise',
            assembling && 'invisible opacity-0',
          )}
        >
          <Hotspots
            items={hotspots}
            positions={positions}
            widePositions={stage ? widePositions : undefined}
            night
            trackAs="hero"
            hideOnSmall={SMALL_SCREEN_HIDDEN}
          />
        </div>
      ) : null}
    </div>
  )
}
