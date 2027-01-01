/**
 * Η εγκατάσταση του hero σε 3D (κύμα 9.14): λέβητας, καμινάδα, χαλκοσωλήνες,
 * βάνες, κυκλοφορητής, μανόμετρα, δοχείο διαστολής, στηρίγματα και ροζέτες.
 *
 * Όλα είναι γεωμετρία από κώδικα, με υλικά PBR (MeshPhysicalMaterial):
 * μέταλλα με "metalness", βουρτσισμένες επιφάνειες (roughness και normal
 * maps), βαφή με clearcoat, στρογγυλεμένες ακμές (bevel) σε ό,τι είναι
 * μεταλλικό ή βαμμένο, εξάγωνα παξιμάδια και ρακόρ με φάλτσο, βίδες.
 *
 * Για να μένει γρήγορη η σκηνή (λίγα "draw calls"), τα κομμάτια κάθε ομάδας
 * με το ίδιο υλικό ενώνονται σε ΕΝΑ mesh (mergeGeometries). Κάθε ομάδα
 * (π.χ. "βάνες") κινείται μαζί στη συναρμολόγηση.
 */
import {
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  CurvePath,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  LinearSRGBColorSpace,
  LineCurve3,
  Material,
  Matrix4,
  Mesh,
  MeshDepthMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  QuadraticBezierCurve3,
  Quaternion,
  RGBADepthPacking,
  ShaderMaterial,
  Shape,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type Curve,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

import {
  BEND_RADIUS,
  BOILER,
  CLIPS,
  FLUE,
  GAUGES,
  type LineKind,
  PIPE_Z,
  PIPES,
  type Point3,
  PUMP,
  VALVES,
  VESSEL,
  WALL,
} from './layout'
import type { SceneTextures } from './textures'

// ---------------------------------------------------------------------------
// Υλικά
// ---------------------------------------------------------------------------

/** Χρώμα σε γραμμικό χώρο (οι φυσικές τιμές ανάκλασης των μετάλλων). */
function linear(r: number, g: number, b: number): Color {
  return new Color().setRGB(r, g, b, LinearSRGBColorSpace)
}

export type MaterialKey =
  | 'copper'
  | 'brass'
  | 'chrome'
  | 'steel'
  | 'whitePaint'
  | 'greyPlastic'
  | 'glass'
  | 'led'
  | 'leverRed'
  | 'leverBlue'
  | 'leverYellow'
  | 'vesselRed'
  | 'pumpBody'
  | 'pumpMotor'
  | 'dial'
  | 'gaugeGlass'
  | 'rubber'
  | 'wall'

export type Materials = Record<MaterialKey, Material>

/** Τα χρώματα της ροής μέσα στους σωλήνες (ζεστό, κρύο, αέριο). */
export const FLOW_COLORS: Record<LineKind, Color> = {
  flow: new Color('#ff4a12'),
  hot: new Color('#ff7a1a'),
  gas: new Color('#ffb800'),
  return: new Color('#1f6bff'),
  vessel: new Color('#1f6bff'),
}

/**
 * Η "ροή" σε GLSL (κοινή για τον χαλκό και για το φωτεινό pass του bloom):
 * φωτεινοί παλμοί κάθε 30 cm, που κυλούν προς τη φορά του νερού (ή του
 * αερίου), με ομαλή "ουρά", και λάμψη στο μέτωπο της συναρμολόγησης.
 */
export const FLOW_GLSL = /* glsl */ `
  float flowPulse(float dist, float time, float dir) {
    float phase = fract(dist / 0.42 - time * 0.55 * dir);
    return smoothstep(0.0, 0.04, phase) * pow(1.0 - smoothstep(0.04, 0.55, phase), 1.5);
  }
  float growFront(float dist, float grow) {
    return 1.0 - smoothstep(0.0, 0.05, grow - dist);
  }
`

export function createMaterials(textures: SceneTextures): Materials {
  const brushed = (scale: number) => ({
    roughnessMap: textures.brushed.roughnessMap,
    normalMap: textures.brushed.normalMap,
    normalScale: new Vector2(scale, scale),
  })
  const paint = (scale: number) => ({
    roughnessMap: textures.paint.roughnessMap,
    normalMap: textures.paint.normalMap,
    normalScale: new Vector2(scale, scale),
  })
  return {
    // Χαλκός: οι φυσικές τιμές ανάκλασης (F0) του γυαλισμένου χαλκού, με
    // ανισοτροπία κατά μήκος (οι αντανακλάσεις "τεντώνουν" στο βούρτσισμα).
    copper: new MeshPhysicalMaterial({
      color: linear(0.8, 0.41, 0.25),
      metalness: 1,
      roughness: 0.36,
      anisotropy: 0.4,
      ...brushed(0.32),
    }),
    brass: new MeshPhysicalMaterial({
      color: linear(0.9, 0.74, 0.4),
      metalness: 1,
      roughness: 0.3,
      ...brushed(0.22),
    }),
    chrome: new MeshPhysicalMaterial({
      color: linear(0.8, 0.81, 0.83),
      metalness: 1,
      roughness: 0.1,
    }),
    steel: new MeshPhysicalMaterial({
      color: linear(0.62, 0.63, 0.64),
      metalness: 1,
      roughness: 0.32,
      ...brushed(0.18),
    }),
    // Ηλεκτροστατική βαφή: λευκό με ελαφρύ βερνίκι (clearcoat).
    whitePaint: new MeshPhysicalMaterial({
      color: new Color('#eceeec'),
      envMapIntensity: 0.75,
      roughness: 0.42,
      clearcoat: 0.55,
      clearcoatRoughness: 0.22,
      ...paint(0.08),
    }),
    greyPlastic: new MeshPhysicalMaterial({
      color: new Color('#2b3038'),
      roughness: 0.5,
      envMapIntensity: 0.6,
      ...paint(0.06),
    }),
    glass: new MeshPhysicalMaterial({
      color: new Color('#05070a'),
      roughness: 0.06,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
    }),
    // Οι ενδείξεις που "ανάβουν" (οθόνη λέβητα, LED κυκλοφορητή): φωτίζουν
    // μόνες τους, και το bloom τους δίνει λάμψη.
    led: new MeshStandardMaterial({
      color: new Color('#0b1d10'),
      emissive: new Color('#9bdc3a'),
      emissiveIntensity: 7.0,
      roughness: 0.4,
    }),
    leverRed: new MeshPhysicalMaterial({
      color: new Color('#a8201c'),
      roughness: 0.5,
    }),
    leverBlue: new MeshPhysicalMaterial({
      color: new Color('#1b4f93'),
      roughness: 0.5,
    }),
    leverYellow: new MeshPhysicalMaterial({
      color: new Color('#dba514'),
      roughness: 0.5,
    }),
    vesselRed: new MeshPhysicalMaterial({
      color: new Color('#b3202a'),
      roughness: 0.34,
      clearcoat: 0.7,
      clearcoatRoughness: 0.16,
      ...paint(0.1),
    }),
    // Χυτοσίδηρος βαμμένος γραφίτη: το σώμα του κυκλοφορητή.
    pumpBody: new MeshPhysicalMaterial({
      color: new Color('#2a2f36'),
      roughness: 0.62,
      roughnessMap: textures.cast.roughnessMap,
      normalMap: textures.cast.normalMap,
      normalScale: new Vector2(0.5, 0.5),
    }),
    pumpMotor: new MeshPhysicalMaterial({
      color: new Color('#3a414b'),
      roughness: 0.5,
      ...paint(0.06),
    }),
    dial: new MeshStandardMaterial({ map: textures.dial, roughness: 0.55 }),
    // Το τζάμι του μανόμετρου: σχεδόν αόρατο, μόνο η αντανάκλαση.
    gaugeGlass: new MeshPhysicalMaterial({
      color: new Color('#ffffff'),
      roughness: 0.02,
      metalness: 0,
      transparent: true,
      opacity: 0.16,
      clearcoat: 1,
      depthWrite: false,
    }),
    rubber: new MeshStandardMaterial({ color: new Color('#15171a'), roughness: 0.9 }),
    wall: new MeshStandardMaterial({ map: textures.wall, roughness: 0.93, side: DoubleSide }),
  }
}

// ---------------------------------------------------------------------------
// Βοηθητικά γεωμετρίας
// ---------------------------------------------------------------------------

const UP = new Vector3(0, 1, 0)

/** Μετασχηματισμός: θέση, προσανατολισμός (ο άξονας y του σχήματος προς το axis), κλίμακα. */
function place(position: Point3 | Vector3, axis: Vector3 = UP, spin = 0): Matrix4 {
  const quaternion = new Quaternion().setFromUnitVectors(UP, axis.clone().normalize())
  if (spin) quaternion.multiply(new Quaternion().setFromAxisAngle(UP, spin))
  const vector = position instanceof Vector3 ? position : new Vector3(...position)
  return new Matrix4().compose(vector, quaternion, new Vector3(1, 1, 1))
}

/**
 * Μια "ομάδα υλικών": μαζεύει γεωμετρίες ανά υλικό και στο τέλος τις ενώνει
 * σε ένα mesh ανά υλικό. Όλες μετατρέπονται σε μη-δεικτοδοτημένες (non
 * indexed) με τα ίδια πεδία (θέση, κάθετο, UV), ώστε να ενώνονται.
 */
class Batch {
  private readonly parts = new Map<MaterialKey, BufferGeometry[]>()

  add(key: MaterialKey, geometry: BufferGeometry, matrix?: Matrix4): this {
    let prepared = geometry.index ? geometry.toNonIndexed() : geometry
    if (prepared !== geometry) geometry.dispose()
    for (const name of Object.keys(prepared.attributes)) {
      if (name !== 'position' && name !== 'normal' && name !== 'uv') prepared.deleteAttribute(name)
    }
    if (!prepared.attributes.uv) {
      const count = prepared.attributes.position!.count
      prepared.setAttribute('uv', new BufferAttribute(new Float32Array(count * 2), 2))
    }
    if (!prepared.attributes.normal) prepared.computeVertexNormals()
    if (matrix) prepared = prepared.applyMatrix4(matrix)
    const list = this.parts.get(key) ?? []
    list.push(prepared)
    this.parts.set(key, list)
    return this
  }

  /** Τα meshes της ομάδας (ένα ανά υλικό), μέσα σε ένα Group. */
  build(materials: Materials, name: string): Group {
    const group = new Group()
    group.name = name
    for (const [key, list] of this.parts) {
      const merged = mergeGeometries(list, false)
      for (const geometry of list) geometry.dispose()
      if (!merged) continue
      const mesh = new Mesh(merged, materials[key])
      mesh.name = `${name}:${key}`
      const see = key === 'gaugeGlass' || key === 'led'
      mesh.castShadow = !see && key !== 'wall'
      mesh.receiveShadow = key !== 'led'
      group.add(mesh)
    }
    return group
  }
}

/** Εξάγωνο (παξιμάδι, ρακόρ) με φάλτσο στις ακμές, με άξονα το y. */
function hexNut(acrossFlats: number, height: number): BufferGeometry {
  const radius = acrossFlats / Math.sqrt(3)
  const shape = new Shape()
  for (let index = 0; index < 6; index += 1) {
    const angle = (index / 6) * Math.PI * 2 + Math.PI / 6
    const x = Math.cos(angle) * radius
    const y = Math.sin(angle) * radius
    if (index === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  shape.closePath()
  const bevel = Math.min(0.0014, height * 0.12)
  const geometry = new ExtrudeGeometry(shape, {
    depth: height - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 1,
  })
  // Από άξονα z (extrude) σε άξονα y, κεντραρισμένο.
  geometry.translate(0, 0, -(height - bevel * 2) / 2)
  geometry.rotateX(-Math.PI / 2)
  return geometry
}

/**
 * Σώμα περιστροφής (lathe) από προφίλ (ακτίνα, ύψος), με άξονα το y: π.χ.
 * το σώμα της βάνας, το δοχείο διαστολής, ο κινητήρας. Το προφίλ έχει ήδη
 * τις στρογγυλεμένες ακμές του.
 */
function lathe(profile: Array<[number, number]>, segments = 40): BufferGeometry {
  return new LatheGeometry(
    profile.map(([r, y]) => new Vector2(Math.max(0, r), y)),
    segments,
  )
}

/** Κύλινδρος με στρογγυλεμένες ακμές (bevel), με άξονα το y. */
function roundedCylinder(radius: number, height: number, bevel: number, segments = 40) {
  const half = height / 2
  const profile: Array<[number, number]> = [[0, -half]]
  const steps = 4
  for (let step = 0; step <= steps; step += 1) {
    const angle = (step / steps) * (Math.PI / 2)
    profile.push([
      radius - bevel + Math.sin(angle) * bevel,
      -half + bevel - Math.cos(angle) * bevel,
    ])
  }
  for (let step = 0; step <= steps; step += 1) {
    const angle = (step / steps) * (Math.PI / 2)
    profile.push([radius - bevel + Math.cos(angle) * bevel, half - bevel + Math.sin(angle) * bevel])
  }
  profile.push([0, half])
  return lathe(profile, segments)
}

/** Βίδα: κεφαλή με στρογγυλεμένη κορυφή και σταυρό, με άξονα το y (η κεφαλή προς +y). */
function screwHead(radius: number): BufferGeometry {
  const height = radius * 0.55
  const profile: Array<[number, number]> = [[0, 0]]
  for (let step = 0; step <= 6; step += 1) {
    const angle = (step / 6) * (Math.PI / 2)
    profile.push([Math.cos(angle) * radius, Math.sin(angle) * height])
  }
  const head = lathe(profile, 20)
  // Ο σταυρός: δύο λεπτές "εσοχές" (σκούρες από το AO και τη σκιά).
  const slotA = new RoundedBoxGeometry(radius * 1.2, height * 0.6, radius * 0.22, 1, radius * 0.05)
  slotA.translate(0, height * 0.85, 0)
  const slotB = slotA.clone().rotateY(Math.PI / 2)
  const flat = (g: BufferGeometry) => (g.index ? g.toNonIndexed() : g.clone())
  const merged = mergeGeometries(
    [flat(head), flat(slotA), flat(slotB)].map((g) => {
      for (const name of Object.keys(g.attributes)) {
        if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name)
      }
      return g
    }),
  )!
  head.dispose()
  slotA.dispose()
  slotB.dispose()
  return merged
}

// ---------------------------------------------------------------------------
// Σωλήνες: μία γεωμετρία για όλους, με τα στοιχεία της ροής ανά κορυφή
// ---------------------------------------------------------------------------

/**
 * Η διαδρομή ενός σωλήνα: ευθύγραμμα κομμάτια, με τις γωνίες στρογγυλεμένες
 * (λυγισμένος χαλκός, ακτίνα BEND_RADIUS).
 */
export function pipeCurve(points: Point3[], bend = BEND_RADIUS): CurvePath<Vector3> {
  const path = new CurvePath<Vector3>()
  const vectors = points.map((point) => new Vector3(...point))
  let cursor = vectors[0]!.clone()
  for (let index = 1; index < vectors.length; index += 1) {
    const corner = vectors[index]!
    const next = vectors[index + 1]
    if (!next) {
      path.add(new LineCurve3(cursor, corner.clone()))
      break
    }
    const incoming = corner
      .clone()
      .sub(vectors[index - 1]!)
      .normalize()
    const outgoing = next.clone().sub(corner).normalize()
    const radius = Math.min(
      bend,
      corner.distanceTo(vectors[index - 1]!) / 2,
      next.distanceTo(corner) / 2,
    )
    const enter = corner.clone().addScaledVector(incoming, -radius)
    const leave = corner.clone().addScaledVector(outgoing, radius)
    path.add(new LineCurve3(cursor, enter))
    path.add(new QuadraticBezierCurve3(enter, corner.clone(), leave))
    cursor = leave
  }
  return path
}

export interface PipeBuild {
  mesh: Mesh
  /** Το μεγαλύτερο μήκος σωλήνα (m): ως εκεί "μεγαλώνουν" στη συναρμολόγηση. */
  maxLength: number
  /** Οι uniforms του shader: χρόνος, μήκος που έχει "στρωθεί", ένταση ροής. */
  uniforms: { uTime: { value: number }; uGrow: { value: number }; uFlow: { value: number } }
}

/** Πού αρχίζει κάθε σωλήνας σε απόσταση από τον λέβητα (η σύνδεση του δοχείου: από το ταυ). */
function startOffset(kind: LineKind): number {
  if (kind !== 'vessel') return 0
  // Η σύνδεση του δοχείου ξεκινά από το ταυ της επιστροφής: "στρώνεται" όταν
  // φτάσει εκεί η επιστροφή.
  const run = PIPES.find((pipe) => pipe.kind === 'return')!
  const curve = pipeCurve(run.points as Point3[])
  // Απόσταση από τον λέβητα ως το ταυ (y = 0.64 στο κατακόρυφο κομμάτι).
  const points = curve.getSpacedPoints(400)
  let best = 0
  let distance = Number.POSITIVE_INFINITY
  points.forEach((point, index) => {
    const gap = Math.hypot(point.x - 0.3, point.y - 0.64)
    if (gap < distance) {
      distance = gap
      best = index
    }
  })
  return (best / 400) * curve.getLength()
}

/**
 * Όλοι οι σωλήνες σε ΕΝΑ mesh (ένα draw call). Κάθε κορυφή ξέρει: πόσο απέχει
 * από τον λέβητα κατά μήκος του σωλήνα (aDist), το χρώμα της ροής
 * (aFlowColor) και προς τα πού κυλά (aDir). Ο shader του χαλκού τα
 * χρησιμοποιεί για: (1) να "στρώνει" τους σωλήνες στη συναρμολόγηση και (2)
 * να κυλά φωτεινούς παλμούς μέσα τους.
 */
export function buildPipes(materials: Materials): PipeBuild {
  const geometries: BufferGeometry[] = []
  let maxLength = 0
  for (const run of PIPES) {
    // Λίγο μέσα στον λέβητα: καμία χαραμάδα.
    const points = run.points.map((point) => [...point] as [number, number, number])
    if (run.kind !== 'vessel') points[0]![1] += 0.02
    const curve = pipeCurve(points) as unknown as Curve<Vector3>
    const length = (curve as unknown as CurvePath<Vector3>).getLength()
    // Ένα τμήμα ανά 8 mm: αρκετά για ομαλές καμπύλες, λίγα τρίγωνα.
    const segments = Math.max(40, Math.ceil(length / 0.008))
    const geometry = new TubeGeometry(curve, segments, run.diameter / 2, 16, false)
    const count = geometry.attributes.position!.count
    const uv = geometry.attributes.uv as BufferAttribute
    const offset = startOffset(run.kind)
    const dist = new Float32Array(count)
    const color = new Float32Array(count * 3)
    const dir = new Float32Array(count)
    const flow = FLOW_COLORS[run.kind]
    for (let index = 0; index < count; index += 1) {
      const along = uv.getX(index) * length
      dist[index] = offset + along
      color[index * 3] = flow.r
      color[index * 3 + 1] = flow.g
      color[index * 3 + 2] = flow.b
      dir[index] = run.direction
      // Το βούρτσισμα επαναλαμβάνεται ανά 20 cm κατά μήκος.
      uv.setX(index, along / 0.2)
    }
    geometry.setAttribute('aDist', new BufferAttribute(dist, 1))
    geometry.setAttribute('aFlowColor', new BufferAttribute(color, 3))
    geometry.setAttribute('aDir', new BufferAttribute(dir, 1))
    maxLength = Math.max(maxLength, offset + length)
    geometries.push(geometry)
  }
  const merged = mergeGeometries(geometries, false)!
  for (const geometry of geometries) geometry.dispose()

  const uniforms = { uTime: { value: 0 }, uGrow: { value: 10 }, uFlow: { value: 1 } }
  const copper = (materials.copper as MeshPhysicalMaterial).clone()
  copper.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float aDist;
        attribute vec3 aFlowColor;
        attribute float aDir;
        varying float vDist;
        varying vec3 vFlowColor;
        varying float vDir;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vDist = aDist;
        vFlowColor = aFlowColor;
        vDir = aDir;`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uGrow;
        uniform float uFlow;
        varying float vDist;
        varying vec3 vFlowColor;
        varying float vDir;
        ${FLOW_GLSL}`,
      )
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        // Συναρμολόγηση: ο σωλήνας υπάρχει μόνο ως εκεί που έχει "στρωθεί".
        if (vDist > uGrow) discard;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        // Η ροή "ζωγραφίζεται" ελαφρά πάνω στον χαλκό. Η λάμψη γύρω της
        // έρχεται από το φωτεινό pass (glow.ts).
        float pulse = flowPulse(vDist, uTime, vDir);
        float front = growFront(vDist, uGrow);
        totalEmissiveRadiance += vFlowColor * (pulse * 0.9 * uFlow + front * 1.5);`,
      )
  }
  copper.customProgramCacheKey = () => 'hero-pipes'

  const mesh = new Mesh(merged, copper)
  mesh.name = 'pipes:copper'
  mesh.castShadow = true
  mesh.receiveShadow = true

  // Η σκιά ακολουθεί τη συναρμολόγηση (ίδιο "κόψιμο" στον χάρτη σκιών).
  const depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking })
  depth.onBeforeCompile = (shader) => {
    shader.uniforms.uGrow = uniforms.uGrow
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float aDist;\nvarying float vDist;',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDist = aDist;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGrow;\nvarying float vDist;')
      .replace(
        '#include <clipping_planes_fragment>',
        '#include <clipping_planes_fragment>\nif (vDist > uGrow) discard;',
      )
  }
  depth.customProgramCacheKey = () => 'hero-pipes-depth'
  mesh.customDepthMaterial = depth

  return { mesh, maxLength, uniforms }
}

/**
 * Το υλικό των σωλήνων για το φωτεινό pass: ΜΟΝΟ το φως της ροής (και του
 * μετώπου της συναρμολόγησης), σε "HDR" τιμές που μετά θολώνουν (bloom).
 */
export function pipeGlowMaterial(uniforms: PipeBuild['uniforms']): ShaderMaterial {
  return new ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      attribute float aDist;
      attribute vec3 aFlowColor;
      attribute float aDir;
      varying float vDist;
      varying vec3 vFlowColor;
      varying float vDir;
      void main() {
        vDist = aDist;
        vFlowColor = aFlowColor;
        vDir = aDir;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uGrow;
      uniform float uFlow;
      varying float vDist;
      varying vec3 vFlowColor;
      varying float vDir;
      ${FLOW_GLSL}
      void main() {
        if (vDist > uGrow) discard;
        float glow = flowPulse(vDist, uTime, vDir) * 1.1 * uFlow + growFront(vDist, uGrow) * 4.0;
        gl_FragColor = vec4(vFlowColor * glow, 1.0);
      }
    `,
  })
}

