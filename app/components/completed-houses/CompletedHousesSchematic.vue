<script setup lang="ts">
/**
 * Схема расположения без картографической подложки — fallback, когда
 * интерактивная карта недоступна (нет ключа, SDK не загрузился) или пока
 * она грузится. Не загружает сторонних ресурсов.
 *
 * Равнопромежуточная проекция с поправкой cos(φ) по широте центра, сетка
 * меридианов и параллелей, ориентир (COMPLETED_HOUSES_GEO), жадная кластеризация в пикселях.
 * Клик по кластеру охватывает его дома. Колесо и жесты не перехватываются.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import type { MapPoint } from '~/composables/completed-houses/map/types'
import { boundsOf } from '~/composables/completed-houses/map/types'
import { COMPLETED_HOUSES_GEO } from '~/data/completed-houses'
import CompletedHouseMarker, { type MarkerAppearance } from '~/components/completed-houses/CompletedHouseMarker.vue'

const props = withDefaults(
  defineProps<{
    points: MapPoint[]
    activeId: string | null
    tone?: 'light' | 'dark'
    appearance?: MarkerAppearance
    /** [верх, право, низ, лево], px. */
    margin?: [number, number, number, number]
  }>(),
  { tone: 'light', appearance: 'pin', margin: () => [56, 56, 56, 56] },
)
const emit = defineEmits<{ select: [id: string] }>()

const root = ref<HTMLElement | null>(null)
const size = ref({ w: 0, h: 0 })
let ro: ResizeObserver | null = null

onMounted(() => {
  const el = root.value!
  const measure = () => (size.value = { w: el.clientWidth, h: el.clientHeight })
  measure()
  ro = new ResizeObserver(measure)
  ro.observe(el)
})
onBeforeUnmount(() => ro?.disconnect())

/* ---------- Вид: охват в градусах ---------- */
interface View { w: number; e: number; n: number; s: number }
const view = ref<View | null>(null)
const MIN_SPAN = 0.08
const LANDMARK = COMPLETED_HOUSES_GEO.landmark

const fitView = computed<View>(() => {
  if (!props.points.length) return { ...COMPLETED_HOUSES_GEO.emptyView }
  return boundsOf(props.points)
})

const current = computed(() => view.value ?? fitView.value)

const projection = computed(() => {
  const v = current.value
  const { w: W, h: H } = size.value
  const lat0 = (v.n + v.s) / 2
  const k = Math.cos((lat0 * Math.PI) / 180)
  const spanX = Math.max((v.e - v.w) * k, MIN_SPAN * k)
  const spanY = Math.max(v.n - v.s, MIN_SPAN)
  // поля не больше 70% стороны: на узком экране панели не «съедают» карту
  let [t, r, b, l] = props.margin
  const fx = Math.min(1, (W * 0.7) / Math.max(1, l + r))
  const fy = Math.min(1, (H * 0.7) / Math.max(1, t + b))
  ;[l, r, t, b] = [l * fx, r * fx, t * fy, b * fy]
  const scale = Math.min((W - l - r) / spanX, (H - t - b) / spanY)
  const ox = (l + W - r) / 2
  const oy = (t + H - b) / 2
  const cx = ((v.w + v.e) / 2) * k
  const cy = lat0
  return {
    k,
    scale,
    x: (lng: number) => ox + (lng * k - cx) * scale,
    y: (lat: number) => oy - (lat - cy) * scale,
    lng: (x: number) => ((x - ox) / scale + cx) / k,
    lat: (y: number) => cy - (y - oy) / scale,
  }
})

/* ---------- Кластеры ---------- */
const CLUSTER_PX = 40

const clusters = computed(() => {
  if (!size.value.w) return []
  const p = projection.value
  const out: { id: string; x: number; y: number; members: MapPoint[] }[] = []
  for (const pt of props.points) {
    const x = p.x(pt.lng)
    const y = p.y(pt.lat)
    const near = out.find((c) => Math.hypot(c.x - x, c.y - y) < CLUSTER_PX)
    if (near) {
      near.members.push(pt)
      const n = near.members.length
      near.x += (x - near.x) / n
      near.y += (y - near.y) / n
    } else out.push({ id: pt.id, x, y, members: [pt] })
  }
  return out.map((c) => ({ ...c, id: c.members.map((m) => m.id).sort().join('|') }))
})

/* ---------- Сетка ---------- */
const graticule = computed(() => {
  if (!size.value.w) return { lng: [], lat: [] }
  const p = projection.value
  const { w: W, h: H } = size.value
  // шаг сетки — не чаще ~110px по долготе, чтобы подписи не слипались
  const step = [0.05, 0.1, 0.25, 0.5, 1, 2, 5].find((s) => s * p.k * p.scale >= 110) ?? 5
  const lngs: { v: number; x: number }[] = []
  const lats: { v: number; y: number }[] = []
  for (let v = Math.ceil(p.lng(0) / step) * step; v <= p.lng(W); v += step) lngs.push({ v, x: p.x(v) })
  for (let v = Math.ceil(p.lat(H) / step) * step; v <= p.lat(0); v += step) lats.push({ v, y: p.y(v) })
  return { lng: lngs, lat: lats }
})

const fmt = (v: number) => `${Number(v.toFixed(2))}°`

const landmark = computed(() => {
  if (!size.value.w) return null
  const x = projection.value.x(LANDMARK.lng)
  const y = projection.value.y(LANDMARK.lat)
  return x > 0 && y > 0 && x < size.value.w && y < size.value.h ? { x, y } : null
})

/* ---------- Управление ---------- */
function frame(list: readonly { lat: number; lng: number }[], pad = 0.04) {
  const b = boundsOf(list)
  view.value = { w: b.w - pad, e: b.e + pad, n: b.n + pad, s: b.s - pad }
}

