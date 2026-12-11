/**
 * 3D-сцена варианта Deconstructed: дом из GLB в студийном свете,
 * управляемый одним числом — прогрессом скролла p (0…1).
 *
 *   0–0.2    собранный дом, ракурс 3/4
 *   0.2–0.4  камера приближается и меняет угол
 *   0.4–0.6  материалы → нейтральное архитектурное представление
 *   0.6–0.85 exploded view по слоям
 *   0.85–1   финальная позиция камеры, подписи
 *
 * Все величины — чистые функции p, поэтому анимация полностью обратима.
 * Кадр рисуется только при изменении состояния. Разрешение рендера
 * подстраивается под фактическую частоту кадров.
 *
 * Только клиент; модуль и three подгружаются динамически.
 */
import type * as THREE_NS from 'three'
import { heroDebug } from './useHeroMotion'

export interface SceneArea {
  left: number
  top: number
  right: number
  bottom: number
}

/** Области кадра (px холста), в которые вписывается дом на ключевых этапах. */
export interface SceneAreas {
  assembled: SceneArea
  close: SceneArea
  exploded: SceneArea
}

export interface DeconstructedState {
  progress: number
  pointerX: number
  pointerY: number
}

export interface LayerConfig {
  nodes: readonly string[]
  explode: number
}

export interface DeconstructedScene {
  setAreas(areas: SceneAreas): void
  invalidate(): void
  dispose(): void
}

interface Options {
  canvas: HTMLCanvasElement
  url: string
  state: DeconstructedState
  layers: readonly LayerConfig[]
  /** По одной подписи на слой; внутри — [data-label-line]. */
  labels: HTMLElement[]
  /** Облегчённый режим (мобильные): без карты теней, ниже разрешение. */
  lite: boolean
  isCancelled: () => boolean
}

/* ---------- Сценарий камеры ---------- */
type AreaKey = keyof SceneAreas
interface Key {
  p: number
  az: number
  el: number
  area: AreaKey
}
const KEYS: Key[] = [
  { p: 0, az: 42, el: 11, area: 'assembled' },
  { p: 0.2, az: 42, el: 11, area: 'assembled' },
  { p: 0.4, az: 30, el: 17, area: 'close' },
  { p: 0.6, az: 27, el: 18, area: 'close' },
  { p: 0.85, az: 38, el: 23, area: 'exploded' },
  { p: 1, az: 46, el: 26, area: 'exploded' },
]
const FOV = 22

/** Нейтральные тона материалов (архитектурный макет). */
const NEUTRAL: Record<string, number> = {
  Concrete: 0xd9d8d2,
  'Planed timber': 0xe9e2d3,
  'Honey timber': 0xeeebe4,
  Sheathing: 0xe7e5de,
  'Mineral wool': 0xe2e4dc,
  'Smoked glazing': 0xdfe3e2,
  'Charcoal standing seam': 0xe4e4e0,
  'Warm plaster': 0xf1f0ec,
}
const COARSE_EDGES = new Set(['ExteriorCladding', 'RoofCovering', 'WallSheathing', 'WallInsulation'])

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const lerpArea = (a: SceneArea, b: SceneArea, t: number): SceneArea => ({
  left: lerp(a.left, b.left, t),
  top: lerp(a.top, b.top, t),
  right: lerp(a.right, b.right, t),
  bottom: lerp(a.bottom, b.bottom, t),
})

