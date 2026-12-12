<script setup lang="ts">
/**
 * Geographic Atlas — «От проекта к реальности».
 *
 * Swiss-сетка: шапка с крупными показателями (считаются из опубликованного
 * набора, а не задаются вручную), строка фильтров по технологии, затем
 * «экспозиция» — карта 8/12 в рамке с техническими линиями и индекс
 * объектов 4/12, сгруппированный по регионам («01 / Название»,
 * пункт и технология моноширинным). Наведение на строку индекса
 * подсвечивает маркер; клик по строке или маркеру открывает панель объекта
 * поверх индекса (desktop) или выдвижную панель снизу (мобильные).
 *
 * Картография приглушённая (muted), атрибуция провайдера сохраняется.
 */
import { computed, nextTick, ref, useId, watch } from 'vue'
import type { CompletedHouse } from '#shared/types/completed-house'
import type { TechnologyFilter } from '~/types/project'
import { COMPLETED_HOUSES_COPY as COPY, COMPLETED_HOUSES_VARIANT_COPY } from '~/data/completed-houses'
import { plural } from '~/composables/projects/format'
import { technologyShortOf, useCompletedHouses, useWide } from '~/composables/completed-houses/useCompletedHouses'
import { useInView } from '~/composables/advantages/useInView'
import CompletedHousesMap from '~/components/completed-houses/CompletedHousesMap.vue'
import CompletedHouseFilters from '~/components/completed-houses/CompletedHouseFilters.vue'
import CompletedHouseDetails from '~/components/completed-houses/CompletedHouseDetails.vue'
import CompletedHouseDrawer from '~/components/completed-houses/CompletedHouseDrawer.vue'
import CompletedHouseVisitForm from '~/components/completed-houses/CompletedHouseVisitForm.vue'
import CompletedHousesStatus from '~/components/completed-houses/CompletedHousesStatus.vue'

const props = defineProps<{ demo?: boolean; simulate?: string; provider?: 'auto' | 'schematic' }>()
const V = COMPLETED_HOUSES_VARIANT_COPY.atlas
const FILTER_LABELS: Partial<Record<TechnologyFilter, string>> = {
  all: 'Все технологии',
  'aerated-concrete': 'Газосиликатный блок',
  'solid-timber': 'Сухой строганый брус',
  'timber-frame': 'Каркасные дома',
}
const uid = useId()

const m = useCompletedHouses({ demo: () => props.demo, simulate: () => props.simulate })
const { houses, filtered, state, active, activeId, technology, visitOnly } = m
const wide = useWide()

/* ---------- Показатели: только из опубликованного набора ---------- */
const stats = computed(() => {
  const list = houses.value
  if (!list.length) return []
  const regions = new Set(list.map((h) => h.region)).size
  const visits = list.filter((h) => h.visitAvailable).length
  return [
    { value: list.length, label: plural(list.length, ['дом в атласе', 'дома в атласе', 'домов в атласе']) },
    { value: regions, label: plural(regions, ['регион', 'региона', 'регионов']) + ' строительства' },
    { value: visits, label: 'можно посетить' },
  ]
})

/* ---------- Номера и индекс ---------- */
/** Номер в общем наборе (стабилен при фильтрации): «01». */
const num = (id: string) => m.numberOf(id)
const labels = computed(() => Object.fromEntries(houses.value.map((h) => [h.id, num(h.id)])))

/** Индекс: регионы в порядке первого номера, внутри — по номеру. */
const index = computed(() => {
  const sorted = [...filtered.value].sort((a, b) => Number(num(a.id)) - Number(num(b.id)))
  const out: { region: string; items: CompletedHouse[] }[] = []
  for (const h of sorted) {
    const g = out.find((x) => x.region === h.region)
    if (g) g.items.push(h)
    else out.push({ region: h.region, items: [h] })
  }
  return out
})

/* ---------- Наведение и выбор ---------- */
const hoverId = ref<string | null>(null)
const itemEl = (id: string) => document.getElementById(`${uid}-item-${id}`)
const panel = ref<HTMLElement | null>(null)
function open(id: string, source: 'list' | 'map') {
  m.select(id, source)
}

