/**
 * Βοηθός του pnpm hero:poster (κύμα 9.14): φτιάχνει τη 3D σκηνή του hero
 * (ίδιος κώδικας με το site) στο μέγεθος που ζητά η διεύθυνση, στην τελική
 * της μορφή, με "παγωμένη" ροή και διπλή ανάλυση (για καθαρή εικόνα μετά
 * τη σμίκρυνση), και δίνει την εικόνα ως PNG (window.__poster).
 */
import { createHeroEngineScene } from '@/components/site/hero3d/HeroEngineScene'

const params = new URLSearchParams(location.search)
const width = Number(params.get('width') ?? 1600)
const height = Number(params.get('height') ?? 1200)
const canvas = document.getElementById('scene') as HTMLCanvasElement
canvas.style.width = `${width}px`
canvas.style.height = `${height}px`

const scene = await createHeroEngineScene(canvas, {
  environmentUrl: '/3d/lab.exr',
  night: true,
  assembled: true,
  frozen: true,
  pixelRatio: 2,
  preserveDrawingBuffer: true,
})
// Δύο frames για να "κάτσουν" οι σκιές και το AO, και μετά η λήψη.
scene.resize()
scene.resize()
;(window as unknown as { __poster: string }).__poster = canvas.toDataURL('image/png')
scene.dispose()
