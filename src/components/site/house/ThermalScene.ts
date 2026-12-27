/**
 * Η 3D θερμική κάμερα (κύμα 10.3): το ίδιο σπίτι με τη "Διαδρομή του
 * αερίου" (buildHouse.ts), ζωγραφισμένο με τα χρώματα μιας θερμικής
 * κάμερας, από έξω.
 *
 * Η εικόνα χωρίζεται στα δύο με μια γραμμή που σέρνει ο επισκέπτης:
 * αριστερά "πριν" (παλιός λέβητας πετρελαίου), δεξιά "μετά" (λέβητας
 * αερίου συμπύκνωσης). Η σκηνή ζωγραφίζεται δύο φορές σε κάθε frame, μία
 * για κάθε πλευρά (scissor), με άλλες "θερμοκρασίες" (lib/thermal.ts).
 *
 * Το αρχείο κατεβαίνει ΜΟΝΟ όταν η ενότητα πλησιάσει (dynamic import στο
 * SavingsHouse.tsx), μαζί με το three.js.
 */
import {
  AdditiveBlending,
  Color,
  DoubleSide,
  Group,
  LineBasicMaterial,
  type Material,
  Mesh,
  type Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector3,
  Vector4,
  WebGLRenderer,
} from 'three'

import { createFrameMeter, nextPixelRatio, startPixelRatio } from '@/lib/render-quality'
import { thermalGlsl, thermalHex, type ThermalReading } from '@/lib/thermal'

import { buildHouse } from './buildHouse'
import type { SceneOptions } from './HouseScene'

export interface ThermalScene {
  /** Πού είναι η γραμμή της σύγκρισης (0 = όλο "μετά", 1 = όλο "πριν"). */
  setSplit(split: number): void
  /** Οι "θερμοκρασίες" των δύο πλευρών και το μέγεθος του σπιτιού. */
  setState(state: { before: ThermalReading; after: ThermalReading; scale: number }): void
  /** Ξεκινά / σταματά την κίνηση (περιστροφή, καυσαέρια). */
  start(): void
  stop(): void
  resize(width: number, height: number): void
  dispose(): void
}

/**
 * Οι "πηγές" ζέστης μέσα στο σπίτι (στο φυσικό του μέγεθος): το δωμάτιο
 * με τον λέβητα, το απέναντι δωμάτιο και ο όροφος. Με τον παλιό λέβητα η
 * ζέστη είναι άνιση: πολύ κοντά στον λέβητα, λιγότερη μακριά του.
 */
const HEAT_SPOTS: Array<[number, number, number, number]> = [
  [-2.6, 1.6, 0.5, 1],
  [2.6, 1.6, 0.5, -0.6],
  [0.5, 4.6, 0.5, 0.2],
]

const GLSL_THERMAL = thermalGlsl()

/**
 * Το υλικό "θερμοκρασίας" για τις επιφάνειες του σπιτιού: η βασική
 * θερμοκρασία του μέρους, η ανισότητα των δωματίων, λίγος "θόρυβος"
 * αισθητήρα και ελαφριά σκίαση στις γωνίες, για να φαίνεται το σχήμα.
 */
function surfaceMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: {
      uTemp: { value: 0.2 },
      uUneven: { value: 0 },
      uSpots: { value: HEAT_SPOTS.map(() => new Vector4()) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      varying vec3 vNormal;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTemp;
      uniform float uUneven;
      uniform vec4 uSpots[${HEAT_SPOTS.length}];
      varying vec3 vWorld;
      varying vec3 vNormal;
      ${GLSL_THERMAL}
      float hash(vec3 p) {
        return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
      }
      void main() {
        float spot = 0.0;
        for (int i = 0; i < ${HEAT_SPOTS.length}; i++) {
          vec3 d = vWorld - uSpots[i].xyz;
          spot += uSpots[i].w * exp(-dot(d, d) / 30.0);
        }
        float t = uTemp + uUneven * spot;
        t += (hash(floor(vWorld * 5.0)) - 0.5) * 0.02;
        float facing = abs(dot(normalize(vNormal), normalize(cameraPosition - vWorld)));
        t *= 0.86 + 0.14 * facing;
        gl_FragColor = vec4(thermal(t), 1.0);
      }
    `,
  })
}

/** Τα καυσαέρια: ένα "σύννεφο" που ανεβαίνει, πιο ζεστό στη βάση του. */
function plumeMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uTemp: { value: 0 }, uStrength: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTemp;
      uniform float uStrength;
      varying vec2 vUv;
      ${GLSL_THERMAL}
      void main() {
        float r = length(vUv - 0.5) * 2.0;
        float a = smoothstep(1.0, 0.0, r) * uStrength;
        gl_FragColor = vec4(thermal(uTemp) * a, a);
      }
    `,
  })
}