/** Закрыть панель; фокус — на строку индекса показанного объекта. */
function close() {
  const id = activeId.value
  m.select(null, 'list')
  nextTick(() => id && itemEl(id)?.focus({ preventScroll: true }))
}

// desktop: при открытии фокус — в панель (кнопка «Индекс ×»)
watch(activeId, async (id, prev) => {
  if (!id || !wide.value) return
  await nextTick()
  panel.value?.querySelector<HTMLElement>('.cat__panel-close')?.focus({ preventScroll: true })
  if (prev) panel.value?.querySelector('.cat__panel-scroll')?.scrollTo({ top: 0 })
})

const drawerOpen = computed({
  get: () => !wide.value && !!active.value,
  set: (v: boolean) => {
    if (!v) close()
  },
})

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape' && active.value && wide.value) close()
}

/* ---------- Появление ---------- */
const root = ref<HTMLElement | null>(null)
const { armed, inView } = useInView(root)
</script>

<template>
  <section
    ref="root"
    class="cat"
    :class="{ 'is-armed': armed, 'is-in': inView, 'has-panel': wide && !!active }"
    :aria-labelledby="`${uid}-title`"
    @keydown="onKey"
  >
    <div class="cat__inner">
      <!-- ===== Шапка ===== -->
      <header class="cat__head">
        <p class="cat__eyebrow">{{ V.kicker }}</p>
        <h2 :id="`${uid}-title`" class="cat__title">{{ V.title }}</h2>
        <dl v-if="stats.length" class="cat__stats">
          <div v-for="(s, i) in stats" :key="i" class="cat__stat" :style="{ '--i': i }">
            <dt class="cat__stat-label">{{ s.label }}</dt>
            <dd class="cat__stat-value">{{ String(s.value).padStart(2, '0') }}</dd>
          </div>
        </dl>
        <p v-if="m.isDemo.value" class="cat__demo">{{ COPY.demo }}. Показатели посчитаны по демо-набору.</p>
      </header>

      <!-- ===== Фильтры ===== -->
      <div class="cat__bar">
        <CompletedHouseFilters
          v-model:technology="technology"
          v-model:visit-only="visitOnly"
          class="cat__filters"
          variant="mono"
          :options="m.technologyOptions.value"
          :visit-count="0"
          :option-labels="FILTER_LABELS"
        />
        <p class="cat__count cat__mono" aria-live="polite">{{ m.announcement.value }}</p>
      </div>

      <!-- ===== Экспозиция: карта + индекс ===== -->
      <div class="cat__stage">
        <figure class="cat__map">
          <!-- декоративная техническая рамка: прорисовывается при появлении -->
          <span class="cat__rule cat__rule--t" aria-hidden="true" />
          <span class="cat__rule cat__rule--l" aria-hidden="true" />
          <span class="cat__rule cat__rule--b" aria-hidden="true" />
          <span class="cat__rule cat__rule--r" aria-hidden="true" />
          <span class="cat__corner cat__mono" aria-hidden="true">N ↑</span>
          <span class="cat__corner cat__corner--br cat__mono" aria-hidden="true">{{ COPY.privacy }}</span>

          <div class="cat__map-inner">
            <CompletedHousesMap
              :houses="filtered"
              :active-id="activeId"
              :hover-id="hoverId"
              :labels="labels"
              appearance="atlas"
              muted
              :padding="64"
              :provider="provider"
              @select="open($event, 'map')"
            />
          </div>
          <figcaption class="doma-sr-only">Карта построенных домов; маркеры пронумерованы как в индексе</figcaption>
        </figure>

        <div class="cat__side">
          <!-- индекс -->
          <nav class="cat__index" aria-label="Индекс объектов" :inert="wide && !!active">
            <p class="cat__index-head cat__mono">
              <span>Индекс объектов</span>
              <span>{{ String(filtered.length).padStart(2, '0') }}</span>
            </p>

            <CompletedHousesStatus v-if="state !== 'ready'" :state="state" @retry="m.refresh()" @reset="m.resetFilters()" />

            <div v-for="g in index" :key="g.region" class="cat__group">
              <p class="cat__region">{{ g.region }}</p>
              <ol class="cat__list">
                <li v-for="h in g.items" :key="h.id">
                  <button
                    :id="`${uid}-item-${h.id}`"
                    type="button"
                    class="cat__item"
                    :class="{ 'is-active': activeId === h.id, 'is-hover': hoverId === h.id }"
                    :aria-pressed="activeId === h.id"
                    @click="open(h.id, 'list')"
                    @mouseenter="hoverId = h.id"
                    @mouseleave="hoverId = null"
                    @focus="hoverId = h.id"
                    @blur="hoverId = null"
                  >
                    <span class="cat__num cat__mono">{{ num(h.id) }} /</span>
                    <span class="cat__name">{{ h.title }}</span>
                    <span class="cat__meta cat__mono">
                      {{ h.publicLocationLabel }} · {{ technologyShortOf(h) }}<template v-if="h.visitAvailable">
                        · <span class="cat__visit">просмотр</span></template>
                    </span>
                  </button>
                </li>
              </ol>
            </div>
          </nav>

          <!-- панель объекта (desktop) -->
          <Transition name="cat-panel">
            <aside v-if="wide && active" ref="panel" class="cat__panel" :aria-labelledby="`${uid}-house`">
              <div class="cat__panel-bar cat__mono">
                <span>Объект {{ num(active.id) }} / {{ String(houses.length).padStart(2, '0') }}</span>
                <button type="button" class="cat__panel-close" @click="close">
                  Индекс <span aria-hidden="true">×</span>
                  <span class="doma-sr-only">— {{ COPY.details.close }}</span>
                </button>
              </div>
              <div class="cat__panel-scroll">
                <Transition name="cat-swap" mode="out-in">
                  <CompletedHouseDetails
                    :key="active.id"
                    :house="active"
                    :title-id="`${uid}-house`"
                    reviews="first"
                    gallery-sizes="34vw"
                    @visit="m.openVisit"
                  />
                </Transition>
              </div>
            </aside>
          </Transition>
        </div>
      </div>
    </div>

    <!-- мобильные: выдвижная панель -->
    <CompletedHouseDrawer v-if="!wide" v-model:open="drawerOpen" :label="active?.title ?? V.title" side="bottom">
      <CompletedHouseDetails v-if="active" :house="active" reviews="first" gallery-sizes="100vw" @visit="m.openVisit" />
    </CompletedHouseDrawer>

    <CompletedHouseVisitForm
      v-model:open="m.visitOpen.value"
      :house="m.visitHouse.value"
      :houses="m.houses.value"
      :demo="m.isDemo.value"
    />
  </section>
