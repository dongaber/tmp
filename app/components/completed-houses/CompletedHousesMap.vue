<script setup lang="ts">
/**
 * Общая карта построенных домов — единственная точка подключения
 * картографического SDK для всех пяти вариантов секции.
 *
 * - Размер задаёт родитель (карта заполняет его целиком) — без сдвига вёрстки.
 * - SSR: на сервере только рамка; SDK грузится на клиенте, когда карта
 *   приближается к viewport (IntersectionObserver), один раз на страницу.
 * - Нет ключа NUXT_PUBLIC_YANDEX_MAPS_API_KEY или SDK не загрузился —
 *   схема расположения (CompletedHousesSchematic) и понятная подпись.
 * - Не перехватывает прокрутку страницы: без масштабирования колесом;
 *   на сенсорных экранах карта двигается только после нажатия «активировать».
 * - Атрибуция провайдера сохраняется (правый нижний угол — не перекрываем).
 */
import { computed, h, nextTick, onBeforeUnmount, onMounted, ref, render, shallowRef, watch } from 'vue'
import { useRuntimeConfig } from '#imports'
import type { CompletedHouse } from '#shared/types/completed-house'
import type { MapAdapter, MapPoint, MarkerRenderProps } from '~/composables/completed-houses/map/types'
import { toMargin } from '~/composables/completed-houses/map/types'
import { COMPLETED_HOUSES_COPY as COPY } from '~/data/completed-houses'
import { technologyShortOf } from '~/composables/completed-houses/useCompletedHouses'
import CompletedHouseMarker, { type MarkerAppearance } from '~/components/completed-houses/CompletedHouseMarker.vue'
import CompletedHousesSchematic from '~/components/completed-houses/CompletedHousesSchematic.vue'

const props = withDefaults(
  defineProps<{
    houses: CompletedHouse[]
    activeId: string | null
    /** Подсветка без перелёта карты (наведение на карточку). */
    hoverId?: string | null
    /** Подписи маркеров по id (номера); по умолчанию — порядковый номер. */
    labels?: Record<string, string>
    tone?: 'light' | 'dark'
    appearance?: MarkerAppearance
    /**
     * Поля вокруг объектов при охвате, px: число или [верх, право, низ, лево].
     * Нужны, когда поверх карты лежат панели (вариант Immersive).
     */
    padding?: number | [number, number, number, number]
    /** schematic — принудительно схема (стенд). */
    provider?: 'auto' | 'schematic'
    /** Приглушённая картография (только Яндекс; схема и так монохромна). */
    muted?: boolean
    /** Превью объекта при наведении на маркер (desktop). */
    previews?: boolean
    /**
     * Сдвиг центра при перелёте к выбранному объекту, px [x, y]:
     * учитывает карточку поверх карты (объект не прячется под ней).
     */
    focusOffset?: [number, number]
    /** Положение атрибуции провайдера (если правый нижний угол занят). */
    copyrightsPosition?: 'bottom right' | 'bottom left' | 'top right' | 'top left'
    /** Положение кнопок управления. */
    controls?: 'top-right' | 'bottom-left' | 'none'
  }>(),
  { tone: 'light', appearance: 'pin', padding: 64, provider: 'auto', controls: 'top-right' },
)
const emit = defineEmits<{ select: [id: string] }>()

const config = useRuntimeConfig()
const apiKey = computed(() => String(config.public.yandexMapsApiKey ?? '').trim())

type Mode = 'idle' | 'loading' | 'yandex' | 'schematic'
const mode = ref<Mode>('idle')
const reason = ref<'none' | 'no-key' | 'failed'>('none')

const points = computed<MapPoint[]>(() =>
  props.houses.map((h, i) => ({
    id: h.id,
    lat: h.publicCoordinates.lat,
    lng: h.publicCoordinates.lng,
    title: `${h.title}, ${h.locality}`,
    label: props.labels?.[h.id] ?? String(i + 1),
    visitAvailable: h.visitAvailable,
    preview: props.previews
      ? {
          title: h.publicLocationLabel,
          meta: `${technologyShortOf(h)} · ${h.area}\u00a0м² · ${h.floors}\u00a0эт.`,
          image: h.coverImage,
        }
      : undefined,
  })),
)

const root = ref<HTMLElement | null>(null)
const canvas = ref<HTMLElement | null>(null)
const schematic = ref<InstanceType<typeof CompletedHousesSchematic> | null>(null)
const adapter = shallowRef<MapAdapter | null>(null)

/* ---------- Сенсорные экраны: активация перемещения ---------- */
const coarse = ref(false)
const engaged = ref(false)