/** Πόσο απέχει από τον λέβητα (κατά μήκος του σωλήνα του) ένα σημείο της εγκατάστασης. */
export function distanceAlong(kind: LineKind, at: Point3): number {
  const run = PIPES.find((pipe) => pipe.kind === kind)!
  const curve = pipeCurve(run.points as Point3[])
  const points = curve.getSpacedPoints(400)
  const target = new Vector3(...at)
  let best = 0
  let distance = Number.POSITIVE_INFINITY
  points.forEach((point, index) => {
    const gap = point.distanceTo(target)
    if (gap < distance) {
      distance = gap
      best = index
    }
  })
  return startOffset(kind) + (best / 400) * curve.getLength()
}

// ---------------------------------------------------------------------------
// Τα εξαρτήματα
// ---------------------------------------------------------------------------

/** Ο τοίχος-blueprint, πίσω από όλα. */
export function buildWall(materials: Materials): Mesh {
  const wall = new Mesh(new PlaneGeometry(WALL.width, WALL.height), materials.wall)
  wall.position.set(WALL.centre[0], WALL.centre[1], 0)
  wall.receiveShadow = true
  wall.name = 'wall'
  return wall
}

/**
 * Ο επιτοίχιος λέβητας: βαμμένο περίβλημα με στρογγυλεμένες ακμές, μπροστινό
 * καπάκι (η "χαραμάδα" του φαίνεται από τη σκιά), κάτω πίνακας χειρισμού με
 * οθόνη και κουμπιά, κάτω πλάκα, και τα ρακόρ των συνδέσεων από κάτω.
 */