</template>

<style scoped>
.cat {
  --bg: #f5f3ee;
  --ink: #242824;
  --olive: #68725b;
  --muted: rgb(36 40 36 / 0.56);
  --line: rgb(36 40 36 / 0.16);
  --mono: 'JetBrains Mono Variable', 'JetBrains Mono', var(--doma-font-mono);

  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.cat__mono {
  font-family: var(--mono);
  font-size: 0.75rem;
  letter-spacing: 0.02em;
}

.cat__inner {
  display: grid;
  gap: var(--doma-space-md);
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-xl) var(--doma-gutter);
}

/* ===== Шапка: 12-колоночная сетка ===== */
.cat__head {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: var(--doma-space-sm) var(--doma-gutter);
  align-items: end;
  padding-block-end: var(--doma-space-md);
  border-block-end: 1px solid var(--ink);
}

.cat__eyebrow {
  grid-column: 1 / -1;
  margin: 0;
  color: var(--olive);
  font-family: var(--mono);
  font-size: var(--doma-fs-xs);
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.cat__title {
  grid-column: 1 / span 7;
  margin: 0;
  font-size: clamp(2.6rem, 1rem + 5vw, 7.5rem);
  font-weight: 700;
  line-height: 0.92;
  letter-spacing: -0.055em;
}

.cat__stats {
  grid-column: 8 / -1;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin: 0;
}

.cat__stat {
  display: flex;
  flex-direction: column-reverse;
  gap: 0.4rem;
  padding-inline: 1rem;
  border-inline-start: 1px solid var(--line);
}

.cat__stat-value {
  margin: 0;
  font-size: clamp(2.4rem, 1.2rem + 2.6vw, 4.75rem);
  font-weight: 700;
  line-height: 0.9;
  letter-spacing: -0.05em;
  font-variant-numeric: tabular-nums;
}

.cat__stat-label {
  color: var(--muted);
  font-family: var(--mono);
  font-size: 0.6875rem;
  line-height: 1.35;
  text-transform: uppercase;
}

.cat__demo {
  grid-column: 1 / -1;
  margin: 0;
  color: var(--olive);
  font-size: var(--doma-fs-xs);
}

/* ===== Фильтры ===== */
.cat__bar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.75rem 2rem;
}