function setEngaged(v: boolean) {
  engaged.value = v
  adapter.value?.setInteractive(v || !coarse.value)
}

/* ---------- Маркеры Яндекс Карт через общий Vue-компонент ---------- */
function mountMarker(el: HTMLElement, p: MarkerRenderProps) {
  render(
    h(CompletedHouseMarker, {
      kind: p.kind,
      label: p.label,
      title: p.title,
      active: p.active,
      visitAvailable: p.visitAvailable,
      preview: p.preview,
      appearance: props.appearance,
      tone: props.tone,
      onSelect: p.onSelect,
    }),
    el,
  )
}
const unmountMarker = (el: HTMLElement) => render(null, el)

/* ---------- Запуск ---------- */
let io: IntersectionObserver | null = null
let viewIo: IntersectionObserver | null = null
let disposed = false

async function start() {
  if (mode.value !== 'idle') return
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (props.provider === 'schematic' || !apiKey.value) {
    reason.value = props.provider === 'schematic' ? 'none' : 'no-key'
    mode.value = 'schematic'
    return
  }

  mode.value = 'loading'
  try {
    const { createYandexMap } = await import('~/composables/completed-houses/map/yandex')
    if (disposed) return
    await nextTick()
    const a = await createYandexMap(apiKey.value, {
      container: canvas.value!,
      points: points.value,
      tone: props.tone,
      margin: toMargin(props.padding),
      reducedMotion: reduced,
      interactive: !coarse.value,
      copyrightsPosition: props.copyrightsPosition,
      muted: props.muted,
      mountMarker,
      unmountMarker,
      onSelect: (id) => emit('select', id),
    })
    if (disposed) return a.destroy()
    adapter.value = a
    if (shownActive.value) a.setActive(shownActive.value)
    mode.value = 'yandex'
  } catch (e) {
    if (disposed) return
    console.warn('[completed-houses] map fallback:', e)
    reason.value = 'failed'
    mode.value = 'schematic'
  }
}

onMounted(() => {
  coarse.value = window.matchMedia('(pointer: coarse)').matches
  io = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io?.disconnect()
        io = null
        start()
      }
    },
    { rootMargin: '400px 0px' },
  )
  io.observe(root.value!)

  // карта ушла с экрана — сенсорное перемещение снова выключено
  viewIo = new IntersectionObserver((entries) => {
    if (entries.some((e) => !e.isIntersecting) && engaged.value) setEngaged(false)
  })
  viewIo.observe(root.value!)
})

onBeforeUnmount(() => {
  disposed = true
  io?.disconnect()
  viewIo?.disconnect()
  adapter.value?.destroy()
  adapter.value = null
})

/* ---------- Синхронизация с секцией ---------- */
watch(points, (list) => adapter.value?.setPoints(list))

const shownActive = computed(() => props.activeId ?? props.hoverId ?? null)
watch(shownActive, (id) => adapter.value?.setActive(id))

watch(
  () => props.activeId,
  (id) => {
    if (!id) return
    adapter.value?.focus(id, props.focusOffset)
    schematic.value?.focus(id, props.focusOffset)
  },
)

function fit() {
  adapter.value?.fit()
  schematic.value?.fit()
}
function zoomBy(d: number) {
  adapter.value?.zoomBy(d)
  schematic.value?.zoomBy(d)
}

defineExpose({ fit })

const showSchematic = computed(() => mode.value === 'schematic' || mode.value === 'loading')
const note = computed(() => {
  if (mode.value === 'loading') return COPY.map.loading
  if (reason.value === 'no-key') return COPY.map.noKey
  if (reason.value === 'failed') return COPY.map.failed
  if (mode.value === 'schematic') return COPY.map.schematic
  return ''
})
</script>