export function buildBoiler(materials: Materials): Group {
  const batch = new Batch()
  const [cx, cy, cz] = BOILER.centre
  const [width, height, depth] = BOILER.size
  const front = cz + depth / 2

  batch.add(
    'whitePaint',
    new RoundedBoxGeometry(width, height, depth, 5, 0.026),
    place([cx, cy, cz]),
  )
  // Μπροστινό καπάκι: λίγο πιο "έξω" από το σώμα.
  batch.add(
    'whitePaint',
    new RoundedBoxGeometry(width - 0.016, height * 0.74, 0.012, 4, 0.006),
    place([cx, cy + height * 0.1, front + 0.002]),
  )
  // Πίνακας χειρισμού (σκούρο πλαστικό) στο κάτω μέρος της πρόσοψης.
  const panelY = BOILER.bottom + 0.075
  batch.add(
    'greyPlastic',
    new RoundedBoxGeometry(width - 0.03, 0.105, 0.016, 4, 0.006),
    place([cx, panelY, front]),
  )
  // Η οθόνη (μαύρο γυαλί) και οι ενδείξεις της.
  batch.add(
    'glass',
    new RoundedBoxGeometry(0.118, 0.046, 0.004, 2, 0.0015),
    place([cx - 0.04, panelY, front + 0.009]),
  )
  // "Μπάρες" θερμοκρασίας (χωρίς κείμενο) και ένδειξη λειτουργίας.
  for (let bar = 0; bar < 5; bar += 1) {
    batch.add(
      'led',
      new RoundedBoxGeometry(0.0085, 0.008 + bar * 0.0045, 0.002, 1, 0.0006),
      place([
        cx - 0.088 + bar * 0.013,
        panelY - 0.013 + (0.008 + bar * 0.0045) / 2,
        front + 0.0115,
      ]),
    )
  }
  batch.add(
    'led',
    new RoundedBoxGeometry(0.036, 0.016, 0.002, 1, 0.0006),
    place([cx - 0.01, panelY + 0.006, front + 0.0115]),
  )
  // Κουμπιά (χρώμιο) και περιστροφικός επιλογέας.
  for (let button = 0; button < 3; button += 1) {
    batch.add(
      'chrome',
      roundedCylinder(0.0075, 0.007, 0.002, 24),
      place([cx + 0.055 + button * 0.024, panelY - 0.004, front + 0.011], new Vector3(0, 0, 1)),
    )
  }
  batch.add(
    'chrome',
    roundedCylinder(0.016, 0.012, 0.003, 32),
    place([cx + 0.164, panelY, front + 0.013], new Vector3(0, 0, 1)),
  )
  // Κάτω πλάκα, από όπου βγαίνουν οι συνδέσεις.
  batch.add(
    'greyPlastic',
    new RoundedBoxGeometry(width - 0.02, 0.012, depth - 0.02, 2, 0.004),
    place([cx, BOILER.bottom + 0.004, cz]),
  )
  // Τα ρακόρ κάθε σύνδεσης: εξάγωνο παξιμάδι και ορειχάλκινος σύνδεσμος.
  for (const run of PIPES) {
    if (run.kind === 'vessel') continue
    const [x] = run.points[0]!
    batch.add('brass', hexNut(0.032, 0.016), place([x, BOILER.bottom - 0.012, PIPE_Z]))
    batch.add(
      'brass',
      roundedCylinder(run.diameter / 2 + 0.0045, 0.02, 0.0015, 24),
      place([x, BOILER.bottom - 0.03, PIPE_Z]),
    )
  }
  return batch.build(materials, 'boiler')
}

