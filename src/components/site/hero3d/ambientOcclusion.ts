/**
 * Ambient occlusion σε χώρο οθόνης (SSAO, κύμα 9.14): σκουραίνει λίγο τις
 * γωνίες και τις "χαραμάδες" όπου το φως του περιβάλλοντος φτάνει
 * δυσκολότερα: εκεί που ο σωλήνας μπαίνει στον λέβητα, πίσω από τα
 * ρακόρ, κάτω από τον πίνακα, εκεί που το δοχείο ακουμπά τον τοίχο.
 *
 * Πώς δουλεύει, σε τρία βήματα (σε μισή ανάλυση, για ταχύτητα):
 *  1. Η σκηνή ζωγραφίζεται ΜΙΑ φορά με "κάθετα διανύσματα" (normals) και
 *     βάθος.
 *  2. Για κάθε pixel, 16 δείγματα σε ημισφαίριο γύρω του: όσο περισσότερα
 *     "κρύβονται" πίσω από γεωμετρία, τόσο πιο σκούρο το σημείο.
 *  3. Θόλωμα (για να φύγει ο θόρυβος) και πολλαπλασιασμός με την εικόνα.
 *
 * Μόνο σε ισχυρές συσκευές (η σκηνή το κλείνει αν τα frames αργούν).
 */