export async function createDeconstructedScene(opts: Options): Promise<DeconstructedScene | null> {
  const { canvas, state, labels, lite } = opts
  const [THREE, { GLTFLoader }, { RoomEnvironment }] = await Promise.all([
    import('three'),
    import('three/examples/jsm/loaders/GLTFLoader.js'),
    import('three/examples/jsm/environments/RoomEnvironment.js'),
  ])
  if (opts.isCancelled()) return null
  const gltf = await new GLTFLoader().loadAsync(opts.url)
  if (opts.isCancelled()) {
    disposeTree(gltf.scene)
    return null
  }

  /* ---------- Рендерер и свет ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' })
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.enabled = !lite
  renderer.shadowMap.type = THREE.PCFShadowMap
  if (import.meta.dev) heroDebug.webglContexts++

  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const envTexture = pmrem.fromScene(room, 0.04).texture
  scene.environment = envTexture
  room.dispose()
  pmrem.dispose()

  const sun = new THREE.DirectionalLight(0xfff3e4, 2.1)
  sun.castShadow = !lite
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.radius = 5
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.03
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 })
  scene.add(sun, sun.target)

  /* ---------- Земля: мягкая тень + контактное затенение ---------- */
  const ground = new THREE.Group()
  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShadowMaterial({ opacity: 0.16 }))
  shadowPlane.rotation.x = -Math.PI / 2
  shadowPlane.receiveShadow = true
  const contactTexture = makeContactTexture(THREE)
  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: contactTexture, transparent: true, depthWrite: false, toneMapped: false }),
  )
  contact.rotation.x = -Math.PI / 2
  contact.position.y = 0.004
  ground.add(shadowPlane, contact)
  if (lite) shadowPlane.visible = false
  scene.add(ground)

  /* ---------- Модель ---------- */
  const house = gltf.scene.getObjectByName('House') ?? gltf.scene
  gltf.scene.updateMatrixWorld(true)
  const pivot = new THREE.Group()
  scene.add(pivot)
  const layerGroups = opts.layers.map(() => new THREE.Group())
  layerGroups.forEach((g) => pivot.add(g))

  // Общая униформа «нейтральности» для всех материалов
  const uNeutral = { value: 0 }
  const owned: { dispose(): void }[] = [contactTexture, envTexture]
  const patched = new Set<THREE_NS.Material>()
  const lineMat = new THREE.LineBasicMaterial({ color: 0x2b2d2b, transparent: true, opacity: 0, depthWrite: false })
  const lineMatSoft = new THREE.LineBasicMaterial({ color: 0x2b2d2b, transparent: true, opacity: 0, depthWrite: false })
  owned.push(lineMat, lineMatSoft)

  const patch = (material: THREE_NS.Material) => {
    if (patched.has(material)) return
    patched.add(material)
    const m = material as THREE_NS.MeshStandardMaterial
    if (m.map) m.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
    const neutral = new THREE.Color(NEUTRAL[m.name] ?? 0xeeeeea)
    const glass = m.transparent
    // Временная модель: фальцевая кровля в ней средне-серая, в рендерах — угольная
    if (m.name === 'Charcoal standing seam') {
      m.color.set(0x2b2f33)
      m.metalness = 0.35
      m.roughness = 0.45
      m.envMapIntensity = 0.6
    }
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uNeutral = uNeutral
      shader.uniforms.uNeutralColor = { value: neutral }
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uNeutral;\nuniform vec3 uNeutralColor;')
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, uNeutralColor, uNeutral);${glass ? '\ndiffuseColor.a = mix(diffuseColor.a, 0.3, uNeutral);' : ''}`,
        )
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.82, uNeutral);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.0, uNeutral);')
    }
    m.needsUpdate = true
  }

  for (const group of [...house.children]) {
    const index = opts.layers.findIndex((l) => l.nodes.includes(group.name))
    const target = layerGroups[index >= 0 ? index : 2] ?? pivot
    target.attach(group)
    group.traverse((o) => {
      const mesh = o as THREE_NS.Mesh
      if (!mesh.isMesh) return
      mesh.castShadow = !lite
      mesh.receiveShadow = !lite
      // Временная модель: на облицовке развёртка повёрнута — рисунок дерева шёл поперёк досок
      const source = mesh.material as THREE_NS.MeshStandardMaterial
      if (group.name === 'ExteriorCladding' && source.map) {
        const fixed = source.clone()
        fixed.map = source.map.clone()
        fixed.map.center.set(0.5, 0.5)
        fixed.map.rotation = Math.PI / 2
        fixed.map.needsUpdate = true
        mesh.material = fixed
      }
      ;(Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(patch)
      const coarse = COARSE_EDGES.has(group.name)
      const edgesGeometry = new THREE.EdgesGeometry(mesh.geometry, coarse ? 60 : 32)
      owned.push(edgesGeometry)
      mesh.add(new THREE.LineSegments(edgesGeometry, coarse ? lineMatSoft : lineMat))
      mesh.userData.node = group.name
    })
  }
  pivot.updateMatrixWorld(true)

  /* ---------- Выборка вершин (вписывание в кадр и якоря подписей) ---------- */
  const v = new THREE.Vector3()
  const sampleLayer = (g: THREE_NS.Group, only?: string) => {
    const pts: number[] = []
    g.traverse((o) => {
      const mesh = o as THREE_NS.Mesh
      if (!mesh.isMesh || (only && mesh.userData.node !== only)) return
      const pos = mesh.geometry.getAttribute('position')
      const step = Math.max(1, Math.floor(pos.count / 260))
      for (let i = 0; i < pos.count; i += step) {
        v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld)
        pts.push(v.x, v.y, v.z)
      }
    })
    return pts
  }
  const samples = layerGroups.map((g) => sampleLayer(g))
  const anchorSamples = layerGroups.map((g, i) => {
    const main = sampleLayer(g, opts.layers[i]!.nodes[0])
    const pts = main.length ? main : samples[i]!
    let lo = Infinity
    let hi = -Infinity
    for (let k = 1; k < pts.length; k += 3) {
      lo = Math.min(lo, pts[k]!)
      hi = Math.max(hi, pts[k]!)
    }
    const a = lo + (hi - lo) * 0.3
    const b = lo + (hi - lo) * 0.75
    const out: number[] = []
    for (let k = 0; k < pts.length; k += 3) if (pts[k + 1]! >= a && pts[k + 1]! <= b) out.push(pts[k]!, pts[k + 1]!, pts[k + 2]!)
    return out.length ? out : pts
  })

  // Пятно контактной тени — по габариту дома в плане
  const footprint = new THREE.Box3().setFromObject(pivot)
  const fpSize = footprint.getSize(new THREE.Vector3())
  const fpCenter = footprint.getCenter(new THREE.Vector3())
  contact.scale.set(fpSize.x * 1.35, fpSize.z * 1.25, 1)
  contact.position.x = fpCenter.x
  contact.position.z = fpCenter.z
  const minExplode = Math.min(0, ...opts.layers.map((l) => l.explode))

  /* ---------- Камера ---------- */
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 500)
  let width = 1
  let height = 1
  let areas: SceneAreas | null = null
  const dir = new THREE.Vector3()
  const center = new THREE.Vector3()

  const project = (e: number) => {
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    samples.forEach((pts, li) => {
      const dy = opts.layers[li]!.explode * e
      for (let i = 0; i < pts.length; i += 3) {
        v.set(pts[i]!, pts[i + 1]! + dy, pts[i + 2]!).project(camera)
        const x = ((v.x + 1) / 2) * width
        const y = ((1 - v.y) / 2) * height
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    })
    return { minX, minY, maxX, maxY }
  }

  /** Ракурс и область кадра для прогресса p. */
  const pose = (p: number) => {
    let i = 0
    while (i < KEYS.length - 2 && p > KEYS[i + 1]!.p) i++
    const a = KEYS[i]!
    const b = KEYS[i + 1]!
    const t = smooth(a.p, b.p, p)
    return {
      az: lerp(a.az, b.az, t),
      el: lerp(a.el, b.el, t),
      area: areas ? lerpArea(areas[a.area], areas[b.area], t) : null,
    }
  }

  const frameCamera = (p: number, e: number, pointerAz: number, pointerEl: number) => {
    const { az, el, area } = pose(p)
    if (!area) return
    const azR = ((az + pointerAz) * Math.PI) / 180
    const elR = ((el + pointerEl) * Math.PI) / 180
    dir.set(Math.cos(elR) * Math.sin(azR), Math.sin(elR), Math.cos(elR) * Math.cos(azR))
    // центр масс выборки с учётом разнесения
    center.set(0, 0, 0)
    let n = 0
    samples.forEach((pts, li) => {
      const dy = opts.layers[li]!.explode * e
      for (let k = 0; k < pts.length; k += 3) {
        center.x += pts[k]!
        center.y += pts[k + 1]! + dy
        center.z += pts[k + 2]!
        n++
      }
    })
    center.divideScalar(Math.max(1, n))

    camera.clearViewOffset()
    let distance = 40
    for (let k = 0; k < 3; k++) {
      camera.position.copy(center).addScaledVector(dir, distance)
      camera.lookAt(center)
      camera.updateMatrixWorld()
      camera.updateProjectionMatrix()
      const r = project(e)
      distance /= Math.min((area.right - area.left) / (r.maxX - r.minX), (area.bottom - area.top) / (r.maxY - r.minY))
    }
    camera.position.copy(center).addScaledVector(dir, distance)
    camera.lookAt(center)
    camera.updateMatrixWorld()
    camera.updateProjectionMatrix()
    const r = project(e)
    camera.setViewOffset(
      width,
      height,
      (r.minX + r.maxX) / 2 - (area.left + area.right) / 2,
      (r.minY + r.maxY) / 2 - (area.top + area.bottom) / 2,
      width,
      height,
    )
    camera.updateProjectionMatrix()
  }

  /* ---------- Подписи ---------- */
  const LABEL_GAP = 26
  const placeLabels = (e: number) => {
    const anchors = anchorSamples.map((pts, i) => {
      const dy = opts.layers[i]!.explode * e
      let ax = -Infinity
      let ay = 0
      for (let k = 0; k < pts.length; k += 3) {
        v.set(pts[k]!, pts[k + 1]! + dy, pts[k + 2]!).project(camera)
        const sx = ((v.x + 1) / 2) * width
        if (sx > ax) {
          ax = sx
          ay = ((1 - v.y) / 2) * height
        }
      }
      return { i, ax, ay, ly: ay }
    })
    const column = Math.min(width - 24 - Math.max(0, ...labels.map((l) => l.offsetWidth)), Math.max(...anchors.map((a) => a.ax)) + 72)
    const sorted = [...anchors].sort((a, b) => a.ay - b.ay)
    for (let k = 1; k < sorted.length; k++) sorted[k]!.ly = Math.max(sorted[k]!.ly, sorted[k - 1]!.ly + LABEL_GAP)
    for (const a of anchors) {
      const label = labels[a.i]
      if (!label) continue
      label.style.transform = `translate3d(${column}px, ${a.ly}px, 0)`
      const line = label.querySelector<HTMLElement>('[data-label-line]')
      if (!line) continue
      const dx = column - 10 - (a.ax + 4)
      const dy = a.ly - a.ay
      line.style.width = `${Math.max(0, Math.hypot(dx, dy))}px`
      line.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`
    }
  }

  /* ---------- Адаптивное разрешение ---------- */
  const maxRatio = Math.min(window.devicePixelRatio || 1, lite ? 1.5 : 2)
  const minRatio = Math.min(maxRatio, lite ? 0.75 : 1)
  let ratio = maxRatio
  let frames = 0
  let frameTime = 0
  let lastFrame = 0
  const adapt = (now: number) => {
    if (lastFrame && now - lastFrame < 100) {
      frameTime += now - lastFrame
      frames++
    }
    lastFrame = now
    if (frames < 30) return
    const avg = frameTime / frames
    frames = 0
    frameTime = 0
    const next = avg > 24 ? Math.max(minRatio, ratio - 0.25) : avg < 14 ? Math.min(maxRatio, ratio + 0.25) : ratio
    if (next !== ratio) {
      ratio = next
      renderer.setPixelRatio(ratio)
      renderer.setSize(width, height, false)
    }
  }

  /* ---------- Цикл: рисуем только при изменениях ---------- */
  let raf = 0
  let visible = true
  let pAz = 0
  let pEl = 0
  let lastKey = ''
  const frame = (now: number) => {
    raf = 0
    if (!visible || document.hidden || !areas) return
    pAz += (state.pointerX * 2.5 - pAz) * 0.07
    pEl += (-state.pointerY * 1.2 - pEl) * 0.07
    const p = clamp01(state.progress)
    const key = `${p.toFixed(4)}|${pAz.toFixed(3)}|${pEl.toFixed(3)}|${width}x${height}`
    if (key === lastKey) return
    lastKey = key

    const e = smooth(0.6, 0.85, p)
    const neutral = smooth(0.4, 0.6, p)
    uNeutral.value = neutral
    lineMat.opacity = neutral * 0.55
    lineMatSoft.opacity = neutral * 0.28
    layerGroups.forEach((g, i) => {
      g.position.y = opts.layers[i]!.explode * e
    })
    ground.position.y = minExplode * e - 0.02
    contact.material.opacity = 1 - e * 0.5
    // Плавное освещение: солнце медленно обходит дом, реагирует на курсор
    const sunAz = ((-36 + p * 26 + pAz * 3) * Math.PI) / 180
    sun.position.set(Math.sin(sunAz) * 18, 16 + p * 4, Math.cos(sunAz) * 18)
    scene.environmentIntensity = lerp(0.62, 0.9, neutral)

    frameCamera(p, e, pAz, pEl)
    renderer.render(scene, camera)
    placeLabels(e)
    adapt(now)
    raf = requestAnimationFrame(frame)
  }
  const start = () => {
    if (!raf) raf = requestAnimationFrame(frame)
  }

  const resize = () => {
    const r = canvas.getBoundingClientRect()
    width = Math.max(1, Math.round(r.width))
    height = Math.max(1, Math.round(r.height))
    renderer.setPixelRatio(ratio)
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    lastKey = ''
    start()
  }
  const ro = new ResizeObserver(resize)
  ro.observe(canvas)
  resize()

  const io = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting
    if (visible) start()
  })
  io.observe(canvas)
  const abort = new AbortController()
  document.addEventListener('visibilitychange', () => !document.hidden && start(), { signal: abort.signal })
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault(), { signal: abort.signal })

  return {
    setAreas(next) {
      areas = next
      lastKey = ''
      start()
    },
    invalidate() {
      start()
    },
    dispose() {
      if (raf) cancelAnimationFrame(raf)
      abort.abort()
      ro.disconnect()
      io.disconnect()
      disposeTree(scene)
      owned.forEach((o) => o.dispose())
      renderer.dispose()
      renderer.forceContextLoss()
      if (import.meta.dev) heroDebug.webglContexts--
    },
  }
}

