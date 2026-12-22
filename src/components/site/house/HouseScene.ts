/**
 * Η 3D σκηνή της "Διαδρομής του αερίου" (κύμα 10.2), με three.js.
 *
 * Ένα διώροφο σπίτι σε τομή, σαν μηχανολογικό σχέδιο: σκούρο φόντο, λεπτές
 * γραμμές, ο δρόμος με τον αγωγό του αερίου, ο μετρητής, οι σωληνώσεις, ο
 * λέβητας και τα καλοριφέρ. Όλα φτιάχνονται σε κώδικα (κανένα αρχείο 3D
 * για κατέβασμα).
 *
 * Η σκηνή δεν ξέρει τίποτα για scroll: παίρνει ΕΝΑΝ αριθμό (0 έως 1, πόσο
 * έχει προχωρήσει η ταινία) και από το lib/gas-journey.ts βρίσκει πού είναι
 * η κάμερα, πόσο έχει κυλήσει το αέριο, αν έχει ανάψει ο λέβητας και πόσο
 * έχει ζεσταθεί το σπίτι.
 *
 * Το αρχείο κατεβαίνει ΜΟΝΟ όταν η ενότητα πλησιάσει στην οθόνη (dynamic
 * import στο GasJourney.tsx): το three.js δεν βαραίνει καμία άλλη σελίδα.
 */
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  CurvePath,
  EdgesGeometry,
  ExtrudeGeometry,
  Fog,
  Group,
  HemisphereLight,
  DirectionalLight,
  LineBasicMaterial,
  LineCurve3,
  LineSegments,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  Path,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Scene,
  Shape,
  ShapeGeometry,
  ShaderMaterial,
  TubeGeometry,
  Vector3,
  WebGLRenderer,
  AdditiveBlending,
  DoubleSide,
} from 'three'

import { cameraLeg, journeyEffects, ramp, smoothstep } from '@/lib/gas-journey'

/** Τα χρώματα του site (theme.css), και δύο για τη θερμοκρασία. */
const NIGHT = 0x0c192c
const LINE = 0xa9b7c9
const GAS = 0xf2c230
const METER = 0x80b62e
const COLD = 0x3a5f8f
const WARM = 0xf08c3a

/**
 * Η θέση της κάμερας σε κάθε σταθμό: από πού κοιτάζει και πού.
 * portrait: πόσο πιο πίσω πάει η κάμερα σε όρθια οθόνη (κινητό), για να
 * χωρά το σπίτι (1 = όλη η απόσταση, 0 = καθόλου: π.χ. μέσα στο σπίτι, όπου
 * πιο πίσω θα έβγαινε από τον τοίχο).
 */
const SHOTS: Array<{ position: Vector3; target: Vector3; portrait: number }> = [
  // 1. Ο δρόμος: όλο το σπίτι, ο δρόμος και ο αγωγός.
  { position: new Vector3(15, 7.5, 21), target: new Vector3(0.5, 1.5, 3), portrait: 1 },
  // 2. Ο μετρητής, από κοντά, στην πρόσοψη.
  { position: new Vector3(6.2, 2.6, 9.6), target: new Vector3(2, 1.2, 4.3), portrait: 0.6 },
  // 3. Οι σωληνώσεις: από ψηλά, μέσα από τους διάφανους τοίχους.
  { position: new Vector3(9.5, 8.5, 11), target: new Vector3(-0.5, 2, 0), portrait: 1 },
  // 4. Ο λέβητας, μέσα στο σπίτι.
  { position: new Vector3(0.6, 2.4, 3.2), target: new Vector3(-3.6, 1.4, -3.6), portrait: 0 },
  // 5. Ζεστό σπίτι: όλο το σπίτι, φωτισμένο.
  { position: new Vector3(-13, 9, 17), target: new Vector3(0, 2.6, -0.5), portrait: 1 },
]

/** Το οπτικό πεδίο της κάμερας (μοίρες): λίγο πιο "ανοιχτό" στο κινητό. */
const FOV_WIDE = 38
const FOV_PORTRAIT = 48

