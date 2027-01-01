/**
 * Η 3D σκηνή του hero (κύμα 9.14): μια πραγματική εγκατάσταση θέρμανσης με
 * φυσικό αέριο, σε ποιότητα "φωτογραφίας προϊόντος".
 *
 * Φωτισμός και απόδοση:
 *  - Φωτισμός από HDRI (studio της Poly Haven, CC0): οι αντανακλάσεις του
 *    χαλκού και του χρωμίου είναι αληθινά softbox ενός studio.
 *  - Υλικά PBR (MeshPhysicalMaterial), ACES Filmic tone mapping.
 *  - Κύριο φως με απαλές σκιές στον τοίχο, contact shadows εκεί που τα
 *    εξαρτήματα ακουμπούν, ambient occlusion (SSAO) στις "χαραμάδες".
 *  - Bloom μόνο σε ό,τι φωτίζει μόνο του (ροή, οθόνη, LED).
 *  - Antialiasing (MSAA x4).
 *
 * Κίνηση:
 *  - Συναρμολόγηση στην είσοδο: ο λέβητας "κάθεται" στη θέση του, οι
 *    σωλήνες "στρώνονται" από τον λέβητα προς τα έξω, και κάθε εξάρτημα
 *    μπαίνει όταν φτάσει ο σωλήνας του.
 *  - Φωτεινή ροή στους σωλήνες (πορτοκαλί ζεστό, μπλε επιστροφή, κίτρινο αέριο).
 *  - Μικρή κλίση της κάμερας ανάλογα με τη θέση του ποντικιού.
 *
 * Ταχύτητα:
 *  - Σταματά όταν δεν φαίνεται (stop), και η σελίδα την ξαναξεκινά (start).
 *  - Μετρά τα frames: αν αργούν, κλείνει πρώτα το SSAO, μετά μειώνει την
 *    ανάλυση (lib/render-quality.ts).
 *  - Σκιές και contact shadows υπολογίζονται ΜΟΝΟ όσο κινούνται τα
 *    εξαρτήματα· μετά μένουν έτοιμες.
 */
import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  SpotLight,
  EquirectangularReflectionMapping,
  Euler,
  HalfFloatType,
  type Material,
  MathUtils,
  type Mesh,
  MeshBasicMaterial,
  MeshNormalMaterial,
  NoBlending,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  type Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
  type Group,
  type Object3D,
} from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js'

import { createFrameMeter, nextPixelRatio, startPixelRatio } from '@/lib/render-quality'

import { AmbientOcclusionPass } from './ambientOcclusion'
import {
  buildBoiler,
  buildFixings,
  buildFlue,
  buildGauges,
  buildPipes,
  buildPump,
  buildValves,
  buildVessel,
  buildWall,
  createMaterials,
  distanceAlong,
  pipeGlowMaterial,
} from './build'
import { createContactShadows, proximityMaterial } from './contactShadows'
import { GlowPass } from './glow'
import {
  CAMERA,
  cameraFor,
  GAUGES,
  HOTSPOT_ANCHORS,
  type HotspotPart,
  type Point3,
  PUMP,
  VALVES,
  VESSEL,
} from './layout'
import { createSceneTextures } from './textures'

export interface HotspotPosition {
  part: HotspotPart
  /** Θέση στο πλαίσιο, 0..1 από αριστερά και από πάνω. */
  x: number
  y: number
}

export interface SceneStats {
  /** Draw calls και τρίγωνα της κύριας απόδοσης της σκηνής. */
  calls: number
  triangles: number
}

export interface HeroEngineScene {
  start(): void
  stop(): void
  resize(): void
  /** Η θέση του ποντικιού (-1..1), για την κλίση της κάμερας. */
  pointer(x: number, y: number): void
  /** Μετρήσεις για τα tests (όρια: 100.000 τρίγωνα, 50 draw calls). */
  stats(): SceneStats
  dispose(): void
}