/** Η ομοαξονική καμινάδα: πάνω από τον λέβητα, καμπύλη 90° και μέσα στον τοίχο. */
export function buildFlue(materials: Materials): Group {
  const batch = new Batch()
  const [x, y, z] = FLUE.from
  const radius = FLUE.radius
  const bendRadius = 0.085
  // Κολάρο στο σημείο σύνδεσης με τον λέβητα.
  batch.add('chrome', roundedCylinder(radius + 0.006, 0.018, 0.003), place([x, y + 0.009, z]))
  batch.add(
    'whitePaint',
    roundedCylinder(radius, FLUE.rise, 0.002),
    place([x, y + FLUE.rise / 2, z]),
  )
  // Η καμπύλη: τέταρτο τόρου, από "προς τα πάνω" σε "προς τον τοίχο".
  const elbow = new TorusGeometry(bendRadius, radius, 24, 24, Math.PI / 2)
  elbow.rotateY(Math.PI / 2)
  batch.add('whitePaint', elbow, place([x, y + FLUE.rise, z - bendRadius]))
  const reach = z - bendRadius
  batch.add(
    'whitePaint',
    roundedCylinder(radius, reach + 0.02, 0.002),
    place([x, y + FLUE.rise + bendRadius, reach / 2 - 0.01], new Vector3(0, 0, 1)),
  )
  // Ροζέτα στον τοίχο.
  batch.add(
    'whitePaint',
    roundedCylinder(radius + 0.03, 0.01, 0.004),
    place([x, y + FLUE.rise + bendRadius, 0.004], new Vector3(0, 0, 1)),
  )
  return batch.build(materials, 'flue')
}