/** Πόσα "σύννεφα" καυσαερίων ανεβαίνουν ταυτόχρονα. */
const PUFFS = 8

export function createThermalScene(
  canvas: HTMLCanvasElement,
  options: SceneOptions = {},
): ThermalScene {
  const renderer = new WebGLRenderer({ canvas, antialias: true })
  // Ανάλυση: της οθόνης (με όριο), και πιο χαμηλή αν η συσκευή δεν προλαβαίνει.
  let pixelRatio = startPixelRatio(window.devicePixelRatio)
  renderer.setPixelRatio(pixelRatio)
  renderer.setScissorTest(true)
  const frameMeter = createFrameMeter()

  // Αν χαθεί το WebGL: σταματά η κίνηση και ειδοποιείται το component.
  const onContextLost = (event: Event) => {
    event.preventDefault()
    running = false
    cancelAnimationFrame(frame)
    options.onLost?.()
  }
  canvas.addEventListener('webglcontextlost', onContextLost)

  const scene = new Scene()
  scene.background = new Color(thermalHex(0.03))
  const camera = new PerspectiveCamera(32, 4 / 3, 0.1, 200)

  // Τα υλικά: ένα για κάθε μέρος του σπιτιού, με τη δική του θερμοκρασία.
  const wall = surfaceMaterial()
  const roof = surfaceMaterial()
  const glass = surfaceMaterial()
  const flue = surfaceMaterial()
  const ground = surfaceMaterial()
  // Λεπτές σκούρες γραμμές στις ακμές: βοηθούν να "διαβάζεται" το σχήμα.
  const line = new LineBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3 })

  const model = new Group()
  scene.add(model)
  const { house, upper, chimney, chimneyTop } = buildHouse({
    floor: ground,
    slab: wall,
    wall,
    upperWall: wall,
    roof,
    glass,
    line,
    upperLine: line,
  })
  model.add(house, upper)
  // Η καμινάδα παίρνει το δικό της υλικό (η θερμοκρασία των καυσαερίων).
  chimney.material = flue

  // Το έδαφος γύρω από το σπίτι: κρύο.
  const groundPlane = new Mesh(new PlaneGeometry(120, 120), ground)
  groundPlane.rotation.x = -Math.PI / 2
  scene.add(groundPlane)

  // Τα καυσαέρια.
  const plume = plumeMaterial()
  const puffs = Array.from({ length: PUFFS }, () => {
    const puff = new Mesh(new PlaneGeometry(1, 1), plume)
    model.add(puff)
    return puff
  })

  // ---------------- Κατάσταση ----------------
  let split = 0.5
  let before: ThermalReading | null = null
  let after: ThermalReading | null = null
  let targetScale = 1
  let scale = 1
  let running = false
  let frame = 0
  let width = 1
  let height = 1
  let time = 0
  let last = performance.now()
  const target = new Vector3()

  /** Οι θερμοκρασίες μιας πλευράς στα υλικά. */
  const apply = (reading: ThermalReading) => {
    wall.uniforms.uTemp!.value = reading.wall
    roof.uniforms.uTemp!.value = reading.roof
    glass.uniforms.uTemp!.value = reading.glass
    flue.uniforms.uTemp!.value = reading.flue
    ground.uniforms.uTemp!.value = 0.06
    for (const material of [wall, roof, glass]) material.uniforms.uUneven!.value = reading.uneven
    plume.uniforms.uTemp!.value = 0.3 + reading.plume * 0.62
    plume.uniforms.uStrength!.value = reading.plume * 0.95
  }

  const render = () => {
    if (!before || !after) return
    scale += (targetScale - scale) * 0.08
    model.scale.setScalar(scale)
    // Οι πηγές ζέστης μεγαλώνουν μαζί με το σπίτι.
    HEAT_SPOTS.forEach(([x, y, z, strength], index) => {
      for (const material of [wall, roof, glass]) {
        ;(material.uniforms.uSpots!.value as Vector4[])[index]!.set(
          x * scale,
          y * scale,
          z * scale,
          strength,
        )
      }
    })

    // Κάμερα: αργή "βόλτα" μπροστά από το σπίτι (από λοξά αριστερά ως λοξά δεξιά).
    const angle = 0.5 + Math.sin(time * 0.12) * 0.42
    const distance = 27 * scale * (camera.aspect < 1 ? 1 + (1 - camera.aspect) * 1.1 : 1)
    target.set(0, 4.6 * scale, 0)
    camera.position.set(Math.sin(angle) * distance, 7.5 * scale, Math.cos(angle) * distance)
    camera.lookAt(target)

    // Καυσαέρια: "σύννεφα" που ανεβαίνουν, μεγαλώνουν και σβήνουν.
    puffs.forEach((puff, index) => {
      const phase = (time * 0.32 + index / PUFFS) % 1
      puff.position.set(
        chimneyTop.x + Math.sin(phase * 5 + index) * 0.25,
        chimneyTop.y + phase * 3.2,
        chimneyTop.z,
      )
      puff.scale.setScalar(0.8 + phase * 2.6)
      puff.quaternion.copy(camera.quaternion)
    })

    // Δύο φορές: αριστερά "πριν", δεξιά "μετά".
    const cut = Math.round(width * split)
    renderer.setViewport(0, 0, width, height)
    apply(before)
    renderer.setScissor(0, 0, cut, height)
    renderer.render(scene, camera)
    apply(after)
    renderer.setScissor(cut, 0, width - cut, height)
    renderer.render(scene, camera)
  }

  const loop = (now: number) => {
    if (!running) return
    time += Math.min(0.1, (now - last) / 1000)
    // Κάθε λίγα frames: αν η συσκευή αργεί, μικρότερη ανάλυση.
    const average = frameMeter.add(now - last)
    last = now
    if (average !== null) {
      const next = nextPixelRatio(pixelRatio, average)
      if (next !== pixelRatio) {
        pixelRatio = next
        renderer.setPixelRatio(next)
        renderer.setSize(width, height, false)
      }
    }
    render()
    frame = requestAnimationFrame(loop)
  }

  return {
    setSplit(value) {
      split = Math.min(1, Math.max(0, value))
      if (!running) render()
    },
    setState(state) {
      before = state.before
      after = state.after
      targetScale = state.scale
      if (!running) {
        // Χωρίς κίνηση: το νέο μέγεθος αμέσως.
        scale = targetScale
        render()
      }
    },
    start() {
      if (running) return
      running = true
      last = performance.now()
      frame = requestAnimationFrame(loop)
    },
    stop() {
      running = false
      cancelAnimationFrame(frame)
    },
    resize(nextWidth, nextHeight) {
      if (nextWidth === 0 || nextHeight === 0) return
      width = nextWidth
      height = nextHeight
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      render()
    },
    dispose() {
      this.stop()
      canvas.removeEventListener('webglcontextlost', onContextLost)
      scene.traverse((object: Object3D) => {
        const mesh = object as Mesh
        mesh.geometry?.dispose()
        const material = mesh.material as Material | Material[] | undefined
        for (const item of Array.isArray(material) ? material : material ? [material] : []) {
          item.dispose()
        }
      })
      renderer.dispose()
    },
  }
}
