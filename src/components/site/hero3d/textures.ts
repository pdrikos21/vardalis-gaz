/**
 * Οι υφές (textures) της 3D σκηνής του hero (κύμα 9.14), φτιαγμένες σε
 * κώδικα στον browser: κανένα αρχείο εικόνας για κατέβασμα.
 *
 * - Βουρτσισμένο μέταλλο (χαλκός, ορείχαλκος): roughness και normal map με
 *   λεπτές γραμμές ΚΑΤΑ ΜΗΚΟΣ του σωλήνα, όπως αφήνει η κατεργασία.
 * - "Φλούδα πορτοκαλιού": η ελαφριά ανωμαλία της ηλεκτροστατικής βαφής στο
 *   περίβλημα του λέβητα και στο δοχείο διαστολής.
 * - Χυτό μέταλλο: το τραχύ σώμα του κυκλοφορητή.
 * - Το καντράν του μανόμετρου (γραμμές και αριθμοί 0 έως 4 bar).
 * - Ο τοίχος-blueprint: μπλε "χαρτί" με το πλέγμα του μηχανολογικού σχεδίου
 *   και ελαφρύ "βινιετάρισμα" (πιο σκούρες άκρες), όπως σε φωτογραφία.
 *
 * Όλα φτιάχνονται ΜΙΑ φορά (μερικά ms) και μοιράζονται σε όλη τη σκηνή.
 */
import {
  CanvasTexture,
  ClampToEdgeWrapping,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
  type Texture,
  UnsignedByteType,
} from 'three'

import { WALL } from './layout'

/** Ψευδοτυχαίοι αριθμοί με σπόρο: ίδια υφή σε κάθε φόρτωμα (και στη στατική εικόνα). */
export function seeded(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Ύψος (0..1) σε πλέγμα size x size: η βάση για normal και roughness map. */
type HeightField = Float32Array

/** Ομαλός θόρυβος (value noise) σε πλέγμα, που "κουμπώνει" στις άκρες (tileable). */
function valueNoise(size: number, cells: number, random: () => number): HeightField {
  const grid = new Float32Array(cells * cells)
  for (let index = 0; index < grid.length; index += 1) grid[index] = random()
  const out = new Float32Array(size * size)
  const at = (x: number, y: number) => grid[((y + cells) % cells) * cells + ((x + cells) % cells)]!
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const gx = (x / size) * cells
      const gy = (y / size) * cells
      const x0 = Math.floor(gx)
      const y0 = Math.floor(gy)
      // Ομαλή μετάβαση (smoothstep) ανάμεσα στα κελιά.
      const fx = gx - x0
      const fy = gy - y0
      const sx = fx * fx * (3 - 2 * fx)
      const sy = fy * fy * (3 - 2 * fy)
      const top = at(x0, y0) * (1 - sx) + at(x0 + 1, y0) * sx
      const bottom = at(x0, y0 + 1) * (1 - sx) + at(x0 + 1, y0 + 1) * sx
      out[y * size + x] = top * (1 - sy) + bottom * sy
    }
  }
  return out
}

/** Άθροισμα θορύβων σε πολλές κλίμακες (fBm): πιο φυσική ανωμαλία. */
function fractalNoise(size: number, octaves: number[], random: () => number): HeightField {
  const out = new Float32Array(size * size)
  let weight = 0
  octaves.forEach((cells, index) => {
    const amplitude = 1 / (index + 1)
    const layer = valueNoise(size, cells, random)
    for (let i = 0; i < out.length; i += 1) out[i] = out[i]! + layer[i]! * amplitude
    weight += amplitude
  })
  for (let i = 0; i < out.length; i += 1) out[i] = out[i]! / weight
  return out
}

/**
 * Γραμμές βουρτσίσματος: κάθε γραμμή του πλέγματος (κατά μήκος του άξονα x
 * του UV, δηλαδή κατά μήκος του σωλήνα) έχει δικό της τυχαίο ύψος, που
 * αλλάζει πολύ αργά. Έτσι βγαίνουν οι λεπτές παράλληλες "γρατζουνιές".
 */
function brushedField(size: number, random: () => number): HeightField {
  const out = new Float32Array(size * size)
  const base = fractalNoise(size, [4, 16], random)
  const rows = new Float32Array(size)
  for (let y = 0; y < size; y += 1) rows[y] = random()
  for (let y = 0; y < size; y += 1) {
    // Δύο-τρεις πιο έντονες γρατζουνιές ανά 100 γραμμές.
    const scratch = random() < 0.03 ? 0.6 : 0
    for (let x = 0; x < size; x += 1) {
      const wobble = Math.sin((x / size) * Math.PI * 2 * (1 + (y % 3))) * 0.08
      out[y * size + x] = rows[y]! * 0.65 + base[y * size + x]! * 0.2 + scratch + wobble
    }
  }
  return out
}

