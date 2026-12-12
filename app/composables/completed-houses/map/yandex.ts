/**
 * Адаптер Яндекс Карт JS API 3.0 (ymaps3).
 *
 * - SDK загружается один раз на страницу (общий промис), только на клиенте
 *   и только когда секция приближается к viewport (решает CompletedHousesMap).
 * - Кластеризация — пакет @yandex/ymaps3-clusterer (clusterByGrid). Если пакет
 *   не загрузился, маркеры показываются без кластеров.
 * - Без scrollZoom: колесо мыши прокручивает страницу, а не карту.
 *   На сенсорных экранах перемещение включается только после активации.
 * - Атрибуция провайдера (copyrights) не отключается.
 * Типы SDK намеренно не тянутся в проект: поверхность адаптера мала,
 * а наружу выходит только MapAdapter.
 */
import type { MapAdapter, MapAdapterOptions, MapPoint } from './types'
import { boundsOf } from './types'

/* eslint-disable @typescript-eslint/no-explicit-any */
type YMaps = any

declare global {
  interface Window {
    ymaps3?: YMaps
  }
}

const SDK_URL = 'https://api-maps.yandex.ru/v3/'
const CLUSTERER = '@yandex/ymaps3-clusterer'
const LOAD_TIMEOUT = 15000

let sdkPromise: Promise<YMaps> | null = null

export function loadYandexMaps(apiKey: string): Promise<YMaps> {
  if (sdkPromise) return sdkPromise
  sdkPromise = new Promise<YMaps>((resolve, reject) => {
    const ready = () =>
      window.ymaps3!.ready.then(() => resolve(window.ymaps3), reject)
    if (window.ymaps3) return ready()

    const timer = window.setTimeout(() => reject(new Error('ymaps3: timeout')), LOAD_TIMEOUT)
    const script = document.createElement('script')
    script.src = `${SDK_URL}?apikey=${encodeURIComponent(apiKey)}&lang=ru_RU`
    script.async = true
    script.onload = () => {
      window.clearTimeout(timer)
      if (!window.ymaps3) return reject(new Error('ymaps3: not available'))
      ready()
    }
    script.onerror = () => {
      window.clearTimeout(timer)
      script.remove()
      reject(new Error('ymaps3: load error'))
    }
    document.head.append(script)
  }).then((ymaps3) => {
    ymaps3.import.registerCdn('https://cdn.jsdelivr.net/npm/{package}', [`${CLUSTERER}@0.0`])
    return ymaps3
  })
  // неудачная загрузка не кэшируется: следующая попытка загрузит заново
  sdkPromise.catch(() => (sdkPromise = null))
  return sdkPromise
}

const BEHAVIORS_ON = ['drag', 'pinchZoom', 'dblClick']
const FOCUS_ZOOM = 12

/**
 * Приглушённая схема (вариант Atlas): почти монохромная, дороги светлее,
 * точки интересов скрыты; реки и границы остаются. Атрибуция не меняется.
 * Формат — customization слоя YMapDefaultSchemeLayer (JS API 3.0).
 */
const MUTED_SCHEME = [
  { stylers: [{ saturation: -0.85 }] },
  { tags: { any: ['road'] }, elements: 'geometry', stylers: [{ lightness: 0.35 }] },
  { tags: { any: ['poi'] }, stylers: [{ visibility: 'off' }] },
]