export interface HeroEngineOptions {
  /** Η διεύθυνση του HDRI (.exr). */
  environmentUrl: string
  /** Σκούρο (blueprint) ή ανοιχτό φόντο. */
  night: boolean
  /** Χωρίς συναρμολόγηση (π.χ. για τη στατική εικόνα): κατευθείαν η τελική μορφή. */
  assembled?: boolean
  /** Χωρίς χρόνο: η ροή "παγωμένη" σε μια ωραία θέση (για τη στατική εικόνα). */
  frozen?: boolean
  /** Αναλογία pixel (π.χ. 2 για τη στατική εικόνα). Αλλιώς της οθόνης, με όριο. */
  pixelRatio?: number
  /** Κρατά την εικόνα μετά το render (για λήψη της στατικής εικόνας). */
  preserveDrawingBuffer?: boolean
  onReady?: () => void
  /** Τέλος της συναρμολόγησης (αμέσως, αν ξεκινά συναρμολογημένη). */
  onAssembled?: () => void
  onFrame?: (hotspots: HotspotPosition[]) => void
  onContextLost?: () => void
}

/** Ομαλή επιβράδυνση (ease out cubic) και "μικρή υπέρβαση" (ease out back). */
const easeOut = (t: number) => 1 - (1 - t) ** 3
const easeOutBack = (t: number) => {
  const c = 1.4
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2
}
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const clamp01 = (t: number) => Math.min(1, Math.max(0, t))

/** Σε ποιον σωλήνα είναι κάθε βάνα (από το χρώμα της λαβής). */
const VALVE_LINE = { red: 'flow', yellow: 'gas', blue: 'return' } as const

/** Ο χρόνος της συναρμολόγησης (s): πότε αρχίζουν και πόσο κρατούν τα βήματα. */
const TIMELINE = {
  boiler: { start: 0, duration: 0.8 },
  flue: { start: 0.25, duration: 0.7 },
  pipes: { start: 0.55, duration: 1.35 },
  part: 0.5,
  fixings: { duration: 0.5 },
}

/**
 * "Κόβει" ένα υλικό όπως τους σωλήνες στη συναρμολόγηση (μόνο ό,τι έχει
 * στρωθεί, aDist <= uGrow): για τα βοηθητικά passes (normals, contact shadows).
 */
function clipByGrow<T extends Material>(material: T, uGrow: { value: number }): T {
  const previous = material.onBeforeCompile.bind(material)
  material.onBeforeCompile = (shader, renderer) => {
    previous(shader, renderer)
    shader.uniforms.uGrow = uGrow
    // Οι δηλώσεις μπαίνουν στην αρχή (πριν από το main), ώστε να δουλεύει σε
    // κάθε είδος υλικού, και ο έλεγχος στην αρχή του main.
    shader.vertexShader = `attribute float aDist;\nvarying float vDist;\n${shader.vertexShader.replace(
      'void main() {',
      'void main() {\nvDist = aDist;',
    )}`
    shader.fragmentShader = `uniform float uGrow;\nvarying float vDist;\n${shader.fragmentShader.replace(
      'void main() {',
      'void main() {\nif (vDist > uGrow) discard;',
    )}`
  }
  const key = material.customProgramCacheKey.bind(material)
  material.customProgramCacheKey = () => `${key()}|grow`
  return material
}