function fit() {
  view.value = null
}

/**
 * Объект выходит из кластера и встаёт в точку «центр контейнера − offset»
 * (offset, px — как в адаптере: например, левее карточки поверх карты).
 */
async function focus(id: string, offset: [number, number] = [0, 0]) {
  const pt = props.points.find((x) => x.id === id)
  if (!pt) return
  const c = clusters.value.find((cl) => cl.members.some((m) => m.id === id))
  if (!c || c.members.length > 1) {
    frame([pt], 0.06)
    await nextTick()
  }
  const v = current.value
  const p = projection.value
  const dLng = (p.x(pt.lng) - (size.value.w / 2 - offset[0])) / (p.k * p.scale)
  const dLat = (size.value.h / 2 - offset[1] - p.y(pt.lat)) / p.scale
  view.value = { w: v.w + dLng, e: v.e + dLng, n: v.n + dLat, s: v.s + dLat }
}

function zoomBy(delta: number) {
  const v = current.value
  const f = Math.pow(0.6, delta)
  const cx = (v.w + v.e) / 2
  const cy = (v.n + v.s) / 2
  const hw = Math.min(Math.max(((v.e - v.w) / 2) * f, 0.03), 6)
  const hh = Math.min(Math.max(((v.n - v.s) / 2) * f, 0.02), 4)
  view.value = { w: cx - hw, e: cx + hw, n: cy + hh, s: cy - hh }
}

function onCluster(c: { members: MapPoint[] }) {
  if (c.members.length === 1) emit('select', c.members[0]!.id)
  else frame(c.members, 0.02)
}

defineExpose({ fit, focus, zoomBy })
</script>

<template>
  <div ref="root" class="chs" :class="`chs--${tone}`">
    <svg v-if="size.w" class="chs__grid" :viewBox="`0 0 ${size.w} ${size.h}`" aria-hidden="true">
      <g class="chs__lines">
        <line v-for="m in graticule.lng" :key="`x${m.v}`" :x1="m.x" :x2="m.x" y1="0" :y2="size.h" />
        <line v-for="m in graticule.lat" :key="`y${m.v}`" x1="0" :x2="size.w" :y1="m.y" :y2="m.y" />
      </g>
      <g class="chs__ticks">
        <text v-for="m in graticule.lng" :key="`tx${m.v}`" :x="m.x + 4" y="14">{{ fmt(m.v) }}</text>
        <text v-for="m in graticule.lat" :key="`ty${m.v}`" x="6" :y="m.y - 5" class="chs__tick-y">{{ fmt(m.v) }}</text>
      </g>
      <g v-if="landmark" class="chs__landmark">
        <circle :cx="landmark.x" :cy="landmark.y" r="3" />
        <circle :cx="landmark.x" :cy="landmark.y" r="9" class="chs__landmark-ring" />
        <text :x="landmark.x + 14" :y="landmark.y + 4">{{ LANDMARK.title }}</text>
      </g>
    </svg>

    <TransitionGroup tag="ul" name="chs-pop" class="chs__markers">
      <li
        v-for="c in clusters"
        :key="c.id"
        class="chs__marker"
        :class="{ 'is-active': c.members.some((m) => m.id === activeId) }"
        :style="{ transform: `translate(${c.x}px, ${c.y}px)` }"
      >
        <CompletedHouseMarker
          :kind="c.members.length > 1 ? 'cluster' : 'house'"
          :label="c.members.length > 1 ? String(c.members.length) : c.members[0]!.label"
          :title="c.members.map((m) => m.title).join(', ')"
          :active="c.members.some((m) => m.id === activeId)"
          :visit-available="c.members.some((m) => m.visitAvailable)"
          :preview="c.members.length === 1 ? c.members[0]!.preview : undefined"
          :appearance="appearance"
          :tone="tone"
          @select="onCluster(c)"
        />
      </li>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.chs {
  --chs-line: rgb(36 40 36 / 0.08);
  --chs-text: rgb(36 40 36 / 0.42);
  --chs-mark: rgb(36 40 36 / 0.5);

  position: absolute;
  inset: 0;
  overflow: hidden;
}

.chs--dark {
  --chs-line: rgb(245 243 238 / 0.08);
  --chs-text: rgb(245 243 238 / 0.42);
  --chs-mark: rgb(245 243 238 / 0.55);
}

.chs__grid {
  position: absolute;
  inset: 0;
  inline-size: 100%;
  block-size: 100%;
}

.chs__lines line {
  stroke: var(--chs-line);
  stroke-width: 1;
}

.chs__ticks text,
.chs__landmark text {
  fill: var(--chs-text);
  font: 500 10px/1 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, monospace;
}

.chs__landmark text {
  fill: var(--chs-mark);
  font-size: 11px;
}

.chs__landmark circle {
  fill: var(--chs-mark);
}

.chs__landmark .chs__landmark-ring {
  fill: none;
  stroke: var(--chs-mark);
  stroke-dasharray: 2 3;
}

.chs__markers {
  margin: 0;
  padding: 0;
  list-style: none;
}

.chs__marker {
  position: absolute;
  inset-block-start: 0;
  inset-inline-start: 0;
  transition: transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.chs__marker.is-active {
  z-index: 2;
}

.chs__marker:hover,
.chs__marker:focus-within {
  z-index: 3;
}

/* смена фильтров: маркеры мягко появляются и исчезают */
.chs-pop-enter-active,
.chs-pop-leave-active {
  transition: opacity 0.35s ease;
}

.chs-pop-enter-from,
.chs-pop-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .chs__marker,
  .chs-pop-enter-active,
  .chs-pop-leave-active {
    transition: none;
  }
}
</style>