/** Ένας σωλήνας από ευθύγραμμα κομμάτια (όπως στις πραγματικές εγκαταστάσεις). */
function pipePath(points: Array<[number, number, number]>): CurvePath<Vector3> {
  const path = new CurvePath<Vector3>()
  for (let index = 1; index < points.length; index += 1) {
    path.add(new LineCurve3(new Vector3(...points[index - 1]!), new Vector3(...points[index]!)))
  }
  return path
}

/** Το μήκος ενός σωλήνα ως ένα σημείο του (για να ξέρουμε πού είναι ο μετρητής). */
function lengthUpTo(points: Array<[number, number, number]>, upTo: number): number {
  let total = 0
  for (let index = 1; index <= upTo; index += 1) {
    total += new Vector3(...points[index]!).distanceTo(new Vector3(...points[index - 1]!))
  }
  return total
}

/**
 * Το υλικό του σωλήνα αερίου: σβηστό κίτρινο εκεί που δεν έχει φτάσει το
 * αέριο, φωτεινό με "παλμούς" που κυλούν εκεί που έχει φτάσει, και μια
 * λάμψη στο μέτωπο της ροής.
 */
function flowMaterial(length: number): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      uFlow: { value: 0 },
      uTime: { value: 0 },
      uLength: { value: length },
      uColor: { value: new Color(GAS) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uFlow;
      uniform float uTime;
      uniform float uLength;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float along = vUv.x;
        float lit = step(along, uFlow);
        float pulse = smoothstep(0.55, 0.8, fract(along * uLength * 0.8 - uTime * 1.4));
        vec3 colour = mix(uColor * 0.14, uColor * (0.75 + 0.6 * pulse), lit);
        float head = (1.0 - smoothstep(0.0, 0.025, abs(along - uFlow))) * step(0.002, uFlow);
        colour += uColor * head * 1.5;
        gl_FragColor = vec4(colour, 1.0);
        #include <colorspace_fragment>
      }
    `,
  })
}

/** Ένας τοίχος με ανοίγματα (παράθυρα, πόρτα), πάχους 0,2 μ. */
function wallGeometry(
  width: number,
  height: number,
  holes: Array<[number, number, number, number]> = [],
): ExtrudeGeometry {
  const shape = new Shape()
  shape.moveTo(0, 0)
  shape.lineTo(width, 0)
  shape.lineTo(width, height)
  shape.lineTo(0, height)
  shape.lineTo(0, 0)
  for (const [x, y, w, h] of holes) {
    const hole = new Path()
    hole.moveTo(x, y)
    hole.lineTo(x + w, y)
    hole.lineTo(x + w, y + h)
    hole.lineTo(x, y + h)
    hole.lineTo(x, y)
    shape.holes.push(hole)
  }
  return new ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: false })
}

export interface HouseScene {
  /** Πόσο έχει προχωρήσει η ταινία (0 έως 1). */
  setProgress(progress: number): void
  /** Ξεκινά / σταματά το "ζωντάνεμα" (μόνο όσο φαίνεται η ενότητα). */
  start(): void
  stop(): void
  /** Αλλαγή μεγέθους (π.χ. γύρισμα κινητού). */
  resize(width: number, height: number): void
  /** Αποδέσμευση μνήμης κάρτας γραφικών (όταν φεύγει η σελίδα). */
  dispose(): void
}

export function createHouseScene(canvas: HTMLCanvasElement): HouseScene {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))

  const scene = new Scene()
  scene.background = new Color(NIGHT)
  scene.fog = new Fog(NIGHT, 28, 70)

  const camera = new PerspectiveCamera(FOV_WIDE, 1, 0.1, 200)

  // ---------------- Φως ----------------
  scene.add(new HemisphereLight(0xc8d8ff, 0x2a3f5c, 1.15))
  const sun = new DirectionalLight(0xffffff, 1.3)
  sun.position.set(10, 16, 12)
  scene.add(sun)
  // Η ζέστη των δωματίων (ανάβει στον τελευταίο σταθμό).
  const roomLights = [
    new Vector3(2.5, 1.8, 0),
    new Vector3(-2.5, 1.8, 0),
    new Vector3(0, 4.9, 0),
  ].map((position) => {
    const light = new PointLight(WARM, 0, 9, 1.6)
    light.position.copy(position)
    scene.add(light)
    return light
  })

  // ---------------- Υλικά ----------------
  const lineMaterial = new LineBasicMaterial({ color: LINE, transparent: true, opacity: 0.55 })
  const wallMaterial = new MeshStandardMaterial({
    color: 0x1b3352,
    roughness: 0.9,
    transparent: true,
    opacity: 0.92,
    side: DoubleSide,
    depthWrite: false,
  })
  // Ο όροφος και η στέγη έχουν δικά τους υλικά: όταν "σηκώνονται"
  // (σταθμοί 3 και 4) γίνονται σχεδόν διάφανα, χωρίς να αλλάζει το ισόγειο.
  const upperWallMaterial = wallMaterial.clone()
  const upperLineMaterial = lineMaterial.clone()
  const floorMaterial = new MeshStandardMaterial({ color: 0x223b5c, roughness: 0.95 })
  const slabMaterial = new MeshStandardMaterial({
    color: 0x223b5c,
    roughness: 0.95,
    transparent: true,
    depthWrite: false,
  })
  const groundMaterial = new MeshStandardMaterial({
    color: 0x10223a,
    roughness: 1,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
  })
  // Δρόμος και πεζοδρόμιο "σαν ακτινογραφία": μισοδιάφανα, για να
  // φαίνεται ο αγωγός του δικτύου και η παροχή κάτω από αυτά.
  const streetMaterial = new MeshStandardMaterial({
    color: 0x0a1626,
    roughness: 1,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  })
  const sidewalkMaterial = new MeshStandardMaterial({
    color: 0x223b5c,
    roughness: 0.95,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
  })
  const windowMaterial = new MeshStandardMaterial({
    color: 0x0d1d33,
    emissive: new Color(0xffa955),
    emissiveIntensity: 0,
    roughness: 0.4,
  })
  const pipeColdHot = new MeshStandardMaterial({
    color: COLD,
    roughness: 0.5,
    emissive: new Color(WARM),
  })
  const radiatorMaterial = new MeshStandardMaterial({
    color: 0xdfe6ee,
    roughness: 0.6,
    emissive: new Color(WARM),
    emissiveIntensity: 0,
  })

  /** Ένα κομμάτι με περίγραμμα σαν σχέδιο (γραμμές στις ακμές). */
  const outlined = (mesh: Mesh, lines = lineMaterial): Mesh => {
    mesh.add(new LineSegments(new EdgesGeometry(mesh.geometry, 20), lines))
    return mesh
  }

  // ---------------- Έδαφος, δρόμος, πεζοδρόμιο ----------------
  // Το έδαφος σε δύο κομμάτια: πίσω από το πεζοδρόμιο και πέρα από τον
  // δρόμο. Κάτω από δρόμο και πεζοδρόμιο δεν υπάρχει, για να φαίνονται οι
  // σωλήνες του αερίου μέσα από αυτά.
  for (const [from, to] of [
    [-40, 4.8],
    [12.6, 40],
  ] as const) {
    const ground = new Mesh(new PlaneGeometry(80, to - from), groundMaterial)
    ground.rotation.x = -Math.PI / 2
    ground.position.z = (from + to) / 2
    scene.add(ground)
  }
  // Πλέγμα "χαρτιού σχεδίου": λεπτές γραμμές κάθε 1 μ., πιο έντονες κάθε 5 μ.
  const grid = new Group()
  const gridFine = new LineBasicMaterial({ color: 0x2a4366, transparent: true, opacity: 0.35 })
  const gridBold = new LineBasicMaterial({ color: 0x3d5a82, transparent: true, opacity: 0.45 })
  for (let index = -30; index <= 30; index += 1) {
    const material = index % 5 === 0 ? gridBold : gridFine
    const lines = new BufferGeometry().setFromPoints([
      new Vector3(index, 0.01, -30),
      new Vector3(index, 0.01, 30),
      new Vector3(-30, 0.01, index),
      new Vector3(30, 0.01, index),
    ])
    grid.add(new LineSegments(lines, material))
  }
  scene.add(grid)

  const street = new Mesh(new PlaneGeometry(80, 6), streetMaterial)
  street.rotation.x = -Math.PI / 2
  street.position.set(0, 0.015, 9.6)
  scene.add(street)
  const sidewalk = outlined(new Mesh(new BoxGeometry(80, 0.15, 1.8), sidewalkMaterial))
  sidewalk.position.set(0, 0.075, 5.7)
  scene.add(sidewalk)
  // Η διακεκομμένη γραμμή στη μέση του δρόμου.
  const laneMaterial = new MeshBasicMaterial({ color: 0x56677d })
  for (let x = -30; x <= 30; x += 3) {
    const dash = new Mesh(new PlaneGeometry(1.4, 0.12), laneMaterial)
    dash.rotation.x = -Math.PI / 2
    dash.position.set(x, 0.02, 9.6)
    scene.add(dash)
  }

  // ---------------- Το σπίτι ----------------
  // Δύο ομάδες: το ισόγειο (μένει στη θέση του) και ο όροφος με τη στέγη
  // (σηκώνεται στους σταθμούς 3 και 4, για να φανεί η σωλήνωση).
  const house = new Group()
  const upper = new Group()
  scene.add(house, upper)

  // Δάπεδα: ισόγειο, και η πλάκα του ορόφου (πάει με τον όροφο).
  const groundFloor = outlined(new Mesh(new BoxGeometry(10, 0.1, 8), floorMaterial))
  groundFloor.position.set(0, 0.05, 0)
  house.add(groundFloor)
  const slab = outlined(new Mesh(new BoxGeometry(10.2, 0.2, 8.2), slabMaterial), upperLineMaterial)
  slab.position.set(0, 3.0, 0)
  upper.add(slab)

  /** Ένας τοίχος στη θέση του, με περίγραμμα (στο ισόγειο ή στον όροφο). */
  const addWall = (
    geometry: ExtrudeGeometry,
    position: [number, number, number],
    rotationY = 0,
    floor: 'ground' | 'upper' = 'ground',
  ): Mesh => {
    const wall =
      floor === 'upper'
        ? outlined(new Mesh(geometry, upperWallMaterial), upperLineMaterial)
        : outlined(new Mesh(geometry, wallMaterial))
    wall.position.set(...position)
    wall.rotation.y = rotationY
    ;(floor === 'upper' ? upper : house).add(wall)
    return wall
  }

  // Πρόσοψη (προς τον δρόμο): πόρτα και παράθυρα, ισόγειο και όροφος.
  const frontGround: Array<[number, number, number, number]> = [
    [1.2, 0.9, 1.6, 1.3],
    [4.2, 0, 1.1, 2.2],
    [7.2, 0.9, 1.6, 1.3],
  ]
  const frontUpper: Array<[number, number, number, number]> = [
    [1.2, 0.9, 1.6, 1.3],
    [4.4, 0.9, 1.2, 1.3],
    [7.2, 0.9, 1.6, 1.3],
  ]
  addWall(wallGeometry(10, 3.1, frontGround), [-5, 0, 3.8])
  addWall(wallGeometry(10, 3, frontUpper), [-5, 3.1, 3.8], 0, 'upper')
  // Πίσω τοίχος και πλαϊνοί: ένα κομμάτι για το ισόγειο, ένα για τον όροφο.
  addWall(wallGeometry(10, 3.1), [-5, 0, -4])
  addWall(
    wallGeometry(10, 3, [
      [1.4, 0.9, 1.6, 1.2],
      [7.0, 0.9, 1.6, 1.2],
    ]),
    [-5, 3.1, -4],
    0,
    'upper',
  )
  addWall(wallGeometry(8, 3.1, [[3.2, 0.9, 1.6, 1.3]]), [-5, 0, 4], Math.PI / 2)
  addWall(wallGeometry(8, 3), [-5, 3.1, 4], Math.PI / 2, 'upper')
  addWall(wallGeometry(8, 3.1), [4.8, 0, 4], Math.PI / 2)
  addWall(wallGeometry(8, 3, [[3.2, 0.9, 1.6, 1.3]]), [4.8, 3.1, 4], Math.PI / 2, 'upper')
  // Εσωτερικοί τοίχοι: δωμάτια ισογείου και ορόφου.
  addWall(wallGeometry(5.5, 3), [0.4, 0, -4], -Math.PI / 2)
  addWall(wallGeometry(8, 2.9), [0, 3.2, -4], -Math.PI / 2, 'upper')

  // Τα τζάμια: σκοτεινά στην αρχή, ζεστό φως στο τέλος.
  const glass = (
    width: number,
    height: number,
    position: [number, number, number],
    group: Group,
  ) => {
    const pane = new Mesh(new PlaneGeometry(width, height), windowMaterial)
    pane.position.set(...position)
    group.add(pane)
  }
  for (const [x, y, w, h] of frontGround.filter((hole) => hole[3] < 2)) {
    glass(w, h, [-5 + x + w / 2, y + h / 2, 3.9], house)
  }
  for (const [x, y, w, h] of frontUpper) glass(w, h, [-5 + x + w / 2, 3.1 + y + h / 2, 3.9], upper)

  // Στέγη (δίριχτη) με τα αετώματα.
  const roofMaterial = upperWallMaterial
  const roofSlope = Math.hypot(4.4, 2.1)
  for (const side of [1, -1]) {
    const roof = outlined(
      new Mesh(new PlaneGeometry(10, roofSlope), roofMaterial),
      upperLineMaterial,
    )
    roof.position.set(0, 6.1 + 1.05, side * 2.2)
    // Η "κάτω" άκρη της πλάκας στην υδρορροή, η "πάνω" στον κορφιά.
    roof.rotation.x = Math.atan2(-side * 4.4, 2.1)
    upper.add(roof)
  }
  const gable = new Shape()
  gable.moveTo(-4, 0)
  gable.lineTo(4, 0)
  gable.lineTo(0, 2.1)
  gable.lineTo(-4, 0)
  for (const x of [-5, 5]) {
    const end = outlined(new Mesh(new ShapeGeometry(gable), roofMaterial), upperLineMaterial)
    end.position.set(x, 6.1, 0)
    end.rotation.y = Math.PI / 2
    upper.add(end)
  }

  // ---------------- Ο μετρητής ----------------
  const meter = outlined(
    new Mesh(
      new BoxGeometry(0.6, 0.8, 0.3),
      new MeshStandardMaterial({ color: 0xd9e1ea, roughness: 0.5 }),
    ),
  )
  meter.position.set(2, 1.25, 4.2)
  const dial = new Mesh(new PlaneGeometry(0.3, 0.16), new MeshBasicMaterial({ color: METER }))
  dial.position.set(0, 0.12, 0.151)
  meter.add(dial)
  scene.add(meter)

  // ---------------- Ο σωλήνας αερίου ----------------
  // Από τον αγωγό του δρόμου, στον μετρητή, μέσα στο σπίτι, ως τον λέβητα.
  const gasPoints: Array<[number, number, number]> = [
    [2, -0.45, 7.2],
    [2, -0.45, 4.2],
    [2, 0.85, 4.2],
    [2, 1.65, 4.2],
    [2, 1.65, 3.6],
    [2, 2.75, 3.6],
    [-3.6, 2.75, 3.6],
    [-3.6, 2.75, -3.4],
    [-3.6, 1.95, -3.4],
  ]
  const gasLength = lengthUpTo(gasPoints, gasPoints.length - 1)
  // Ο μετρητής: στη μέση του κομματιού που "περνά" από μέσα του.
  const meterAt = (lengthUpTo(gasPoints, 2) + 0.4) / gasLength
  const gasMaterial = flowMaterial(gasLength)
  scene.add(new Mesh(new TubeGeometry(pipePath(gasPoints), 600, 0.07, 10, false), gasMaterial))

  // Ο αγωγός του δικτύου, κάτω από το πεζοδρόμιο: πάντα "ζωντανός".
  const mainPoints: Array<[number, number, number]> = [
    [-30, -0.45, 7.2],
    [30, -0.45, 7.2],
  ]
  const mainMaterial = flowMaterial(60)
  mainMaterial.uniforms.uFlow!.value = 1
  scene.add(new Mesh(new TubeGeometry(pipePath(mainPoints), 200, 0.14, 12, false), mainMaterial))

  // ---------------- Ο λέβητας και η φλόγα ----------------
  const boiler = outlined(
    new Mesh(
      new BoxGeometry(0.62, 0.9, 0.4),
      new MeshStandardMaterial({ color: 0xe6ecf2, roughness: 0.55 }),
    ),
  )
  boiler.position.set(-3.6, 1.5, -3.6)
  scene.add(boiler)
  const port = new Mesh(new PlaneGeometry(0.24, 0.16), new MeshBasicMaterial({ color: 0x08121f }))
  port.position.set(0, -0.12, 0.201)
  boiler.add(port)
  const flame = new Mesh(
    new ConeGeometry(0.06, 0.16, 16),
    new MeshBasicMaterial({ color: 0x4fb3ff, transparent: true, blending: AdditiveBlending }),
  )
  flame.position.set(0, -0.14, 0.205)
  flame.scale.setScalar(0.001)
  boiler.add(flame)
  const flameLight = new PointLight(0x4fb3ff, 0, 3, 2)
  flameLight.position.set(-3.6, 1.4, -3.1)
  scene.add(flameLight)

  // ---------------- Θέρμανση: σωλήνες και καλοριφέρ ----------------
  const heatingRuns: Array<Array<[number, number, number]>> = [
    [
      [-3.6, 1.05, -3.6],
      [-3.6, 0.3, -3.6],
      [3.7, 0.3, -3.6],
      [3.7, 0.75, -3.6],
    ],
    [
      [-3.6, 0.3, -3.6],
      [-4.5, 0.3, -3.6],
      [-4.5, 3.4, -3.6],
      [3.7, 3.4, -3.6],
      [3.7, 3.85, -3.6],
    ],
  ]
  for (const run of heatingRuns) {
    scene.add(new Mesh(new TubeGeometry(pipePath(run), 200, 0.045, 8, false), pipeColdHot))
  }
  /** Ένα καλοριφέρ: φέτες (στοιχεία) στη σειρά, πάνω στον πίσω τοίχο. */
  const radiator = (centre: [number, number, number], width: number) => {
    const group = new Group()
    const fins = Math.round(width / 0.1)
    for (let index = 0; index < fins; index += 1) {
      const fin = new Mesh(new BoxGeometry(0.06, 0.6, 0.1), radiatorMaterial)
      fin.position.set(-width / 2 + index * 0.1 + 0.05, 0, 0)
      group.add(fin)
    }
    group.position.set(...centre)
    scene.add(group)
  }
  radiator([2.8, 0.85, -3.72], 1.3)
  radiator([-2.2, 3.95, -3.72], 1.1)
  radiator([2.8, 3.95, -3.72], 1.3)

  // ---------------- Η ταινία ----------------
  let progress = 0
  let running = false
  let frame = 0
  const start = performance.now()
  const position = new Vector3()
  const target = new Vector3()
  const cold = new Color(COLD)
  const warm = new Color(WARM)
  // Σε όρθια οθόνη (κινητό) η κάμερα πάει λίγο πιο πίσω, για να χωρά το σπίτι.
  let distance = 1

  const render = () => {
    const time = (performance.now() - start) / 1000
    const effects = journeyEffects(progress)

    // Κάμερα: ανάμεσα σε δύο σταθμούς, με "στάση" σε κάθε σταθμό.
    const leg = cameraLeg(progress)
    const from = SHOTS[leg.from]!
    const to = SHOTS[leg.to]!
    target.lerpVectors(from.target, to.target, leg.t)
    position.lerpVectors(from.position, to.position, leg.t)
    const portrait = from.portrait + (to.portrait - from.portrait) * leg.t
    position
      .sub(target)
      .multiplyScalar(1 + (distance - 1) * portrait)
      .add(target)
    camera.position.copy(position)
    camera.lookAt(target)

    // Αέριο: ο αγωγός του δρόμου "κυλά" πάντα, το σπίτι γεμίζει με την ταινία.
    gasMaterial.uniforms.uFlow!.value = ramp(effects.flow, [
      [0, 0],
      [0.35, meterAt],
      [1, 1],
    ])
    gasMaterial.uniforms.uTime!.value = time
    mainMaterial.uniforms.uTime!.value = time

    // Τοίχοι: διάφανοι όσο κοιτάμε μέσα.
    wallMaterial.opacity = 0.92 * effects.walls
    lineMaterial.opacity = 0.35 + 0.25 * effects.walls

    // Ο όροφος με τη στέγη "σηκώνεται" (σαν σχέδιο σε ανάπτυξη) και
    // γίνεται σχεδόν διάφανος: φαίνεται η σωλήνωση κάτω από την πλάκα.
    upper.position.y = smoothstep(effects.lift) * 2.6
    const fade = 1 - 0.85 * effects.lift
    upperWallMaterial.opacity = wallMaterial.opacity * fade
    upperLineMaterial.opacity = lineMaterial.opacity * (1 - 0.5 * effects.lift)
    slabMaterial.opacity = fade

    // Φλόγα: ανάβει, και "τρεμοπαίζει" λίγο.
    const flicker = 0.85 + 0.15 * Math.sin(time * 23) * Math.sin(time * 7.3)
    flame.scale.set(effects.flame, effects.flame * flicker, effects.flame)
    flameLight.intensity = effects.flame * 1.4 * flicker

    // Ζέστη: καλοριφέρ, σωλήνες, τζάμια και δωμάτια.
    pipeColdHot.color.copy(cold).lerp(warm, effects.heat)
    pipeColdHot.emissiveIntensity = effects.heat * 0.55
    radiatorMaterial.emissiveIntensity = effects.heat * 0.7
    windowMaterial.emissiveIntensity = effects.heat * 0.75
    for (const light of roomLights) light.intensity = effects.heat * 9

    renderer.render(scene, camera)
  }

  const loop = () => {
    if (!running) return
    render()
    frame = requestAnimationFrame(loop)
  }

  return {
    setProgress(value) {
      progress = value
      if (!running) render()
    },
    start() {
      if (running) return
      running = true
      frame = requestAnimationFrame(loop)
    },
    stop() {
      running = false
      cancelAnimationFrame(frame)
    },
    resize(width, height) {
      if (width === 0 || height === 0) return
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      distance = camera.aspect < 1 ? 1 + (1 - camera.aspect) * 1.7 : 1
      camera.fov = camera.aspect < 1 ? FOV_PORTRAIT : FOV_WIDE
      // Τα κείμενα των σταθμών πιάνουν αριστερά (υπολογιστής) ή κάτω
      // (κινητό), και το μενού πάνω: η σκηνή "μετακινείται" δεξιά και λίγο
      // κάτω (υπολογιστής) ή πάνω (κινητό), για να μην κρύβεται τίποτα.
      if (camera.aspect > 1.2) {
        camera.setViewOffset(width, height, -width * 0.18, -height * 0.055, width, height)
      } else if (camera.aspect < 0.9) {
        camera.setViewOffset(width, height, 0, height * 0.13, width, height)
      } else camera.clearViewOffset()
      camera.updateProjectionMatrix()
      render()
    },
    dispose() {
      this.stop()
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