export async function createHeroEngineScene(
  canvas: HTMLCanvasElement,
  options: HeroEngineOptions,
): Promise<HeroEngineScene> {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: options.preserveDrawingBuffer ?? false,
  })
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = options.night ? 1.12 : 1.0
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  // Η σκηνή πιάνει όλο το πλάτος του hero: ως 1,5 pixel ανά pixel οθόνης.
  let pixelRatio = options.pixelRatio ?? Math.min(1.5, startPixelRatio(window.devicePixelRatio))
  renderer.setPixelRatio(pixelRatio)

  const onContextLost = (event: Event) => {
    event.preventDefault()
    options.onContextLost?.()
  }
  canvas.addEventListener('webglcontextlost', onContextLost)

  // ---- Περιβάλλον (HDRI) ----
  const scene = new Scene()
  const background = new Color(options.night ? '#0b1d36' : '#f4f7fa')
  scene.background = background
  const pmrem = new PMREMGenerator(renderer)
  const exr = await new EXRLoader().setDataType(HalfFloatType).loadAsync(options.environmentUrl)
  exr.mapping = EquirectangularReflectionMapping
  const environment: Texture = pmrem.fromEquirectangular(exr).texture
  exr.dispose()
  pmrem.dispose()
  scene.environment = environment
  scene.environmentIntensity = options.night ? 0.5 : 0.5
  // Τα softbox του studio πάνω-αριστερά, όπως το κύριο φως.
  scene.environmentRotation = new Euler(0, MathUtils.degToRad(-35), 0)

  // ---- Υφές, υλικά, εξαρτήματα ----
  const textures = createSceneTextures(options.night)
  const materials = createMaterials(textures)
  const pipes = buildPipes(materials)
  const wall = buildWall(materials)
  const boiler = buildBoiler(materials)
  const flue = buildFlue(materials)
  const valves = buildValves(materials)
  const pump = buildPump(materials)
  const gauges = buildGauges(materials)
  const vessel = buildVessel(materials)
  const fixings = buildFixings(materials)
  for (const mesh of [...gauges.children] as Mesh[]) {
    if (mesh.name.endsWith(':gaugeGlass')) mesh.userData.noOcclusion = true
  }
  scene.add(wall, pipes.mesh, boiler, flue, valves, pump, gauges, vessel, fixings)

  // ---- Φως με σκιές ----
  // Κύριο φως: spot πάνω-αριστερά, σαν μεγάλο softbox. Η απόσταση και η
  // γωνία του δίνουν την ομαλή διαβάθμιση (πιο φωτεινό πάνω αριστερά) που
  // κάνει τις επίπεδες επιφάνειες να "έχουν όγκο".
  const key = new SpotLight(0xfff1e2, options.night ? 15 : 13, 0, MathUtils.degToRad(30), 1, 2)
  key.position.set(-1.35, 2.75, 2.2)
  key.target.position.set(0.05, 1.05, 0)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  key.shadow.bias = -0.0002
  key.shadow.normalBias = 0.01
  key.shadow.radius = 8
  key.shadow.camera.near = 0.8
  key.shadow.camera.far = 6
  scene.add(key, key.target)
  // Απαλό φως από δεξιά-πίσω: "περίγραμμα" στον χαλκό και στο δοχείο.
  const rim = new DirectionalLight(options.night ? 0x9cc4ff : 0xdfe9ff, 0.6)
  rim.position.set(2.4, 1.6, 0.6)
  scene.add(rim)

  // ---- Contact shadows ----
  const proximityPipes = clipByGrow(proximityMaterial(0.9), pipes.uniforms.uGrow)
  const contact = createContactShadows(scene, {
    centre: [0.08, 1.15],
    width: 1.5,
    height: 1.9,
    darkness: options.night ? 0.95 : 0.75,
    materialFor: (mesh, standard) => (mesh === pipes.mesh ? proximityPipes : standard),
  })
  scene.add(contact.plane)

  // ---- Κάμερα ----
  const camera = new PerspectiveCamera(CAMERA.fov, 4 / 3, 0.1, 20)
  const basePosition = new Vector3(...CAMERA.position)
  const target = new Vector3(...CAMERA.target)
  camera.position.copy(basePosition)
  camera.lookAt(target)

  // ---- Post-processing ----
  const size = new Vector2()
  const renderTarget = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 })
  const composer = new EffectComposer(renderer, renderTarget)
  composer.addPass(new RenderPass(scene, camera))
  const normalPipes = clipByGrow(
    new MeshNormalMaterial({ blending: NoBlending }),
    pipes.uniforms.uGrow,
  )
  const occlusion = new AmbientOcclusionPass(scene, camera, 1, 1, (mesh, normal) =>
    mesh === pipes.mesh ? normalPipes : normal,
  )
  composer.addPass(occlusion)
  // Λάμψη μόνο στα φωτεινά: η ροή στους σωλήνες και τα LED.
  const pipeGlow = pipeGlowMaterial(pipes.uniforms)
  const ledGlow = new MeshBasicMaterial({ color: new Color('#9bdc3a').multiplyScalar(2.5) })
  const bloom = new GlowPass(renderer, scene, camera, (mesh) =>
    mesh === pipes.mesh ? pipeGlow : mesh.name.endsWith(':led') ? ledGlow : null,
  )
  composer.addPass(bloom)
  composer.addPass(new OutputPass())

  function resize() {
    const width = Math.max(1, canvas.clientWidth)
    const height = Math.max(1, canvas.clientHeight)
    renderer.setSize(width, height, false)
    composer.setPixelRatio(pixelRatio)
    composer.setSize(width, height)
    size.set(width, height)
    const aspect = width / height
    // Η κάμερα για αυτή την αναλογία (layout.ts: φαρδιά "σκηνή", κουτί, όρθιο).
    const pose = cameraFor(aspect)
    basePosition.set(...pose.position)
    target.set(...pose.target)
    camera.aspect = aspect
    camera.fov = pose.fov
    camera.updateProjectionMatrix()
    camera.position.copy(basePosition)
    camera.lookAt(target)
  }
  resize()

  // ---- Συναρμολόγηση ----
  /** Πότε (s) φτάνει ο σωλήνας σε απόσταση d από τον λέβητα. */
  function timeForDistance(distance: number): number {
    const { start, duration } = TIMELINE.pipes
    const share = distance / pipes.maxLength
    // Αντίστροφο του easeInOut (αριθμητικά, λίγα βήματα αρκούν).
    let low = 0
    let high = 1
    for (let step = 0; step < 24; step += 1) {
      const middle = (low + high) / 2
      if (easeInOut(middle) < share) low = middle
      else high = middle
    }
    return start + high * duration
  }
  const rest = new Map<Object3D, Vector3>()
  const entries: Array<{ object: Group; at: number; offset: Vector3; back: boolean }> = [
    { object: boiler, at: TIMELINE.boiler.start, offset: new Vector3(0, 0.1, 0.35), back: false },
    { object: flue, at: TIMELINE.flue.start, offset: new Vector3(0, 0.12, 0), back: false },
    {
      object: valves,
      at: timeForDistance(
        Math.min(...VALVES.map((valve) => distanceAlong(VALVE_LINE[valve.lever], valve.at))),
      ),
      offset: new Vector3(0, 0, 0.2),
      back: true,
    },
    {
      object: pump,
      at: timeForDistance(distanceAlong('flow', PUMP.centre)) - 0.1,
      offset: new Vector3(0, 0, 0.3),
      back: true,
    },
    {
      object: gauges,
      at: timeForDistance(
        Math.min(distanceAlong('flow', GAUGES[0]!.at), distanceAlong('return', GAUGES[1]!.at)),
      ),
      offset: new Vector3(0, 0, 0.2),
      back: true,
    },
    {
      object: vessel,
      at: timeForDistance(
        distanceAlong('vessel', [VESSEL.centre[0], 0.64, VESSEL.centre[2]] as Point3),
      ),
      offset: new Vector3(0.25, 0, 0.15),
      back: true,
    },
    {
      object: fixings,
      at: TIMELINE.pipes.start + TIMELINE.pipes.duration - 0.2,
      offset: new Vector3(0, 0, 0.08),
      back: false,
    },
  ]
  for (const entry of entries) rest.set(entry.object, entry.object.position.clone())
  const assemblyEnd =
    Math.max(
      TIMELINE.pipes.start + TIMELINE.pipes.duration,
      ...entries.map((entry) => entry.at + TIMELINE.part),
    ) + 0.05

  let elapsed = options.assembled ? assemblyEnd : 0
  let flowTime = options.frozen ? 0.35 : 0

  function applyAssembly(time: number) {
    for (const entry of entries) {
      const base = rest.get(entry.object)!
      const duration = entry.object === boiler ? TIMELINE.boiler.duration : TIMELINE.part
      const progress = clamp01((time - entry.at) / duration)
      const eased = entry.back ? easeOutBack(progress) : easeOut(progress)
      entry.object.visible = progress > 0
      entry.object.position.copy(base).addScaledVector(entry.offset, 1 - eased)
    }
    const { start, duration } = TIMELINE.pipes
    const grow = easeInOut(clamp01((time - start) / duration)) * pipes.maxLength
    pipes.uniforms.uGrow.value = time >= assemblyEnd ? 1000 : grow
    // Η ροή "ανάβει" όταν στρωθούν οι σωλήνες. Το SSAO μετά τη συναρμολόγηση.
    pipes.uniforms.uFlow.value = clamp01((time - (start + duration * 0.8)) / 0.6)
    occlusion.intensity = 1.0 * clamp01((time - assemblyEnd + 0.4) / 0.4)
  }

  // ---- Κλίση με το ποντίκι ----
  const pointerTarget = new Vector2()
  const pointerNow = new Vector2()
  const offset = new Vector3()
  function applyTilt() {
    pointerNow.lerp(pointerTarget, 0.06)
    offset.copy(basePosition).sub(target)
    offset.applyAxisAngle(new Vector3(0, 1, 0), pointerNow.x * 0.07)
    const side = new Vector3().crossVectors(offset, new Vector3(0, 1, 0)).normalize()
    offset.applyAxisAngle(side, pointerNow.y * 0.04)
    camera.position.copy(target).add(offset)
    camera.lookAt(target)
  }

  // ---- Hotspots: θέση στην οθόνη ----
  const anchors = Object.entries(HOTSPOT_ANCHORS).map(([part, point]) => ({
    part: part as HotspotPart,
    point: new Vector3(...point),
  }))
  const projected = new Vector3()
  function hotspotPositions(): HotspotPosition[] {
    camera.updateMatrixWorld()
    return anchors.map(({ part, point }) => {
      projected.copy(point).project(camera)
      return { part, x: projected.x * 0.5 + 0.5, y: 0.5 - projected.y * 0.5 }
    })
  }

  // ---- Render ----
  let shadowsDirty = true
  function render() {
    const moving = elapsed < assemblyEnd + 0.1
    if (moving || shadowsDirty) {
      renderer.shadowMap.autoUpdate = false
      renderer.shadowMap.needsUpdate = true
      contact.update(renderer)
      shadowsDirty = moving
    }
    composer.render()
  }

  const meter = createFrameMeter()
  let frame = 0
  let last = 0
  let running = false
  let slowSteps = 0

  function loop(now: number) {
    if (!running) return
    frame = requestAnimationFrame(loop)
    const delta = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60
    const frameMs = last ? now - last : 0
    last = now
    const wasAssembling = elapsed < assemblyEnd
    elapsed += delta
    if (!options.frozen) flowTime += delta
    applyAssembly(elapsed)
    if (wasAssembling && elapsed >= assemblyEnd) options.onAssembled?.()
    pipes.uniforms.uTime.value = flowTime
    applyTilt()
    render()
    options.onFrame?.(hotspotPositions())

    // Ποιότητα: αν τα frames αργούν, πρώτα κλείνει το SSAO, μετά πέφτει η ανάλυση.
    const average = meter.add(frameMs)
    if (average !== null && average > 25) {
      slowSteps += 1
      if (occlusion.enabled) {
        occlusion.enabled = false
      } else {
        const next = nextPixelRatio(pixelRatio, average)
        if (next !== pixelRatio) {
          pixelRatio = next
          renderer.setPixelRatio(pixelRatio)
          resize()
        } else if (slowSteps > 3) {
          bloom.enabled = false
        }
      }
    }
  }

  applyAssembly(elapsed)
  pipes.uniforms.uTime.value = flowTime
  // Πρώτο frame αμέσως: μετά ο καμβάς μπορεί να εμφανιστεί.
  render()
  options.onReady?.()
  if (elapsed >= assemblyEnd) options.onAssembled?.()
  options.onFrame?.(hotspotPositions())

  return {
    start() {
      if (running) return
      running = true
      last = 0
      frame = requestAnimationFrame(loop)
    },
    stop() {
      running = false
      cancelAnimationFrame(frame)
    },
    resize() {
      resize()
      shadowsDirty = true
      if (!running) render()
    },
    pointer(x, y) {
      pointerTarget.set(MathUtils.clamp(x, -1, 1), MathUtils.clamp(y, -1, 1))
    },
    stats() {
      // Μία "καθαρή" απόδοση της ΤΕΛΙΚΗΣ σκηνής (συναρμολογημένης, χωρίς
      // post-processing), για μέτρηση. Μετά γυρνά εκεί που ήταν.
      applyAssembly(assemblyEnd + 1)
      const info = renderer.info
      const autoReset = info.autoReset
      info.autoReset = false
      info.reset()
      const scratch = new WebGLRenderTarget(size.x, size.y)
      renderer.setRenderTarget(scratch)
      renderer.render(scene, camera)
      renderer.setRenderTarget(null)
      scratch.dispose()
      const result = { calls: info.render.calls, triangles: info.render.triangles }
      info.autoReset = autoReset
      applyAssembly(elapsed)
      return result
    },
    dispose() {
      running = false
      cancelAnimationFrame(frame)
      canvas.removeEventListener('webglcontextlost', onContextLost)
      scene.traverse((object) => {
        const mesh = object as Mesh
        if (mesh.isMesh) mesh.geometry.dispose()
      })
      for (const material of Object.values(materials)) material.dispose()
      ;(pipes.mesh.material as Material).dispose()
      pipes.mesh.customDepthMaterial?.dispose()
      proximityPipes.dispose()
      normalPipes.dispose()
      pipeGlow.dispose()
      ledGlow.dispose()
      textures.dispose()
      environment.dispose()
      contact.dispose()
      composer.dispose()
      renderTarget.dispose()
      renderer.dispose()
    },
  }
}