/** Мягкое пятно контактной тени (радиальный спад), 128×128. */
function makeContactTexture(THREE: typeof THREE_NS) {
  const size = 128
  const data = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x + 0.5) / size - 0.5
      const dy = (y + 0.5) / size - 0.5
      const d = Math.min(1, Math.hypot(dx, dy) * 2)
      const a = Math.pow(1 - d, 2.2) * 0.5
      const i = (y * size + x) * 4
      data[i] = 24
      data[i + 1] = 26
      data[i + 2] = 22
      data[i + 3] = Math.round(a * 255)
    }
  }
  const texture = new THREE.DataTexture(data, size, size)
  texture.needsUpdate = true
  return texture
}

function disposeTree(root: THREE_NS.Object3D) {
  const materials = new Set<THREE_NS.Material>()
  root.traverse((o) => {
    const mesh = o as THREE_NS.Mesh
    if (!mesh.geometry) return
    mesh.geometry.dispose()
    const m = mesh.material
    if (m) (Array.isArray(m) ? m : [m]).forEach((x) => materials.add(x))
  })
  materials.forEach((m) => {
    for (const value of Object.values(m)) {
      if (value && typeof value === 'object' && 'isTexture' in value) (value as THREE_NS.Texture).dispose()
    }
    m.dispose()
  })
}