.cat__filters :deep(.chf) {
  --chf-on-bg: var(--ink);
  --chf-accent: var(--olive);
}

.cat__count {
  margin: 0;
  color: var(--muted);
}

/* ===== Экспозиция ===== */
.cat__stage {
  display: grid;
  grid-template-columns: minmax(0, 8fr) minmax(0, 4fr);
  gap: var(--doma-gutter);
  block-size: clamp(40rem, 30rem + 12vw, 48rem);
}

.cat__map {
  position: relative;
  margin: 0;
  padding: 1.75rem;
}

.cat__map-inner {
  position: relative;
  block-size: 100%;
  overflow: hidden;
  border-radius: 2px;
  --chmap-bg: #ebe8e1;
}

/* технические линии рамки: выходят за углы, как метки обреза */
.cat__rule {
  position: absolute;
  background: var(--line);
  pointer-events: none;
}

.cat__rule--t,
.cat__rule--b {
  inset-inline: 0;
  block-size: 1px;
  transform-origin: left center;
}

.cat__rule--l,
.cat__rule--r {
  inset-block: 0;
  inline-size: 1px;
  transform-origin: center top;
}

.cat__rule--t { inset-block-start: 1.75rem; }
.cat__rule--b { inset-block-end: 1.75rem; transform-origin: right center; }
.cat__rule--l { inset-inline-start: 1.75rem; }
.cat__rule--r { inset-inline-end: 1.75rem; transform-origin: center bottom; }

.cat.is-armed .cat__rule--t,
.cat.is-armed .cat__rule--b {
  transform: scaleX(0);
}

.cat.is-armed .cat__rule--l,
.cat.is-armed .cat__rule--r {
  transform: scaleY(0);
}

.cat.is-armed.is-in .cat__rule {
  transform: none;
  transition: transform 1.4s cubic-bezier(0.6, 0, 0.2, 1) 0.2s;
}

.cat.is-armed.is-in :is(.cat__rule--b, .cat__rule--r) {
  transition-delay: 0.6s;
}

.cat__corner {
  position: absolute;
  inset-block-start: 0.45rem;
  inset-inline-start: 0.6rem;
  color: var(--muted);
  font-size: 0.625rem;
}

