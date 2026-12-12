/**
 * Контракт между секцией и картографическим провайдером.
 * Бизнес-логика (фильтры, выбор, формы) работает только с этим интерфейсом;
 * SDK конкретного провайдера изолирован в адаптере (yandex.ts).
 */
/** [верх, право, низ, лево], px. */
export type Margin = [number, number, number, number]

/** Число или четыре значения → [верх, право, низ, лево]. */
export const toMargin = (v: number | readonly number[]): Margin =>
  typeof v === 'number' ? [v, v, v, v] : [v[0] ?? 0, v[1] ?? 0, v[2] ?? 0, v[3] ?? 0]

export interface MapPoint {
  id: string
  lat: number
  lng: number
  title: string
  /** Короткая подпись маркера: номер, площадь. */
  label: string
  visitAvailable: boolean
}

export interface MarkerRenderProps {
  kind: 'house' | 'cluster'
  label: string
  title: string
  active: boolean
  visitAvailable: boolean
  onSelect: () => void
}

export interface MapAdapterOptions {
  container: HTMLElement
  points: MapPoint[]
  tone: 'light' | 'dark'
  /** Поля вокруг объектов при автоматическом охвате, px: [верх, право, низ, лево]. */
  margin: Margin
  reducedMotion: boolean
  /** Перемещение одним пальцем/мышью сразу доступно (desktop) или после активации (touch). */
  interactive: boolean
  /** Отрисовать маркер в элемент (общий Vue-компонент CompletedHouseMarker). */
  mountMarker: (el: HTMLElement, props: MarkerRenderProps) => void
  unmountMarker: (el: HTMLElement) => void
  onSelect: (id: string) => void
}

export interface MapAdapter {
  setPoints(points: MapPoint[]): void
  setActive(id: string | null): void
  /** Охватить все объекты. */
  fit(): void
  /** Показать объект достаточно крупно, чтобы он вышел из кластера. */
  focus(id: string): void
  zoomBy(delta: number): void
  setInteractive(enabled: boolean): void
  destroy(): void
}

/** Охват точек: [[west, north], [east, south]] в порядке lng, lat. */
export function boundsOf(points: readonly { lat: number; lng: number }[]) {
  let w = Infinity
  let e = -Infinity
  let n = -Infinity
  let s = Infinity
  for (const p of points) {
    w = Math.min(w, p.lng)
    e = Math.max(e, p.lng)
    n = Math.max(n, p.lat)
    s = Math.min(s, p.lat)
  }
  return { w, e, n, s }
}
