/**
 * Επιλεκτικό bloom (κύμα 9.14): λάμψη ΜΟΝΟ γύρω από ό,τι φωτίζει μόνο του
 * (η ροή στους σωλήνες, η οθόνη του λέβητα, το LED του κυκλοφορητή). Ο
 * λευκός λέβητας και οι αντανακλάσεις μένουν καθαρά, όπως σε φωτογραφία.
 *
 * Πώς: η σκηνή ζωγραφίζεται ΜΙΑ φορά σε μισή ανάλυση, με όλα τα υλικά
 * μαύρα (ώστε να "κρύβουν" ό,τι είναι πίσω τους) εκτός από τα φωτεινά. Η
 * εικόνα αυτή θολώνει (UnrealBloomPass) και προστίθεται στην κανονική.
 */
import {
  type Camera,
  type Material,
  type Mesh,
  MeshBasicMaterial,
  type Object3D,
  type Scene,
  ShaderMaterial,
  Vector2,
  type WebGLRenderer,
  WebGLRenderTarget,
  HalfFloatType,
} from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { FullScreenQuad, Pass } from 'three/examples/jsm/postprocessing/Pass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'

const compositeShader = {
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform sampler2D tGlow;
    uniform float strength;
    varying vec2 vUv;
    void main() {
      vec4 colour = texture2D(tDiffuse, vUv);
      gl_FragColor = vec4(colour.rgb + texture2D(tGlow, vUv).rgb * strength, colour.a);
    }
  `,
}

export class GlowPass extends Pass {
  strength = 0.85
  private readonly composer: EffectComposer
  private readonly bloom: UnrealBloomPass
  private readonly black = new MeshBasicMaterial({ color: 0x000000 })
  private readonly composite: ShaderMaterial
  private readonly quad = new FullScreenQuad()
  private readonly target: WebGLRenderTarget

  /**
   * glowFor: το φωτεινό υλικό ενός mesh, ή null (τότε μαύρο). Αντικείμενα με
   * userData.noOcclusion (τζάμι, σκιές) δεν ζωγραφίζονται καθόλου.
   */
  constructor(
    renderer: WebGLRenderer,
    private readonly scene: Scene,
    camera: Camera,
    private readonly glowFor: (mesh: Mesh) => Material | null,
  ) {
    super()
    this.target = new WebGLRenderTarget(1, 1, { type: HalfFloatType })
    this.composer = new EffectComposer(renderer, this.target)
    this.composer.renderToScreen = false
    this.composer.addPass(new RenderPass(scene, camera))
    this.bloom = new UnrealBloomPass(new Vector2(1, 1), 0.75, 0.35, 0)
    this.composer.addPass(this.bloom)
    this.composite = new ShaderMaterial({
      ...compositeShader,
      uniforms: { tDiffuse: { value: null }, tGlow: { value: null }, strength: { value: 1 } },
    })
  }

  override setSize(width: number, height: number): void {
    // Μισή ανάλυση: η λάμψη είναι θολή ούτως ή άλλως.
    this.composer.setSize(Math.max(1, width / 2), Math.max(1, height / 2))
  }

  override render(
    renderer: WebGLRenderer,
    writeBuffer: WebGLRenderTarget,
    readBuffer: WebGLRenderTarget,
  ): void {
    const swapped: Array<[Mesh, Material | Material[]]> = []
    const hidden: Object3D[] = []
    this.scene.traverse((object) => {
      const mesh = object as Mesh
      if (!mesh.isMesh || !mesh.visible) return
      if (mesh.userData.noOcclusion) {
        mesh.visible = false
        hidden.push(mesh)
        return
      }
      swapped.push([mesh, mesh.material])
      mesh.material = this.glowFor(mesh) ?? this.black
    })
    const background = this.scene.background
    const environment = this.scene.environment
    this.scene.background = null
    this.scene.environment = null
    renderer.setClearColor(0x000000, 1)
    this.composer.render()
    this.scene.background = background
    this.scene.environment = environment
    for (const [mesh, material] of swapped) mesh.material = material
    for (const object of hidden) object.visible = true

    this.composite.uniforms.tDiffuse!.value = readBuffer.texture
    this.composite.uniforms.tGlow!.value = this.composer.readBuffer.texture
    this.composite.uniforms.strength!.value = this.strength
    this.quad.material = this.composite
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer)
    this.quad.render(renderer)
  }

  override dispose(): void {
    this.composer.dispose()
    this.bloom.dispose()
    this.target.dispose()
    this.black.dispose()
    this.composite.dispose()
    this.quad.dispose()
  }
}