/**
 * Σφαιρικές βάνες: ορειχάλκινο σώμα με εξάγωνα άκρα, άξονας με παξιμάδι,
 * βαμμένη λαβή (κόκκινη, μπλε ή κίτρινη) παράλληλη στον σωλήνα (ανοιχτή).
 */
export function buildValves(materials: Materials): Group {
  const batch = new Batch()
  const leverKey: Record<(typeof VALVES)[number]['lever'], MaterialKey> = {
    red: 'leverRed',
    blue: 'leverBlue',
    yellow: 'leverYellow',
  }
  for (const valve of VALVES) {
    const [x, y, z] = valve.at
    // Σώμα: "φουσκωτό" στη μέση (η σφαίρα), πιο στενό στα άκρα.
    batch.add(
      'brass',
      lathe([
        [0, -0.034],
        [0.0145, -0.034],
        [0.0155, -0.031],
        [0.0155, -0.02],
        [0.019, -0.012],
        [0.0205, 0],
        [0.019, 0.012],
        [0.0155, 0.02],
        [0.0155, 0.031],
        [0.0145, 0.034],
        [0, 0.034],
      ]),
      place([x, y, z]),
    )
    batch.add('brass', hexNut(0.03, 0.012), place([x, y - 0.03, z]))
    batch.add('brass', hexNut(0.03, 0.012), place([x, y + 0.03, z]))
    // Ο άξονας (προς τον θεατή) και το παξιμάδι του.
    batch.add(
      'brass',
      roundedCylinder(0.0055, 0.03, 0.001, 20),
      place([x, y, z + 0.028], new Vector3(0, 0, 1)),
    )
    batch.add('chrome', hexNut(0.011, 0.006), place([x, y, z + 0.044], new Vector3(0, 0, 1)))
    // Η λαβή: επίπεδη, με στρογγυλεμένες ακμές, προς τα κάτω (ανοιχτή).
    const lever = new RoundedBoxGeometry(0.022, 0.1, 0.007, 3, 0.003)
    // Λίγο στραμμένη (όπως στην πράξη), ώστε να πιάνει το φως από τα πλάγια.
    lever.rotateY(0.45)
    batch.add(leverKey[valve.lever], lever, place([x, y - 0.038, z + 0.042]))
  }
  return batch.build(materials, 'valves')
}