export async function createYandexMap(apiKey: string, o: MapAdapterOptions): Promise<MapAdapter> {
  const ymaps3 = await loadYandexMaps(apiKey)
  const { YMap, YMapDefaultSchemeLayer, YMapDefaultFeaturesLayer, YMapMarker } = ymaps3

  let clusterKit: { YMapClusterer: any; clusterByGrid: any } | null = null
  try {
    clusterKit = await ymaps3.import(CLUSTERER)
  } catch {
    clusterKit = null
  }

  let points = o.points
  let activeId: string | null = null
  const duration = o.reducedMotion ? 0 : 500

  const fitLocation = (list: readonly MapPoint[]) => {
    if (list.length === 0) return { center: [40.93, 57.77], zoom: 7 }
    if (list.length === 1) return { center: [list[0]!.lng, list[0]!.lat], zoom: FOCUS_ZOOM }
    const b = boundsOf(list)
    return { bounds: [[b.w, b.n], [b.e, b.s]] }
  }

  const map = new YMap(
    o.container,
    {
      location: fitLocation(points),
      behaviors: o.interactive ? BEHAVIORS_ON : [],
      margin: o.margin,
      zoomRange: { min: 4, max: 17 },
      // атрибуция не отключается — только переносится, если угол занят интерфейсом
      ...(o.copyrightsPosition ? { copyrightsPosition: o.copyrightsPosition } : {}),
    },
    [new YMapDefaultSchemeLayer({ theme: o.tone, ...(o.muted ? { customization: MUTED_SCHEME } : {}) }), new YMapDefaultFeaturesLayer({})],
  )

  /* ---------- Маркеры: Vue-компонент в DOM-элементе, кэш по id ---------- */
  interface Cached { entity: any; el: HTMLElement; render: () => void }
  const houseCache = new Map<string, Cached>()
  const clusterCache = new Map<string, Cached>()

  const byId = (id: string) => points.find((p) => p.id === id)

  function houseMarker(p: MapPoint): any {
    const hit = houseCache.get(p.id)
    if (hit) return hit.entity
    const el = document.createElement('div')
    const render = () => {
      const cur = byId(p.id) ?? p
      o.mountMarker(el, {
        kind: 'house',
        label: cur.label,
        title: cur.title,
        active: activeId === p.id,
        visitAvailable: cur.visitAvailable,
        preview: cur.preview,
        onSelect: () => o.onSelect(p.id),
      })
    }
    render()
    const entity = new YMapMarker({ coordinates: [p.lng, p.lat], zIndex: 1 }, el)
    houseCache.set(p.id, { entity, el, render })
    return entity
  }

  function clusterMarker(coordinates: [number, number], ids: string[]): any {
    const key = ids.slice().sort().join('|')
    const hit = clusterCache.get(key)
    if (hit) {
      hit.render()
      return hit.entity
    }
    const el = document.createElement('div')
    const render = () =>
      o.mountMarker(el, {
        kind: 'cluster',
        label: String(ids.length),
        title: ids.map((id) => byId(id)?.title ?? '').filter(Boolean).join(', '),
        active: activeId != null && ids.includes(activeId),
        visitAvailable: ids.some((id) => byId(id)?.visitAvailable),
        onSelect: () => fitTo(ids.map(byId).filter(Boolean) as MapPoint[]),
      })
    render()
    const entity = new YMapMarker({ coordinates, zIndex: 2 }, el)
    clusterCache.set(key, { entity, el, render })
    return entity
  }

  const features = () =>
    points.map((p) => ({ type: 'Feature', id: p.id, geometry: { type: 'Point', coordinates: [p.lng, p.lat] } }))

  let clusterer: any = null
  const plain = new Map<string, any>()

  if (clusterKit) {
    clusterer = new clusterKit.YMapClusterer({
      method: clusterKit.clusterByGrid({ gridSize: 72 }),
      features: features(),
      marker: (f: any) => houseMarker(byId(f.id)!),
      cluster: (coords: [number, number], fs: any[]) => clusterMarker(coords, fs.map((f) => String(f.id))),
    })
    map.addChild(clusterer)
  }

  function syncPlain() {
    for (const [id, entity] of plain) {
      if (!byId(id)) {
        map.removeChild(entity)
        plain.delete(id)
      }
    }
    for (const p of points) {
      if (plain.has(p.id)) continue
      const entity = houseMarker(p)
      map.addChild(entity)
      plain.set(p.id, entity)
    }
  }
  if (!clusterer) syncPlain()

  function fitTo(list: readonly MapPoint[]) {
    if (list.length > 1) {
      const b = boundsOf(list)
      map.update({ location: { bounds: [[b.w, b.n], [b.e, b.s]], duration } })
    } else if (list.length === 1) {
      map.update({ location: { center: [list[0]!.lng, list[0]!.lat], zoom: Math.max(map.zoom, FOCUS_ZOOM), duration } })
    }
  }

  return {
    setPoints(next) {
      points = next
      for (const c of houseCache.values()) c.render()
      if (clusterer) clusterer.update({ features: features() })
      else syncPlain()
      fitTo(points)
    },
    setActive(id) {
      activeId = id
      for (const c of houseCache.values()) c.render()
      for (const c of clusterCache.values()) c.render()
    },
    fit() {
      fitTo(points)
    },
    focus(id, offset = [0, 0]) {
      const p = byId(id)
      if (!p) return
      const zoom = Math.max(map.zoom, FOCUS_ZOOM)
      // Web Mercator: градусов долготы на пиксель при данном масштабе
      const degPerPx = 360 / (256 * 2 ** zoom)
      const center = [
        p.lng + offset[0] * degPerPx,
        p.lat - offset[1] * degPerPx * Math.cos((p.lat * Math.PI) / 180),
      ]
      map.update({ location: { center, zoom, duration: o.reducedMotion ? 0 : 800, easing: 'ease-in-out' } })
    },
    zoomBy(delta) {
      map.update({ location: { center: map.center, zoom: map.zoom + delta, duration: o.reducedMotion ? 0 : 250 } })
    },
    setInteractive(enabled) {
      map.setBehaviors(enabled ? BEHAVIORS_ON : [])
    },
    destroy() {
      for (const c of houseCache.values()) o.unmountMarker(c.el)
      for (const c of clusterCache.values()) o.unmountMarker(c.el)
      houseCache.clear()
      clusterCache.clear()
      plain.clear()
      map.destroy()
    },
  }
}