/** Normal map (σε χώρο εφαπτομένης) από πεδίο ύψους, με "δύναμη" strength. */
function normalTexture(height: HeightField, size: number, strength: number): DataTexture {
  const data = new Uint8Array(size * size * 4)
  const h = (x: number, y: number) => height[((y + size) % size) * size + ((x + size) % size)]!
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = (h(x + 1, y) - h(x - 1, y)) * strength
      const dy = (h(x, y + 1) - h(x, y - 1)) * strength
      const length = Math.hypot(dx, dy, 1)
      const index = (y * size + x) * 4
      data[index] = Math.round(((-dx / length) * 0.5 + 0.5) * 255)
      data[index + 1] = Math.round(((-dy / length) * 0.5 + 0.5) * 255)
      data[index + 2] = Math.round(((1 / length) * 0.5 + 0.5) * 255)
      data[index + 3] = 255
    }
  }
  return finish(new DataTexture(data, size, size, RGBAFormat, UnsignedByteType), false)
}

/** Roughness map (στο κανάλι G, όπως το διαβάζει το three.js) γύρω από μια βάση. */
function roughnessTexture(
  height: HeightField,
  size: number,
  base: number,
  spread: number,
): DataTexture {
  const data = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i += 1) {
    const value = Math.min(1, Math.max(0, base + (height[i]! - 0.5) * spread))
    const byte = Math.round(value * 255)
    data[i * 4] = byte
    data[i * 4 + 1] = byte
    data[i * 4 + 2] = byte
    data[i * 4 + 3] = 255
  }
  return finish(new DataTexture(data, size, size, RGBAFormat, UnsignedByteType), false)
}

/** Κοινές ρυθμίσεις: επανάληψη, mipmaps, χωρίς χρωματικό χώρο (δεδομένα, όχι χρώμα). */
function finish<T extends Texture>(texture: T, color: boolean): T {
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.generateMipmaps = true
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.anisotropy = 8
  texture.colorSpace = color ? SRGBColorSpace : NoColorSpace
  texture.needsUpdate = true
  return texture
}

export interface SurfaceMaps {
  normalMap: Texture
  roughnessMap: Texture
}

export interface SceneTextures {
  /** Βουρτσισμένο μέταλλο (χαλκός, ορείχαλκος, ανοξείδωτο). */
  brushed: SurfaceMaps
  /** Ηλεκτροστατική βαφή (λέβητας, δοχείο). */
  paint: SurfaceMaps
  /** Χυτό μέταλλο (σώμα κυκλοφορητή). */
  cast: SurfaceMaps
  /** Το καντράν του μανόμετρου. */
  dial: Texture
  /** Ο τοίχος-blueprint. */
  wall: Texture
  dispose(): void
}

/** Το καντράν: λευκό, γραμμές ανά 0,1 bar, αριθμοί 0-4, πράσινη ζώνη λειτουργίας. */
function dialTexture(): Texture {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')!
  const centre = size / 2
  context.fillStyle = '#f7f7f4'
  context.fillRect(0, 0, size, size)
  // Το τόξο της κλίμακας: 270 μοίρες, από κάτω αριστερά ως κάτω δεξιά.
  const start = Math.PI * 0.75
  const sweep = Math.PI * 1.5
  const angle = (value: number) => start + (value / 4) * sweep
  // Ζώνη λειτουργίας (1 έως 2 bar) σε πράσινο, πάνω από 3 bar σε κόκκινο.
  const band = (from: number, to: number, color: string) => {
    context.beginPath()
    context.strokeStyle = color
    context.lineWidth = 16
    context.arc(centre, centre, 190, angle(from), angle(to))
    context.stroke()
  }
  band(1, 2, '#84b82c')
  band(3, 4, '#c8352b')
  context.strokeStyle = '#1a2330'
  for (let step = 0; step <= 40; step += 1) {
    const major = step % 10 === 0
    const middle = step % 5 === 0
    const a = angle(step / 10)
    const outer = 214
    const inner = major ? 176 : middle ? 188 : 198
    context.lineWidth = major ? 7 : middle ? 4 : 2
    context.beginPath()
    context.moveTo(centre + Math.cos(a) * inner, centre + Math.sin(a) * inner)
    context.lineTo(centre + Math.cos(a) * outer, centre + Math.sin(a) * outer)
    context.stroke()
  }
  context.fillStyle = '#1a2330'
  context.font = '600 46px system-ui, sans-serif'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  for (let value = 0; value <= 4; value += 1) {
    const a = angle(value)
    context.fillText(String(value), centre + Math.cos(a) * 140, centre + Math.sin(a) * 140)
  }
  context.font = '600 34px system-ui, sans-serif'
  context.fillText('bar', centre, centre + 96)
  const texture = new CanvasTexture(canvas)
  finish(texture, true)
  texture.wrapS = ClampToEdgeWrapping
  texture.wrapT = ClampToEdgeWrapping
  return texture
}