/**
 * Κυκλοφορητής: χυτό σώμα πάνω στον σωλήνα, με ρακόρ πάνω-κάτω, κινητήρας
 * με πτερύγια ψύξης προς τα εμπρός, πίνακας με φωτεινό δακτύλιο και βίδες.
 */
export function buildPump(materials: Materials): Group {
  const batch = new Batch()
  const [x, y, z] = PUMP.centre
  const forward = new Vector3(0, 0, 1)
  // Το σώμα πάνω στον σωλήνα (κατακόρυφο) και τα ρακόρ του.
  batch.add('pumpBody', roundedCylinder(0.024, 0.13, 0.004), place([x, y, z]))
  batch.add('brass', hexNut(0.042, 0.018), place([x, y + 0.074, z]))
  batch.add('brass', hexNut(0.042, 0.018), place([x, y - 0.074, z]))
  // Το "σαλιγκάρι" (volute) και η φλάντζα του κινητήρα.
  batch.add('pumpBody', roundedCylinder(0.05, 0.044, 0.008), place([x, y, z + 0.018], forward))
  // Ο κινητήρας, με πτερύγια ψύξης γύρω γύρω.
  batch.add('pumpMotor', roundedCylinder(0.041, 0.07, 0.006), place([x, y, z + 0.072], forward))
  for (let fin = 0; fin < 12; fin += 1) {
    const finGeometry = new RoundedBoxGeometry(0.004, 0.009, 0.06, 1, 0.0015)
    finGeometry.translate(0, 0.043, 0)
    finGeometry.rotateZ((fin / 12) * Math.PI * 2)
    batch.add('pumpMotor', finGeometry, new Matrix4().makeTranslation(x, y, z + 0.072))
  }
  // Ο πίνακας ελέγχου μπροστά: στρογγυλεμένο κουτί, φωτεινός δακτύλιος, κουμπί.
  batch.add(
    'greyPlastic',
    new RoundedBoxGeometry(0.078, 0.078, 0.02, 4, 0.008),
    place([x, y, z + 0.115]),
  )
  const ring = new TorusGeometry(0.02, 0.0022, 10, 48)
  batch.add('led', ring, new Matrix4().makeTranslation(x, y + 0.004, z + 0.1262))
  batch.add(
    'chrome',
    roundedCylinder(0.0075, 0.004, 0.0015, 24),
    place([x, y + 0.004, z + 0.127], forward),
  )
  // Τέσσερις βίδες στις γωνίες του πίνακα.
  for (const [dx, dy] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as const) {
    batch.add(
      'chrome',
      screwHead(0.0035),
      place([x + dx * 0.03, y + dy * 0.03, z + 0.125], forward, Math.PI / 4),
    )
  }
  return batch.build(materials, 'pump')
}