.cat__corner--br {
  inset-block: auto 0.45rem;
  inset-inline: auto 0.6rem;
  max-inline-size: 70%;
  overflow: hidden;
  text-align: end;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ===== Индекс и панель ===== */
.cat__side {
  position: relative;
  min-block-size: 0;
  border-block-start: 1px solid var(--ink);
}

.cat__index {
  block-size: 100%;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  transition: opacity 0.35s ease;
}

.cat.has-panel .cat__index {
  opacity: 0;
}

.cat__index-head {
  position: sticky;
  inset-block-start: 0;
  z-index: 1;
  display: flex;
  justify-content: space-between;
  margin: 0;
  padding: 0.75rem 0;
  border-block-end: 1px solid var(--line);
  background: var(--bg);
  text-transform: uppercase;
}

/* крупная географическая подпись */
.cat__region {
  margin: 1.5rem 0 0.35rem;
  font-size: clamp(1.4rem, 1rem + 1vw, 2rem);
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.035em;
}

.cat__list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.cat__item {
  display: grid;
  grid-template-columns: 2.75rem minmax(0, 1fr);
  gap: 0.2rem 0.5rem;
  inline-size: 100%;
  padding: 0.7rem 0.25rem;
  border: 0;
  border-block-end: 1px solid var(--line);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
  transition:
    background-color 0.2s ease,
    padding 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.cat__item:hover,
.cat__item.is-hover {
  padding-inline-start: 0.6rem;
  background: rgb(104 114 91 / 0.08);
}

.cat__item.is-active {
  background: var(--ink);
  color: var(--bg);
}

.cat__num {
  grid-row: 1 / 3;
  padding-block-start: 0.15rem;
  color: var(--olive);
}

.cat__item.is-active .cat__num,
.cat__item.is-active .cat__meta {
  color: rgb(245 243 238 / 0.7);
}

.cat__name {
  font-size: var(--doma-fs-sm);
  font-weight: 700;
  line-height: 1.25;
}

.cat__meta {
  color: var(--muted);
  font-size: 0.6875rem;
}

.cat__visit {
  color: var(--olive);
}

.cat__item:focus-visible,
.cat__panel-close:focus-visible {
  outline: 2px solid var(--olive);
  outline-offset: -2px;
}

.cat__panel {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
  background: var(--bg);
}

.cat__panel-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.3rem 0;
  border-block-end: 1px solid var(--line);
  text-transform: uppercase;
}

.cat__panel-close {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  min-block-size: 40px;
  padding: 0 0.25rem 0 0.75rem;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-transform: inherit;
  cursor: pointer;
}

.cat__panel-close span[aria-hidden] {
  font-family: var(--doma-font-sans);
  font-size: 1.4rem;
  line-height: 1;
}

.cat__panel-scroll {
  flex: 1;
  min-block-size: 0;
  padding-block: 1rem 1.5rem;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}

.cat__panel-scroll :deep(.chg__frame) {
  border-radius: 2px;
}

/* плавное открытие панели */
.cat-panel-enter-active,
.cat-panel-leave-active {
  transition:
    opacity 0.35s ease,
    transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.cat-panel-enter-from,
.cat-panel-leave-to {
  opacity: 0;
  transform: translateX(1.5rem);
}

.cat-swap-enter-active,
.cat-swap-leave-active {
  transition:
    opacity 0.3s ease,
    transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.cat-swap-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.cat-swap-leave-to {
  opacity: 0;
}

/* ===== Появление ===== */
.cat.is-armed :is(.cat__title, .cat__eyebrow, .cat__stat, .cat__bar, .cat__side) {
  opacity: 0;
  transform: translateY(1rem);
}

.cat.is-armed.is-in :is(.cat__title, .cat__eyebrow, .cat__stat, .cat__bar, .cat__side) {
  opacity: 1;
  transform: none;
  transition:
    opacity 0.8s ease,
    transform 1s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.cat.is-armed.is-in .cat__stat {
  transition-delay: calc(0.25s + var(--i) * 0.12s);
}

.cat.is-armed.is-in .cat__side {
  transition-delay: 0.5s;
}

/* маркеры появляются по номерам, когда секция в поле зрения */
.cat.is-armed:not(.is-in) :deep(.chm) {
  animation-play-state: paused;
}

/* ===== Адаптив ===== */
@media (max-width: 1279px) {
  .cat__title,
  .cat__stats {
    grid-column: 1 / -1;
  }

  .cat__stat:first-child {
    padding-inline-start: 0;
    border: 0;
  }
}

@media (max-width: 1023px) {
  .cat__rule--t { inset-block-start: 1.25rem; }
  .cat__rule--b { inset-block-end: 1.25rem; }
  .cat__rule--l { inset-inline-start: 1.25rem; }
  .cat__rule--r { inset-inline-end: 1.25rem; }

  .cat__stage {
    grid-template-columns: minmax(0, 1fr);
    block-size: auto;
  }

  .cat__map {
    block-size: clamp(24rem, 70svh, 34rem);
    padding: 1.25rem;
  }

  .cat__index {
    block-size: auto;
    overflow: visible;
  }

  .cat__index-head {
    position: static;
  }
}

@media (max-width: 479px) {
  .cat__stat {
    padding-inline: 0.6rem;
  }

  .cat__stat-label {
    font-size: 0.625rem;
  }

  .cat__corner--br {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cat__item,
  .cat__index,
  .cat-panel-enter-active,
  .cat-panel-leave-active,
  .cat-swap-enter-active,
  .cat-swap-leave-active {
    transition: none;
  }

  .cat.is-armed :is(.cat__title, .cat__eyebrow, .cat__stat, .cat__bar, .cat__side) {
    opacity: 1 !important;
    transform: none !important;
    transition: none !important;
  }

  .cat.is-armed .cat__rule {
    transform: none !important;
    transition: none !important;
  }
}
</style>