/**
 * Ο τοίχος-blueprint: μπλε χαρτί σχεδίου με πλέγμα (λεπτές γραμμές ανά
 * 5 cm, πιο έντονες ανά 50 cm), ελαφριά "ίνα" χαρτιού και σκούρες άκρες.
 */
function wallTexture(night: boolean, random: () => number): Texture {
  const width = 2048
  const height = Math.round((width * WALL.height) / WALL.width)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')!
  const perMetre = width / WALL.width
  context.fillStyle = night ? '#113461' : '#eef2f6'
  context.fillRect(0, 0, width, height)
  // Ίνα χαρτιού: πολλές αχνές κουκκίδες.
  for (let index = 0; index < 22000; index += 1) {
    const shade = random()
    context.fillStyle = night
      ? `rgba(255,255,255,${0.012 + shade * 0.02})`
      : `rgba(16,40,70,${0.01 + shade * 0.015})`
    context.fillRect(random() * width, random() * height, 1 + random() * 2, 1)
  }
  const line = (minor: boolean) =>
    night ? `rgba(198,222,250,${minor ? 0.055 : 0.15})` : `rgba(18,71,131,${minor ? 0.08 : 0.18})`
  // Γραμμές ανά 5 cm, πιο έντονες ανά 50 cm, "κουμπωμένες" στο 0 του τοίχου.
  const step = perMetre / 20
  const offsetX = ((((WALL.width / 2 - WALL.centre[0]) * perMetre) % step) + step) % step
  const offsetY = ((((WALL.height / 2 + WALL.centre[1]) * perMetre) % step) + step) % step
  for (let index = 0; index * step <= Math.max(width, height) + step; index += 1) {
    const x = offsetX + index * step
    const y = offsetY + index * step
    const majorX = Math.round((x / perMetre - (WALL.width / 2 - WALL.centre[0])) * 20) % 10 === 0
    const majorY = Math.round((y / perMetre - (WALL.height / 2 + WALL.centre[1])) * 20) % 10 === 0
    context.lineWidth = majorX ? 2 : 1
    context.strokeStyle = line(!majorX)
    context.beginPath()
    context.moveTo(x, 0)
    context.lineTo(x, height)
    context.stroke()
    context.lineWidth = majorY ? 2 : 1
    context.strokeStyle = line(!majorY)
    context.beginPath()
    context.moveTo(0, y)
    context.lineTo(width, y)
    context.stroke()
  }
  // Βινιετάρισμα: οι άκρες λίγο πιο σκούρες, το φως "μαζεύεται" στη μέση.
  // Το κέντρο του φωτός: η εγκατάσταση (x = 0,1 m, y = 1,3 m).
  const centreX = (0.1 - WALL.centre[0] + WALL.width / 2) * perMetre
  const centreY = (WALL.centre[1] + WALL.height / 2 - 1.3) * perMetre
  const vignette = context.createRadialGradient(
    centreX,
    centreY,
    perMetre * 0.4,
    centreX,
    centreY,
    perMetre * 2.6,
  )
  vignette.addColorStop(0, 'rgba(0,0,0,0)')
  vignette.addColorStop(1, night ? 'rgba(4,12,28,0.7)' : 'rgba(30,50,80,0.16)')
  context.fillStyle = vignette
  context.fillRect(0, 0, width, height)
  const color = new CanvasTexture(canvas)
  finish(color, true)
  color.wrapS = ClampToEdgeWrapping
  color.wrapT = ClampToEdgeWrapping

  return color
}

/** Όλες οι υφές της σκηνής, με σπόρο: ίδιες σε κάθε φόρτωμα. */
export function createSceneTextures(night: boolean): SceneTextures {
  const random = seeded(1987)
  const size = 512

  const brushedHeight = brushedField(size, random)
  const brushed: SurfaceMaps = {
    normalMap: normalTexture(brushedHeight, size, 1.6),
    roughnessMap: roughnessTexture(brushedHeight, size, 0.3, 0.22),
  }

  const paintHeight = fractalNoise(size, [24, 64, 128], random)
  const paint: SurfaceMaps = {
    normalMap: normalTexture(paintHeight, size, 2.2),
    roughnessMap: roughnessTexture(paintHeight, size, 0.36, 0.14),
  }

  const castHeight = fractalNoise(size, [32, 96, 256], random)
  const cast: SurfaceMaps = {
    normalMap: normalTexture(castHeight, size, 5),
    roughnessMap: roughnessTexture(castHeight, size, 0.55, 0.3),
  }

  const dial = dialTexture()
  const wall = wallTexture(night, random)

  const all: Texture[] = [
    brushed.normalMap,
    brushed.roughnessMap,
    paint.normalMap,
    paint.roughnessMap,
    cast.normalMap,
    cast.roughnessMap,
    dial,
    wall,
  ]
  return {
    brushed,
    paint,
    cast,
    dial,
    wall,
    dispose() {
      for (const texture of all) texture.dispose()
    },
  }
}