/**
 * Μανόμετρα: ορειχάλκινο ταυ προς τα εμπρός, χρωμέ κέλυφος με στρογγυλεμένο
 * δακτύλιο, καντράν με κλίμακα 0-4 bar, κόκκινη βελόνα στο 1,5 bar, τζάμι.
 */
export function buildGauges(materials: Materials): Group {
  const batch = new Batch()
  const forward = new Vector3(0, 0, 1)
  for (const gauge of GAUGES) {
    const [x, y, z] = gauge.at
    // Το ταυ πάνω στον σωλήνα και ο σύνδεσμος προς τα εμπρός.
    batch.add('brass', roundedCylinder(0.0155, 0.036, 0.0015, 24), place([x, y, z]))
    batch.add('brass', roundedCylinder(0.007, 0.03, 0.001, 20), place([x, y, z + 0.024], forward))
    batch.add('brass', hexNut(0.017, 0.008), place([x, y, z + 0.034], forward))
    // Κέλυφος και δακτύλιος.
    const face = z + 0.052
    batch.add(
      'chrome',
      roundedCylinder(0.034, 0.018, 0.004, 48),
      place([x, y, face - 0.009], forward),
    )
    const bezel = new TorusGeometry(0.0325, 0.0035, 12, 64)
    batch.add('chrome', bezel, new Matrix4().makeTranslation(x, y, face + 0.001))
    const dial = new CircleGeometry(0.031, 64)
    batch.add('dial', dial, new Matrix4().makeTranslation(x, y, face + 0.0005))
    // Βελόνα στο 1,5 bar (η κλίμακα: 270 μοίρες από κάτω αριστερά).
    const needle = new RoundedBoxGeometry(0.0022, 0.026, 0.0012, 1, 0.0005)
    needle.translate(0, 0.009, 0)
    const value = 1.5
    const canvasAngle = Math.PI * 0.75 + (value / 4) * Math.PI * 1.5
    // Στο canvas η γωνία μετρά δεξιόστροφα από τον άξονα x με το y προς τα κάτω.
    // Στο 3D η γωνία μετρά αντίστροφα (y προς τα πάνω), και η βελόνα κοιτά το +y.
    const angle = -canvasAngle - Math.PI / 2
    needle.rotateZ(angle)
    batch.add('leverRed', needle, new Matrix4().makeTranslation(x, y, face + 0.0022))
    batch.add(
      'chrome',
      roundedCylinder(0.0026, 0.002, 0.0008, 16),
      place([x, y, face + 0.0032], forward),
    )
    const glass = new CircleGeometry(0.031, 48)
    batch.add('gaugeGlass', glass, new Matrix4().makeTranslation(x, y, face + 0.004))
  }
  return batch.build(materials, 'gauges')
}

