/**
 * 3D-сцена варианта Blueprint: house.glb в техническом представлении
 * (светлые матовые плоскости + контурные линии) с разнесением слоёв.
 *
 * Модуль только клиентский и загружается динамически. Всё состояние
 * (reveal / explode / указатель) задаётся снаружи через объект state —
 * его двигает ScrollTrigger, поэтому сцена одинаково работает при скролле
 * вниз и вверх. Камера на каждом кадре вписывает модель в заданную
 * экранную область, так что «отъезд» при разнесении получается сам собой.
 */
import type * as THREE_NS from 'three'
import { heroDebug } from './useHeroMotion'

export interface BlueprintModelState {
  /** 0…1 — видимость 3D (рендер останавливается при 0). */
  reveal: number
  /** 0…1 — разнесение слоёв. */
  explode: number
  /** -1…1 — положение указателя. */
  pointerX: number
  pointerY: number
}

export interface ScreenArea {
  left: number
  top: number
  right: number
  bottom: number
}

export interface BlueprintLayerConfig {
  nodes: readonly string[]
  explode: number
}

export interface BlueprintModel {
  /** Области вписывания (px холста) для собранного и разнесённого состояния. */
  setAreas(assembled: ScreenArea, exploded: ScreenArea): void
  /** Запросить кадр после изменения state (вызывается из onUpdate таймлайна). */
  invalidate(): void
  dispose(): void
}

interface Options {
  canvas: HTMLCanvasElement
  url: string
  state: BlueprintModelState
  layers: readonly BlueprintLayerConfig[]
  /** Элементы подписей (по одному на слой); внутри — [data-model-line]. */
  labels: HTMLElement[]
  isCancelled: () => boolean
}

/* Ракурс 3/4, как у рендеров: терраса и щипец слева, длинная сторона справа. */
const VIEW = { azimuth: 44, elevation: 16, fov: 24 }
const INK = 0x252825

const TONES: Record<string, number> = {
  Foundation: 0xdcdbd3,
  FloorStructure: 0xe8e6dd,
  Terrace: 0xe8e6dd,
  WallFrame: 0xe4ddcd,
  WallInsulation: 0xdfe2d6,
  WallSheathing: 0xebeae3,
  ExteriorCladding: 0xf1f0eb,
  InteriorWalls: 0xedede8,
  Windows: 0xd8dcd6,
  Doors: 0xcfd0ca,
  RoofRafters: 0xe4ddcd,
  RoofSheathing: 0xebeae3,
  RoofCovering: 0xe3e4df,
}
/** Слои с мелким рисунком (доски, фальцы): контуры только по крупным изломам. */
const COARSE_EDGES = new Set(['ExteriorCladding', 'RoofCovering', 'WallSheathing', 'WallInsulation'])