<template>
  <div
    ref="root"
    class="chmap"
    :class="[`chmap--${tone}`, `is-${mode}`, { 'is-engaged': engaged, 'is-coarse': coarse }]"
    role="region"
    :aria-label="COPY.map.label"
  >
    <div ref="canvas" class="chmap__canvas" :aria-hidden="mode !== 'yandex'" />

    <CompletedHousesSchematic
      v-if="showSchematic"
      ref="schematic"
      class="chmap__schematic"
      :points="points"
      :active-id="shownActive"
      :tone="tone"
      :appearance="appearance"
      :margin="toMargin(padding)"
      @select="emit('select', $event)"
    />

    <!-- сенсорный экран: страница прокручивается, пока карта не активирована -->
    <button
      v-if="mode === 'yandex' && coarse && !engaged"
      type="button"
      class="chmap__shield"
      @click="setEngaged(true)"
    >
      <span class="chmap__shield-hint">{{ COPY.map.activate }}</span>
    </button>

    <div v-if="controls !== 'none' && mode !== 'idle'" class="chmap__controls" :class="`is-${controls}`">
      <button v-if="mode === 'yandex' && coarse && engaged" type="button" class="chmap__btn chmap__btn--wide" @click="setEngaged(false)">
        {{ COPY.map.deactivate }}
      </button>
      <button type="button" class="chmap__btn" :aria-label="COPY.map.zoomIn" @click="zoomBy(1)">
        <span aria-hidden="true">+</span>
      </button>
      <button type="button" class="chmap__btn" :aria-label="COPY.map.zoomOut" @click="zoomBy(-1)">
        <span aria-hidden="true">−</span>
      </button>
      <button type="button" class="chmap__btn" :aria-label="COPY.map.fit" :title="COPY.map.fit" @click="fit">
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" /></svg>
      </button>
    </div>

    <p v-if="note" class="chmap__note" :class="{ 'is-pending': mode === 'loading' }">{{ note }}</p>
  </div>
</template>

<style scoped>
.chmap {
  --chmap-bg: #ebe8e1;
  --chmap-fg: #242824;
  --chmap-btn: rgb(245 243 238 / 0.94);
  --chmap-line: rgb(36 40 36 / 0.14);

  position: relative;
  isolation: isolate;
  inline-size: 100%;
  block-size: 100%;
  overflow: hidden;
  background: var(--chmap-bg);
  color: var(--chmap-fg);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.chmap--dark {
  --chmap-bg: #1f251d;
  --chmap-fg: #f5f3ee;
  --chmap-btn: rgb(31 37 29 / 0.92);
  --chmap-line: rgb(245 243 238 / 0.16);
}

.chmap__canvas {
  position: absolute;
  inset: 0;
}

.chmap:not(.is-yandex) .chmap__canvas {
  visibility: hidden;
}

/* сенсорный режим: до активации жесты остаются у страницы */
.chmap.is-coarse:not(.is-engaged) .chmap__canvas {
  touch-action: pan-y;
}

.chmap__shield {
  position: absolute;
  inset: 0;
  z-index: 3;
  display: grid;
  place-items: end center;
  padding: 0 0 3.25rem;
  border: 0;
  background: transparent;
  touch-action: pan-y;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.chmap__shield-hint {
  padding: 0.55rem 0.9rem;
  border-radius: 999px;
  background: var(--chmap-btn);
  color: var(--chmap-fg);
  font-size: 0.8125rem;
  font-weight: 600;
  box-shadow: 0 2px 12px rgb(0 0 0 / 0.12);
}

.chmap__controls {
  position: absolute;
  z-index: 4;
  display: flex;
  gap: 4px;
}

.chmap__controls.is-top-right {
  inset-block-start: var(--chmap-controls-top, 12px);
  inset-inline-end: var(--chmap-controls-end, 12px);
  transition: inset-inline-end 0.45s cubic-bezier(0.2, 0.8, 0.2, 1);
  flex-direction: column;
  align-items: flex-end;
}

.chmap__controls.is-bottom-left {
  inset-block-end: 12px;
  inset-inline-start: 12px;
}

.chmap__btn {
  display: grid;
  place-items: center;
  min-inline-size: 40px;
  block-size: 40px;
  padding: 0;
  border: 1px solid var(--chmap-line);
  border-radius: 6px;
  background: var(--chmap-btn);
  color: var(--chmap-fg);
  font: 500 1.125rem/1 inherit;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.chmap__btn--wide {
  padding-inline: 0.85rem;
  font-size: 0.8125rem;
  font-weight: 600;
}

.chmap__btn svg {
  inline-size: 16px;
  block-size: 16px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.4;
}

.chmap__btn:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}

.chmap__note {
  position: absolute;
  z-index: 2;
  inset-block-end: 10px;
  inset-inline-start: 12px;
  max-inline-size: min(28rem, calc(100% - 24px));
  margin: 0;
  padding: 0.35rem 0.6rem;
  border-radius: 4px;
  background: var(--chmap-btn);
  color: var(--chmap-fg);
  font-size: 0.6875rem;
  line-height: 1.35;
  opacity: 0.9;
}

.chmap__controls.is-bottom-left ~ .chmap__note {
  inset-block-end: 60px;
}

.chmap__note.is-pending {
  animation: chmap-pulse 1.4s ease-in-out infinite;
}

@keyframes chmap-pulse {
  50% { opacity: 0.5; }
}

@media (prefers-reduced-motion: reduce) {
  .chmap__note.is-pending {
    animation: none;
  }
}
</style>