/**
 * Δοχείο διαστολής: κόκκινος κύλινδρος με θόλους πάνω-κάτω, βαλβίδα αέρα
 * στην κορυφή, ρακόρ από κάτω, ιμάντας στήριξης και βάση με δύο βίδες.
 */
export function buildVessel(materials: Materials): Group {
  const batch = new Batch()
  const [x, y, z] = VESSEL.centre
  const radius = VESSEL.radius
  const half = VESSEL.height / 2
  const dome = radius * 0.55
  const profile: Array<[number, number]> = [[0, -half]]
  for (let step = 0; step <= 10; step += 1) {
    const angle = (step / 10) * (Math.PI / 2)
    profile.push([Math.sin(angle) * radius, -half + dome - Math.cos(angle) * dome])
  }
  for (let step = 0; step <= 10; step += 1) {
    const angle = (step / 10) * (Math.PI / 2)
    profile.push([Math.cos(angle) * radius, half - dome + Math.sin(angle) * dome])
  }
  profile.push([0, half])
  batch.add('vesselRed', lathe(profile, 64), place([x, y, z]))
  // Η "ραφή" στη μέση (ελαφρώς προεξέχουσα).
  const seam = new TorusGeometry(radius + 0.0005, 0.0022, 8, 64)
  seam.rotateX(Math.PI / 2)
  batch.add('vesselRed', seam, new Matrix4().makeTranslation(x, y - 0.02, z))
  // Βαλβίδα αέρα στην κορυφή, με το καπάκι της.
  batch.add('brass', roundedCylinder(0.008, 0.016, 0.0015, 20), place([x, y + half + 0.006, z]))
  batch.add('rubber', roundedCylinder(0.0065, 0.01, 0.002, 20), place([x, y + half + 0.018, z]))
  // Ρακόρ σύνδεσης από κάτω.
  batch.add('brass', roundedCylinder(0.011, 0.02, 0.0015, 24), place([x, y - half - 0.004, z]))
  batch.add('brass', hexNut(0.026, 0.012), place([x, y - half - 0.02, z]))
  // Ιμάντας στήριξης και βάση στον τοίχο, με δύο βίδες.
  const strap = new TorusGeometry(radius + 0.003, 0.0035, 8, 64)
  strap.rotateX(Math.PI / 2)
  strap.scale(1, 3.2, 1)
  batch.add('steel', strap, new Matrix4().makeTranslation(x, y + 0.07, z))
  batch.add(
    'steel',
    new RoundedBoxGeometry(0.11, 0.05, 0.016, 2, 0.004),
    place([x, y + 0.07, 0.008]),
  )
  for (const dx of [-0.038, 0.038]) {
    batch.add('chrome', screwHead(0.0055), place([x + dx, y + 0.07, 0.016], new Vector3(0, 0, 1)))
  }
  return batch.build(materials, 'vessel')
}

/**
 * Στηρίγματα σωλήνων: κολάρο με λάστιχο, ντίζα, βάση με βίδα στον τοίχο.
 */
export function buildFixings(materials: Materials): Group {
  const batch = new Batch()
  const forward = new Vector3(0, 0, 1)
  for (const clip of CLIPS) {
    const [x, y, z] = clip
    const band = new TorusGeometry(0.0145, 0.0032, 10, 40)
    band.rotateX(Math.PI / 2)
    batch.add('steel', band, new Matrix4().makeTranslation(x, y, z))
    const insert = new TorusGeometry(0.0118, 0.0022, 8, 40)
    insert.rotateX(Math.PI / 2)
    batch.add('rubber', insert, new Matrix4().makeTranslation(x, y, z))
    batch.add(
      'steel',
      roundedCylinder(0.004, z - 0.02, 0.0008, 16),
      place([x, y, (z - 0.02) / 2 + 0.004], forward),
    )
    batch.add('steel', roundedCylinder(0.009, 0.005, 0.0015, 28), place([x, y, 0.0025], forward))
    batch.add('steel', screwHead(0.0032), place([x, y, 0.005], forward))
  }
  return batch.build(materials, 'fixings')
}
