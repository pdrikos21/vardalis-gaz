/**
 * Contact shadows (κύμα 9.14): η απαλή, σκούρα "αύρα" στον τοίχο ακριβώς
 * πίσω από ό,τι τον ακουμπά ή περνά πολύ κοντά του (ο λέβητας, το δοχείο,
 * οι σωλήνες, τα στηρίγματα). Εκεί το φως του χώρου δεν φτάνει, και χωρίς
 * αυτή τη σκιά τα αντικείμενα μοιάζουν να "αιωρούνται".
 *
 * Πώς: μια ορθογραφική κάμερα ΠΑΝΩ στον τοίχο κοιτά προς τα έξω και
 * "βλέπει" ό,τι απέχει έως 35 cm. Κάθε αντικείμενο ζωγραφίζεται μαύρο, πιο
 * αδιαφανές όσο πιο κοντά στον τοίχο είναι. Η εικόνα θολώνει (δύο φορές) και
 * μπαίνει σαν λεπτή "μεμβράνη" μπροστά από τον τοίχο.
 *
 * Ξαναϋπολογίζεται μόνο όσο κινούνται τα εξαρτήματα (συναρμολόγηση).
 */
import {
  type Material,
  type Mesh,
  MeshBasicMaterial,
  MeshDepthMaterial,
  Mesh as ThreeMesh,
  type Object3D,
  OrthographicCamera,
  PlaneGeometry,
  type Scene,
  ShaderMaterial,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'
import { HorizontalBlurShader } from 'three/examples/jsm/shaders/HorizontalBlurShader.js'
import { VerticalBlurShader } from 'three/examples/jsm/shaders/VerticalBlurShader.js'

export interface ContactShadows {
  /** Η "μεμβράνη" με τη σκιά, μπροστά από τον τοίχο. */
  plane: Mesh
  update(renderer: WebGLRenderer): void
  dispose(): void
}

/** Υλικό "πόσο κοντά στον τοίχο": μαύρο, με αδιαφάνεια από το βάθος. */
function proximityMaterial(darkness: number, extra?: (material: MeshDepthMaterial) => void) {
  const material = new MeshDepthMaterial()
  material.onBeforeCompile = (shader) => {
    shader.uniforms.darkness = { value: darkness }
    shader.fragmentShader = `uniform float darkness;\n${shader.fragmentShader.replace(
      'gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );',
      'gl_FragColor = vec4( vec3( 0.0 ), pow( 1.0 - fragCoordZ, 1.6 ) * darkness );',
    )}`
  }
  extra?.(material)
  return material
}

export function createContactShadows(
  scene: Scene,
  options: {
    centre: [number, number]
    width: number
    height: number
    depth?: number
    darkness?: number
    /** Ποιο υλικό χρησιμοποιεί κάθε mesh (οι σωλήνες "κόβονται" στη συναρμολόγηση). */
    materialFor?: (mesh: Mesh, standard: Material) => Material
  },
): ContactShadows {
  const { centre, width, height } = options
  const depth = options.depth ?? 0.35
  const resolution = 512
  const target = new WebGLRenderTarget(resolution, Math.round((resolution * height) / width))
  const blurTarget = new WebGLRenderTarget(target.width, target.height)
  target.texture.generateMipmaps = false
  blurTarget.texture.generateMipmaps = false

  // Η κάμερα πάνω στον τοίχο, κοιτά προς τα έξω (+z).
  const camera = new OrthographicCamera(-width / 2, width / 2, height / 2, -height / 2, 0, depth)
  camera.position.set(centre[0], centre[1], 0.0005)
  camera.lookAt(centre[0], centre[1], 1)

  const standard = proximityMaterial(options.darkness ?? 0.9)
  const materialFor = options.materialFor ?? ((_: Mesh, fallback: Material) => fallback)

  // Η μεμβράνη: αντικατοπτρισμένη οριζόντια, γιατί η κάμερα κοιτά "ανάποδα".
  const shadowMaterial = new MeshBasicMaterial({
    map: target.texture,
    transparent: true,
    depthWrite: false,
    color: 0x000000,
  })
  shadowMaterial.onBeforeCompile = (shader) => {
    // Μόνο η αδιαφάνεια της υφής μετρά (το χρώμα είναι πάντα μαύρο).
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#ifdef USE_MAP
        diffuseColor = vec4( 0.0, 0.0, 0.0, texture2D( map, vMapUv ).a * opacity );
      #endif`,
    )
  }
  const geometry = new PlaneGeometry(width, height)
  geometry.scale(-1, 1, 1)
  const plane = new ThreeMesh(geometry, shadowMaterial)
  plane.position.set(centre[0], centre[1], 0.0015)
  plane.renderOrder = 1
  plane.name = 'contact-shadow'
  plane.userData.noOcclusion = true

  const quad = new FullScreenQuad()
  const horizontal = new ShaderMaterial({ ...HorizontalBlurShader, depthTest: false })
  const vertical = new ShaderMaterial({ ...VerticalBlurShader, depthTest: false })

  function blur(renderer: WebGLRenderer, amount: number) {
    horizontal.uniforms.tDiffuse!.value = target.texture
    horizontal.uniforms.h!.value = amount / target.width
    quad.material = horizontal
    renderer.setRenderTarget(blurTarget)
    quad.render(renderer)
    vertical.uniforms.tDiffuse!.value = blurTarget.texture
    vertical.uniforms.v!.value = amount / target.height
    quad.material = vertical
    renderer.setRenderTarget(target)
    quad.render(renderer)
  }

  return {
    plane,
    update(renderer) {
      const swapped: Array<[Mesh, Material | Material[]]> = []
      const hidden: Object3D[] = []
      scene.traverse((object) => {
        const mesh = object as Mesh
        if (!mesh.isMesh || !mesh.visible) return
        if (mesh === plane || mesh.name === 'wall' || mesh.userData.noOcclusion) {
          mesh.visible = false
          hidden.push(mesh)
          return
        }
        swapped.push([mesh, mesh.material])
        mesh.material = materialFor(mesh, standard)
      })
      const background = scene.background
      scene.background = null
      const previous = renderer.getRenderTarget()
      renderer.setRenderTarget(target)
      renderer.setClearColor(0x000000, 0)
      renderer.clear()
      renderer.render(scene, camera)
      // Δύο θολώματα: ένα μεγάλο (η "αύρα") και ένα μικρό (ομαλές άκρες).
      blur(renderer, 3)
      blur(renderer, 1.2)
      renderer.setRenderTarget(previous)
      scene.background = background
      for (const [mesh, material] of swapped) mesh.material = material
      for (const object of hidden) object.visible = true
    },
    dispose() {
      target.dispose()
      blurTarget.dispose()
      standard.dispose()
      shadowMaterial.dispose()
      geometry.dispose()
      horizontal.dispose()
      vertical.dispose()
      quad.dispose()
    },
  }
}

export { proximityMaterial }