export async function createBlueprintModel(opts: Options): Promise<BlueprintModel | null> {
  const { canvas, state, labels } = opts
  const [THREE, { GLTFLoader }] = await Promise.all([
    import('three'),
    import('three/examples/jsm/loaders/GLTFLoader.js'),
  ])
  if (opts.isCancelled()) return null

  const gltf = await new GLTFLoader().loadAsync(opts.url)
  if (opts.isCancelled()) {
    disposeTree(gltf.scene)
    return null
  }

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  if (import.meta.dev) heroDebug.webglContexts++

  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9b9af, 2.1))
  const sun = new THREE.DirectionalLight(0xffffff, 1.15)
  sun.position.set(6, 12, 9)
  scene.add(sun)

  const camera = new THREE.PerspectiveCamera(VIEW.fov, 1, 0.1, 400)
  const pivot = new THREE.Group()
  scene.add(pivot)

  /* ---------- Подготовка модели ---------- */
  const house = gltf.scene.getObjectByName('House') ?? gltf.scene
  gltf.scene.updateMatrixWorld(true)
  const oldMaterials = new Set<THREE_NS.Material>()
  const ownedGeometries: THREE_NS.BufferGeometry[] = []
  const ownedMaterials: THREE_NS.Material[] = []
  const lineMaterial = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.72 })
  const lineMaterialSoft = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.38 })
  ownedMaterials.push(lineMaterial, lineMaterialSoft)

  const materialFor = new Map<string, THREE_NS.Material>()
  const getMaterial = (name: string) => {
    let m = materialFor.get(name)
    if (!m) {
      const glass = name === 'Windows'
      m = new THREE.MeshLambertMaterial({
        color: TONES[name] ?? 0xecece6,
        transparent: glass,
        opacity: glass ? 0.45 : 1,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      })
      materialFor.set(name, m)
      ownedMaterials.push(m)
    }
    return m
  }

  // Узлы-группы верхнего уровня → слой конфигурации
  const layerGroups = opts.layers.map(() => new THREE.Group())
  layerGroups.forEach((g) => pivot.add(g))

  for (const group of [...house.children]) {
    const layerIndex = opts.layers.findIndex((l) => l.nodes.includes(group.name))
    const target = layerIndex >= 0 ? layerGroups[layerIndex]! : layerGroups[3] ?? pivot
    group.traverse((o) => {
      const mesh = o as THREE_NS.Mesh
      if (!mesh.isMesh) return
      collectMaterials(mesh.material, oldMaterials)
      let geometry = mesh.geometry.clone()
      geometry.applyMatrix4(mesh.matrixWorld)
      if (group.name === 'RoofCovering') geometry = dropBelow(THREE, geometry, 3.0) // водостоки
      ownedGeometries.push(geometry)
      const surface = new THREE.Mesh(geometry, getMaterial(group.name))
      surface.userData.node = group.name
      const edgesGeometry = new THREE.EdgesGeometry(geometry, COARSE_EDGES.has(group.name) ? 60 : 32)
      ownedGeometries.push(edgesGeometry)
      const edges = new THREE.LineSegments(edgesGeometry, COARSE_EDGES.has(group.name) ? lineMaterialSoft : lineMaterial)
      target.add(surface, edges)
    })
  }
  // Исходные материалы и текстуры GLB больше не нужны
  disposeTree(gltf.scene)
  oldMaterials.forEach((m) => disposeMaterial(m))

  /* ---------- Габариты слоёв и выборка точек силуэта ---------- */
  const restBoxes = layerGroups.map((g) => new THREE.Box3().setFromObject(g))
  // Вписываем по реальным вершинам (а не по боксу) — так 3D совпадает по масштабу с рендером
  const sampleLayer = (g: THREE_NS.Group, only?: string) => {
    const pts: number[] = []
    g.traverse((o) => {
      const mesh = o as THREE_NS.Mesh
      if (!mesh.isMesh || (only && mesh.userData.node !== only)) return
      const pos = mesh.geometry.getAttribute('position')
      const step = Math.max(1, Math.floor(pos.count / 300))
      for (let i = 0; i < pos.count; i += step) pts.push(pos.getX(i), pos.getY(i), pos.getZ(i))
    })
    return pts
  }
  const samples = layerGroups.map((g) => sampleLayer(g))
  const tmpBox = new THREE.Box3()
  const unionAt = (e: number) => {
    tmpBox.makeEmpty()
    restBoxes.forEach((b, i) => {
      if (b.isEmpty()) return
      const dy = opts.layers[i]!.explode * e
      tmpBox.expandByPoint(new THREE.Vector3(b.min.x, b.min.y + dy, b.min.z))
      tmpBox.expandByPoint(new THREE.Vector3(b.max.x, b.max.y + dy, b.max.z))
    })
    return tmpBox
  }

  /* ---------- Вписывание в экранную область ---------- */
  let areas: { a: ScreenArea; b: ScreenArea } | null = null
  let width = 1
  let height = 1
  const v = new THREE.Vector3()
  const dir = new THREE.Vector3()
  const az = (VIEW.azimuth * Math.PI) / 180
  const el = (VIEW.elevation * Math.PI) / 180
  dir.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az))

  const projectSamples = (e: number) => {
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    samples.forEach((pts, li) => {
      const dy = opts.layers[li]!.explode * e
      for (let i = 0; i < pts.length; i += 3) {
        v.set(pts[i]!, pts[i + 1]! + dy, pts[i + 2]!).applyMatrix4(pivot.matrixWorld).project(camera)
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

  const fit = (e: number) => {
    if (!areas) return
    const t = smooth(e)
    const area = lerpArea(areas.a, areas.b, t)
    const box = unionAt(e).clone()
    const center = box.getCenter(new THREE.Vector3())
    let distance = 40
    camera.clearViewOffset()
    for (let i = 0; i < 3; i++) {
      camera.position.copy(center).addScaledVector(dir, distance)
      camera.lookAt(center)
      camera.updateMatrixWorld()
      camera.updateProjectionMatrix()
      const p = projectSamples(e)
      const k = Math.min((area.right - area.left) / (p.maxX - p.minX), (area.bottom - area.top) / (p.maxY - p.minY))
      distance /= k
    }
    camera.position.copy(center).addScaledVector(dir, distance)
    camera.lookAt(center)
    camera.updateMatrixWorld()
    camera.updateProjectionMatrix()
    const p = projectSamples(e)
    const shiftX = (p.minX + p.maxX) / 2 - (area.left + area.right) / 2
    const shiftY = (p.minY + p.maxY) / 2 - (area.top + area.bottom) / 2
    camera.setViewOffset(width, height, shiftX, shiftY, width, height)
    camera.updateProjectionMatrix()
  }

  /* ---------- Подписи ---------- */
  /* Якорь подписи — самая правая на экране вершина слоя в средней трети его высоты. */
  // Якорь берём по главному узлу слоя (у «Перекрытия» — по платформе, а не по стойкам террасы)
  const anchorPts = layerGroups.map((g, i) => {
    const main = sampleLayer(g, opts.layers[i]!.nodes[0])
    const pts = main.length ? main : samples[i]!
    let lo0 = Infinity
    let hi0 = -Infinity
    for (let k = 1; k < pts.length; k += 3) {
      lo0 = Math.min(lo0, pts[k]!)
      hi0 = Math.max(hi0, pts[k]!)
    }
    const b = { min: { y: lo0 }, max: { y: hi0 } }
    const lo = b.min.y + (b.max.y - b.min.y) * 0.3
    const hi = b.min.y + (b.max.y - b.min.y) * 0.75
    const out: number[] = []
    for (let k = 0; k < pts.length; k += 3) if (pts[k + 1]! >= lo && pts[k + 1]! <= hi) out.push(pts[k]!, pts[k + 1]!, pts[k + 2]!)
    return out.length ? out : pts
  })
  const LABEL_GAP = 24
  const placeLabels = (e: number) => {
    if (!areas) return
    const anchors = anchorPts.map((pts, i) => {
      const dy = opts.layers[i]!.explode * e
      let ax = -Infinity
      let ay = 0
      for (let k = 0; k < pts.length; k += 3) {
        v.set(pts[k]!, pts[k + 1]! + dy, pts[k + 2]!).applyMatrix4(pivot.matrixWorld).project(camera)
        const sx = ((v.x + 1) / 2) * width
        if (sx > ax) {
          ax = sx
          ay = ((1 - v.y) / 2) * height
        }
      }
      return { i, ax, ay, ly: ay }
    })
    // Колонка подписей — рядом с моделью, но не дальше выделенной области
    const columnX = Math.min(areas.b.right + 48, Math.max(...anchors.map((x) => x.ax)) + 96)
    // Разводим подписи по вертикали, сохраняя порядок слоёв
    const sorted = [...anchors].sort((a, b) => a.ay - b.ay)
    for (let k = 1; k < sorted.length; k++) sorted[k]!.ly = Math.max(sorted[k]!.ly, sorted[k - 1]!.ly + LABEL_GAP)
    for (const a of anchors) {
      const label = labels[a.i]
      if (!label) continue
      label.style.transform = `translate3d(${columnX}px, ${a.ly}px, 0)`
      const line = label.querySelector<HTMLElement>('[data-model-line]')
      if (!line) continue
      const dx = columnX - 10 - (a.ax + 6)
      const dy = a.ly - a.ay
      line.style.width = `${Math.max(0, Math.hypot(dx, dy))}px`
      line.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`
    }
  }

  /* ---------- Цикл ---------- */
  let raf = 0
  let visible = true
  let rotY = 0
  let rotX = 0
  let lastKey = ''
  const frame = () => {
    raf = 0
    if (!visible || document.hidden || state.reveal <= 0.001) return
    rotY += (state.pointerX * 0.08 - rotY) * 0.08
    rotX += (state.pointerY * 0.03 - rotX) * 0.08
    const key = `${state.explode.toFixed(4)}|${rotY.toFixed(4)}|${rotX.toFixed(4)}|${width}x${height}`
    if (key !== lastKey) {
      lastKey = key
      layerGroups.forEach((g, i) => {
        g.position.y = opts.layers[i]!.explode * state.explode
      })
      pivot.rotation.set(rotX, rotY, 0)
      pivot.updateMatrixWorld()
      fit(state.explode)
      renderer.render(scene, camera)
      placeLabels(state.explode)
    }
    raf = requestAnimationFrame(frame)
  }
  const start = () => {
    if (!raf) raf = requestAnimationFrame(frame)
  }

  const resize = () => {
    const r = canvas.getBoundingClientRect()
    width = Math.max(1, Math.round(r.width))
    height = Math.max(1, Math.round(r.height))
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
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
    setAreas(a, b) {
      areas = { a, b }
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
      ownedGeometries.forEach((g) => g.dispose())
      ownedMaterials.forEach((m) => m.dispose())
      renderer.dispose()
      renderer.forceContextLoss()
      if (import.meta.dev) heroDebug.webglContexts--
    },
  }
}

/* ---------- Утилиты ---------- */
const smooth = (t: number) => t * t * (3 - 2 * t)
const lerpArea = (a: ScreenArea, b: ScreenArea, t: number): ScreenArea => ({
  left: a.left + (b.left - a.left) * t,
  top: a.top + (b.top - a.top) * t,
  right: a.right + (b.right - a.right) * t,
  bottom: a.bottom + (b.bottom - a.bottom) * t,
})

function collectMaterials(m: THREE_NS.Material | THREE_NS.Material[], into: Set<THREE_NS.Material>) {
  ;(Array.isArray(m) ? m : [m]).forEach((x) => into.add(x))
}

function disposeMaterial(m: THREE_NS.Material) {
  for (const value of Object.values(m)) {
    if (value && typeof value === 'object' && 'isTexture' in value) (value as THREE_NS.Texture).dispose()
  }
  m.dispose()
}

function disposeTree(root: THREE_NS.Object3D) {
  root.traverse((o) => {
    const mesh = o as THREE_NS.Mesh
    if (!mesh.isMesh) return
    mesh.geometry.dispose()
    ;(Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(disposeMaterial)
  })
}

/** Убирает треугольники, целиком лежащие ниже уровня y (мировые координаты). */
function dropBelow(THREE: typeof THREE_NS, geometry: THREE_NS.BufferGeometry, y: number) {
  const pos = geometry.getAttribute('position')
  const index = geometry.getIndex()
  const count = index ? index.count : pos.count
  const keep: number[] = []
  for (let i = 0; i < count; i += 3) {
    const a = index ? index.getX(i) : i
    const b = index ? index.getX(i + 1) : i + 1
    const c = index ? index.getX(i + 2) : i + 2
    if (Math.max(pos.getY(a), pos.getY(b), pos.getY(c)) >= y) keep.push(a, b, c)
  }
  const out = geometry.clone()
  out.setIndex(new THREE.BufferAttribute(new Uint32Array(keep), 1))
  geometry.dispose()
  return out
}