import {
  type Camera,
  DataTexture,
  DepthTexture,
  FloatType,
  HalfFloatType,
  type Material,
  MathUtils,
  Matrix4,
  type Mesh,
  MeshNormalMaterial,
  NearestFilter,
  NoBlending,
  type Object3D,
  RepeatWrapping,
  RGBAFormat,
  type Scene,
  ShaderMaterial,
  UnsignedIntType,
  Vector2,
  Vector3,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three'
import { FullScreenQuad, Pass } from 'three/examples/jsm/postprocessing/Pass.js'

import { seeded } from './textures'

const KERNEL_SIZE = 16

/** Τα δείγματα: τυχαία σημεία σε ημισφαίριο, πυκνότερα κοντά στο κέντρο. */
function kernel(): Vector3[] {
  const random = seeded(40)
  const samples: Vector3[] = []
  for (let index = 0; index < KERNEL_SIZE; index += 1) {
    const sample = new Vector3(random() * 2 - 1, random() * 2 - 1, random()).normalize()
    const scale = MathUtils.lerp(0.1, 1, (index / KERNEL_SIZE) ** 2)
    samples.push(sample.multiplyScalar(scale * (0.3 + random() * 0.7)))
  }
  return samples
}

/** 4x4 τυχαίες περιστροφές των δειγμάτων (ο θόρυβος που μετά θολώνει). */
function noise(): DataTexture {
  const random = seeded(7)
  const data = new Float32Array(16 * 4)
  for (let index = 0; index < 16; index += 1) {
    data[index * 4] = random() * 2 - 1
    data[index * 4 + 1] = random() * 2 - 1
    data[index * 4 + 2] = 0
    data[index * 4 + 3] = 1
  }
  const texture = new DataTexture(data, 4, 4, RGBAFormat, FloatType)
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.needsUpdate = true
  return texture
}

const occlusionShader = {
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tNormal;
    uniform sampler2D tDepth;
    uniform sampler2D tNoise;
    uniform vec3 kernel[${KERNEL_SIZE}];
    uniform mat4 cameraProjectionMatrix;
    uniform mat4 cameraInverseProjectionMatrix;
    uniform vec2 resolution;
    uniform float radius;
    uniform float bias;
    varying vec2 vUv;

    vec3 viewPosition(vec2 uv, float depth) {
      vec4 clip = vec4(vec3(uv, depth) * 2.0 - 1.0, 1.0);
      vec4 view = cameraInverseProjectionMatrix * clip;
      return view.xyz / view.w;
    }

    void main() {
      float depth = texture2D(tDepth, vUv).x;
      if (depth >= 1.0) { gl_FragColor = vec4(1.0); return; }
      vec3 position = viewPosition(vUv, depth);
      vec3 normal = normalize(texture2D(tNormal, vUv).xyz * 2.0 - 1.0);
      vec3 random = vec3(texture2D(tNoise, vUv * resolution / 4.0).xy, 0.0);
      vec3 tangent = normalize(random - normal * dot(random, normal));
      vec3 bitangent = cross(normal, tangent);
      mat3 basis = mat3(tangent, bitangent, normal);
      float occlusion = 0.0;
      for (int index = 0; index < ${KERNEL_SIZE}; index++) {
        vec3 samplePosition = position + basis * kernel[index] * radius;
        vec4 offset = cameraProjectionMatrix * vec4(samplePosition, 1.0);
        vec2 sampleUv = offset.xy / offset.w * 0.5 + 0.5;
        float sampleDepth = texture2D(tDepth, sampleUv).x;
        float sceneZ = viewPosition(sampleUv, sampleDepth).z;
        float range = smoothstep(0.0, 1.0, radius / abs(position.z - sceneZ));
        occlusion += (sceneZ >= samplePosition.z + bias ? 1.0 : 0.0) * range;
      }
      gl_FragColor = vec4(vec3(1.0 - occlusion / float(${KERNEL_SIZE})), 1.0);
    }
  `,
}

/** Θόλωμα 4x4 (όσο ο θόρυβος), που δεν "περνά" από άκρες βάθους. */
const blurShader = {
  vertexShader: occlusionShader.vertexShader,
  fragmentShader: /* glsl */ `
    uniform sampler2D tOcclusion;
    uniform sampler2D tDepth;
    uniform vec2 texel;
    varying vec2 vUv;
    void main() {
      float centre = texture2D(tDepth, vUv).x;
      float total = 0.0;
      float weight = 0.0;
      for (int x = -2; x < 2; x++) {
        for (int y = -2; y < 2; y++) {
          vec2 uv = vUv + vec2(float(x) + 0.5, float(y) + 0.5) * texel;
          float w = 1.0 - smoothstep(0.0, 0.002, abs(texture2D(tDepth, uv).x - centre));
          total += texture2D(tOcclusion, uv).x * w;
          weight += w;
        }
      }
      gl_FragColor = vec4(vec3(total / max(weight, 0.0001)), 1.0);
    }
  `,
}

const compositeShader = {
  vertexShader: occlusionShader.vertexShader,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform sampler2D tOcclusion;
    uniform float intensity;
    varying vec2 vUv;
    void main() {
      vec4 colour = texture2D(tDiffuse, vUv);
      float occlusion = texture2D(tOcclusion, vUv).x;
      gl_FragColor = vec4(colour.rgb * mix(1.0, occlusion, intensity), colour.a);
    }
  `,
}

/**
 * Το pass του EffectComposer. materialFor: ποιο υλικό normals χρησιμοποιεί
 * κάθε mesh (π.χ. οι σωλήνες έχουν δικό τους, που "κόβεται" όπως στη
 * συναρμολόγηση). Αντικείμενα με userData.noOcclusion δεν μετρούν (τζάμι).
 */
export class AmbientOcclusionPass extends Pass {
  intensity = 0.85
  private readonly normalTarget: WebGLRenderTarget
  private readonly occlusionTarget: WebGLRenderTarget
  private readonly blurTarget: WebGLRenderTarget
  private readonly normalMaterial = new MeshNormalMaterial({ blending: NoBlending })
  private readonly occlusionMaterial: ShaderMaterial
  private readonly blurMaterial: ShaderMaterial
  private readonly compositeMaterial: ShaderMaterial
  private readonly quad = new FullScreenQuad()

  constructor(
    private readonly scene: Scene,
    private readonly camera: Camera,
    width: number,
    height: number,
    private readonly materialFor: (mesh: Mesh, normal: Material) => Material = (_, normal) =>
      normal,
  ) {
    super()
    const half = (value: number) => Math.max(1, Math.round(value / 2))
    const depthTexture = new DepthTexture(half(width), half(height), UnsignedIntType)
    this.normalTarget = new WebGLRenderTarget(half(width), half(height), {
      type: HalfFloatType,
      depthTexture,
    })
    this.normalTarget.texture.minFilter = NearestFilter
    this.normalTarget.texture.magFilter = NearestFilter
    this.occlusionTarget = new WebGLRenderTarget(half(width), half(height))
    this.blurTarget = new WebGLRenderTarget(half(width), half(height))

    this.occlusionMaterial = new ShaderMaterial({
      ...occlusionShader,
      uniforms: {
        tNormal: { value: this.normalTarget.texture },
        tDepth: { value: depthTexture },
        tNoise: { value: noise() },
        kernel: { value: kernel() },
        cameraProjectionMatrix: { value: new Matrix4() },
        cameraInverseProjectionMatrix: { value: new Matrix4() },
        resolution: { value: new Vector2(half(width), half(height)) },
        // Ακτίνα 7 cm: όσο οι "χαραμάδες" μιας εγκατάστασης.
        radius: { value: 0.09 },
        bias: { value: 0.004 },
      },
    })
    this.blurMaterial = new ShaderMaterial({
      ...blurShader,
      uniforms: {
        tOcclusion: { value: this.occlusionTarget.texture },
        tDepth: { value: depthTexture },
        texel: { value: new Vector2(1 / half(width), 1 / half(height)) },
      },
    })
    this.compositeMaterial = new ShaderMaterial({
      ...compositeShader,
      uniforms: {
        tDiffuse: { value: null },
        tOcclusion: { value: this.blurTarget.texture },
        intensity: { value: this.intensity },
      },
    })
  }

  override setSize(width: number, height: number): void {
    const w = Math.max(1, Math.round(width / 2))
    const h = Math.max(1, Math.round(height / 2))
    this.normalTarget.setSize(w, h)
    this.occlusionTarget.setSize(w, h)
    this.blurTarget.setSize(w, h)
    ;(this.occlusionMaterial.uniforms.resolution!.value as Vector2).set(w, h)
    ;(this.blurMaterial.uniforms.texel!.value as Vector2).set(1 / w, 1 / h)
  }

  override render(
    renderer: WebGLRenderer,
    writeBuffer: WebGLRenderTarget,
    readBuffer: WebGLRenderTarget,
  ): void {
    // 1. Normals και βάθος: κάθε mesh με το υλικό normals του (προσωρινά).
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
      mesh.material = this.materialFor(mesh, this.normalMaterial)
    })
    const background = this.scene.background
    this.scene.background = null
    renderer.setRenderTarget(this.normalTarget)
    renderer.setClearColor(0x7f7fff, 1)
    renderer.clear()
    renderer.render(this.scene, this.camera)
    this.scene.background = background
    for (const [mesh, material] of swapped) mesh.material = material
    for (const object of hidden) object.visible = true

    // 2. Τα δείγματα.
    const uniforms = this.occlusionMaterial.uniforms
    ;(uniforms.cameraProjectionMatrix!.value as Matrix4).copy(this.camera.projectionMatrix)
    ;(uniforms.cameraInverseProjectionMatrix!.value as Matrix4).copy(
      this.camera.projectionMatrixInverse,
    )
    this.quad.material = this.occlusionMaterial
    renderer.setRenderTarget(this.occlusionTarget)
    this.quad.render(renderer)

    // 3. Θόλωμα και σύνθεση με την εικόνα.
    this.quad.material = this.blurMaterial
    renderer.setRenderTarget(this.blurTarget)
    this.quad.render(renderer)

    this.compositeMaterial.uniforms.tDiffuse!.value = readBuffer.texture
    this.compositeMaterial.uniforms.intensity!.value = this.intensity
    this.quad.material = this.compositeMaterial
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer)
    this.quad.render(renderer)
  }

  override dispose(): void {
    this.normalTarget.depthTexture?.dispose()
    this.normalTarget.dispose()
    this.occlusionTarget.dispose()
    this.blurTarget.dispose()
    this.normalMaterial.dispose()
    ;(this.occlusionMaterial.uniforms.tNoise!.value as DataTexture).dispose()
    this.occlusionMaterial.dispose()
    this.blurMaterial.dispose()
    this.compositeMaterial.dispose()
    this.quad.dispose()
  }
}
