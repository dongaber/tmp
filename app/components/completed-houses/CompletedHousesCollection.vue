<script setup lang="ts">
/**
 * Map & Collection — «Построено. Проверено. Обжито».
 *
 * Сверху широкая карта (450–550px), снизу горизонтальная галерея карточек
 * построенных домов (CSS scroll-snap; ≈3,5 карточки на desktop, 1 + край
 * следующей на мобильных). Карта и галерея — одно состояние activeId:
 * - маркер → карточка активна, галерея прокручивается к ней (только сама
 *   лента, страница не двигается);
 * - карточка → карта плавно переходит к маркеру (CompletedHousesMap
 *   следит за activeId), галерея не прокручивается;
 * - фильтр → обе части читают один filtered; если активный дом выпал
 *   из выборки, выбор сбрасывается.
 * Циклов нет: прокрутка ленты и движение карты ничего не выбирают,
 * выбор меняется только по явному действию пользователя.
 * «Посмотреть объект» открывает боковую панель (снизу на мобильных).
 */
import { nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import type { TechnologyFilter } from '~/types/project'
import { COMPLETED_HOUSES_COPY as COPY, COMPLETED_HOUSES_VARIANT_COPY } from '~/data/completed-houses'
import {
  formatHouseArea,
  formatHouseFloors,
  technologyLabelOf,
  useCompletedHouses,
  useWide,
} from '~/composables/completed-houses/useCompletedHouses'
import { useInView } from '~/composables/advantages/useInView'
import ProjectPicture from '~/components/projects/ProjectPicture.vue'
import CompletedHousesMap from '~/components/completed-houses/CompletedHousesMap.vue'
import CompletedHouseFilters from '~/components/completed-houses/CompletedHouseFilters.vue'
import CompletedHouseDetails from '~/components/completed-houses/CompletedHouseDetails.vue'
import CompletedHouseDrawer from '~/components/completed-houses/CompletedHouseDrawer.vue'
import CompletedHouseVisitForm from '~/components/completed-houses/CompletedHouseVisitForm.vue'
import CompletedHousesStatus from '~/components/completed-houses/CompletedHousesStatus.vue'

const props = defineProps<{ demo?: boolean; simulate?: string; provider?: 'auto' | 'schematic' }>()
const V = COMPLETED_HOUSES_VARIANT_COPY.collection
const FILTER_LABELS: Partial<Record<TechnologyFilter, string>> = {
  all: 'Все дома',
  'aerated-concrete': 'Газосиликатный блок',
  'solid-timber': 'Сухой строганый брус',
  'timber-frame': 'Каркасные дома',
}
const uid = useId()

const m = useCompletedHouses({ demo: () => props.demo, simulate: () => props.simulate })
const { filtered, state, active, activeId, technology, visitOnly, lastSource } = m
const wide = useWide()

/* ---------- Галерея ---------- */
const track = ref<HTMLElement | null>(null)
const atStart = ref(true)
const atEnd = ref(false)

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const cardOf = (id: string) => track.value?.querySelector<HTMLElement>(`[data-house="${CSS.escape(id)}"]`) ?? null

function updateEdges() {
  const t = track.value
  if (!t) return
  atStart.value = t.scrollLeft <= 2
  atEnd.value = t.scrollLeft + t.clientWidth >= t.scrollWidth - 2
}

/** Прокрутить только ленту — страница по вертикали не двигается. */
function scrollToCard(id: string) {
  const t = track.value
  const el = cardOf(id)
  if (!t || !el) return
  const pad = Number.parseFloat(getComputedStyle(t).scrollPaddingInlineStart) || 0
  t.scrollTo({ left: el.offsetLeft - t.offsetLeft - pad, behavior: reduced() ? 'auto' : 'smooth' })
}

function step(dir: 1 | -1) {
  const t = track.value
  const first = t?.querySelector<HTMLElement>('li')
  if (!t || !first) return
  const gap = Number.parseFloat(getComputedStyle(t).columnGap) || 0
  t.scrollBy({ left: dir * (first.offsetWidth + gap), behavior: reduced() ? 'auto' : 'smooth' })
}

/** ←/→/Home/End между карточками (фокус на кнопке выбора). */
function onTrackKey(e: KeyboardEvent) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return
  const items = [...(track.value?.querySelectorAll<HTMLElement>('.ccol__select') ?? [])]
  const i = items.indexOf(document.activeElement as HTMLElement)
  if (i < 0) return
  e.preventDefault()
  const last = items.length - 1
  const next =
    e.key === 'Home' ? 0 : e.key === 'End' ? last : Math.min(last, Math.max(0, i + (e.key === 'ArrowRight' ? 1 : -1)))
  items[next]?.focus()
}

// маркер → прокрутить ленту к карточке (выбор из ленты её не двигает)
watch(activeId, async (id) => {
  if (!id || lastSource.value !== 'map') return
  await nextTick()
  scrollToCard(id)
})

// фильтр → лента в начало, выпавший из выборки дом снимается с выбора
watch(filtered, async (list) => {
  if (activeId.value && !list.some((h) => h.id === activeId.value)) m.select(null, 'list')
  await nextTick()
  track.value?.scrollTo({ left: 0, behavior: 'auto' })
  updateEdges()
})

let ro: ResizeObserver | null = null
onMounted(() => {
  updateEdges()
  ro = new ResizeObserver(updateEdges)
  if (track.value) ro.observe(track.value)
})
onBeforeUnmount(() => ro?.disconnect())

/* ---------- Выбор и подробности ---------- */
const drawer = ref(false)

function choose(id: string) {
  m.select(activeId.value === id ? null : id, 'list')
}

function details(id: string) {
  m.select(id, 'list')
  drawer.value = true
}

/* ---------- Появление ---------- */
const root = ref<HTMLElement | null>(null)
const { armed, inView } = useInView(root)
</script>

<template>
  <section
    ref="root"
    class="ccol"
    :class="{ 'is-armed': armed, 'is-in': inView }"
    :aria-labelledby="`${uid}-title`"
  >
    <div class="ccol__inner">
      <header class="ccol__head">
        <p class="ccol__eyebrow">{{ V.kicker }}</p>
        <h2 :id="`${uid}-title`" class="ccol__title">{{ V.title }}</h2>
        <p class="ccol__lead">{{ V.lead }}</p>
        <p v-if="m.isDemo.value" class="ccol__demo">{{ COPY.demo }}</p>
      </header>

      <div class="ccol__bar">
        <CompletedHouseFilters
          v-model:technology="technology"
          v-model:visit-only="visitOnly"
          :options="m.technologyOptions.value"
          :visit-count="m.visitCount.value"
          :option-labels="FILTER_LABELS"
          visit-label="Только доступные для посещения"
          :counts="false"
        />
      </div>

      <!-- ===== Карта ===== -->
      <div class="ccol__map">
        <CompletedHousesMap
          :houses="filtered"
          :active-id="activeId"
          appearance="home"
          :padding="64"
          :provider="provider"
          @select="m.select($event, 'map')"
        />
      </div>

      <!-- ===== Коллекция ===== -->
      <div class="ccol__collection">
        <div class="ccol__collection-head">
          <p :id="`${uid}-col`" class="ccol__collection-title">
            Построенные дома
            <span class="ccol__count" aria-live="polite">{{ m.announcement.value }}</span>
          </p>
          <div v-if="filtered.length > 1" class="ccol__arrows">
            <button type="button" class="ccol__arrow" :disabled="atStart" aria-label="Предыдущие дома" @click="step(-1)">
              ←
            </button>
            <button type="button" class="ccol__arrow" :disabled="atEnd" aria-label="Следующие дома" @click="step(1)">
              →
            </button>
          </div>
        </div>

        <CompletedHousesStatus v-if="state !== 'ready'" :state="state" @retry="m.refresh()" @reset="m.resetFilters()" />

        <ul
          v-show="filtered.length"
          ref="track"
          class="ccol__track"
          :aria-labelledby="`${uid}-col`"
          @scroll.passive="updateEdges"
          @keydown="onTrackKey"
        >
          <li v-for="h in filtered" :key="h.id" :data-house="h.id">
            <article class="ccol__card" :class="{ 'is-active': activeId === h.id }" :aria-labelledby="`${uid}-c-${h.id}`">
              <div class="ccol__photo">
                <ProjectPicture
                  class="ccol__pic"
                  :image="h.coverImage"
                  sizes="(max-width: 767px) 82vw, (max-width: 1279px) 40vw, 26vw"
                  :fit="h.coverImage.cutout ? 'contain' : 'cover'"
                  decorative
                />
                <!-- второй кадр: мягкий crossfade при наведении и выборе -->
                <ProjectPicture
                  v-if="h.gallery[1]"
                  class="ccol__pic ccol__pic--alt"
                  :image="h.gallery[1]"
                  sizes="(max-width: 767px) 82vw, (max-width: 1279px) 40vw, 26vw"
                  :fit="h.gallery[1].cutout ? 'contain' : 'cover'"
                  decorative
                />
                <span v-if="h.completionYear" class="ccol__built">Построен в {{ h.completionYear }}</span>
              </div>

              <div class="ccol__body">
                <h3 :id="`${uid}-c-${h.id}`" class="ccol__name">
                  <!-- выбор: показывает дом на карте; зона нажатия — вся карточка -->
                  <button
                    type="button"
                    class="ccol__select"
                    :aria-pressed="activeId === h.id"
                    :aria-describedby="`${uid}-m-${h.id}`"
                    @click="choose(h.id)"
                  >
                    {{ h.title }}
                  </button>
                </h3>
                <p :id="`${uid}-m-${h.id}`" class="ccol__where">{{ h.publicLocationLabel }}</p>
                <dl class="ccol__specs">
                  <div>
                    <dt>Технология</dt>
                    <dd>{{ technologyLabelOf(h) }}</dd>
                  </div>
                  <div>
                    <dt>Площадь</dt>
                    <dd>{{ formatHouseArea(h) }}</dd>
                  </div>
                  <div>
                    <dt>Этажность</dt>
                    <dd>{{ formatHouseFloors(h) }}</dd>
                  </div>
                </dl>
                <div class="ccol__foot">
                  <p class="ccol__visit" :class="{ 'is-on': h.visitAvailable }">
                    <span class="ccol__dot" aria-hidden="true" />
                    {{ h.visitAvailable ? 'Можно посетить' : 'Без показа' }}
                  </p>
                  <button type="button" class="ccol__more" @click="details(h.id)">
                    Посмотреть объект<span class="doma-sr-only">: {{ h.title }}</span>
                    <span aria-hidden="true">→</span>
                  </button>
                </div>
              </div>
            </article>
          </li>
        </ul>
        <p class="ccol__hint">{{ COPY.privacy }}</p>
      </div>
    </div>

    <CompletedHouseDrawer v-model:open="drawer" :label="active?.title ?? V.title" :side="wide ? 'right' : 'bottom'">
      <CompletedHouseDetails
        v-if="active"
        :house="active"
        gallery-sizes="(max-width: 600px) 100vw, 36rem"
        @visit="m.openVisit"
      />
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
.ccol {
  --bg: #f4f2ed;
  --ink: #242824;
  --olive: #68725b;
  --muted: rgb(36 40 36 / 0.58);
  --line: rgb(36 40 36 / 0.12);
  --surface: #fbfaf7;
  --radius: 12px;
  --gap: clamp(0.75rem, 0.4rem + 1vw, 1.5rem);

  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.ccol__inner {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--doma-space-md);
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-xl) var(--doma-gutter);
}

/* ===== Шапка ===== */
.ccol__head {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: var(--doma-space-sm) var(--doma-gutter);
  align-items: end;
}

.ccol__eyebrow {
  grid-column: 1 / -1;
  margin: 0;
  color: var(--olive);
  font-size: var(--doma-fs-xs);
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.ccol__title {
  margin: 0;
  font-size: clamp(2.3rem, 1rem + 3.8vw, 5.75rem);
  font-weight: 700;
  line-height: 0.95;
  letter-spacing: -0.05em;
}

.ccol__lead {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-md);
  line-height: 1.5;
}

.ccol__demo {
  grid-column: 1 / -1;
  margin: 0;
  color: var(--olive);
  font-size: var(--doma-fs-xs);
}

.ccol__bar :deep(.chf) {
  --chf-on-bg: var(--ink);
  --chf-accent: var(--olive);
}

/* ===== Карта ===== */
.ccol__map {
  block-size: clamp(28rem, 22rem + 8vw, 34.5rem);
  overflow: hidden;
  border-radius: var(--radius);
  background: #ebe8e1;
  --chmap-bg: #ebe8e1;
}

/* ===== Коллекция ===== */
.ccol__collection {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1rem;
}

.ccol__collection-head {
  display: flex;
  justify-content: space-between;
  align-items: end;
  gap: 1rem;
}

.ccol__collection-title {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.25rem 1rem;
  margin: 0;
  font-size: var(--doma-fs-md);
  font-weight: 700;
}

.ccol__count {
  color: var(--muted);
  font-size: var(--doma-fs-xs);
  font-weight: 500;
}

.ccol__arrows {
  display: flex;
  gap: 0.5rem;
}

.ccol__arrow {
  display: grid;
  place-items: center;
  inline-size: 44px;
  block-size: 44px;
  border: 1px solid var(--line);
  border-radius: 50%;
  background: var(--surface);
  color: var(--ink);
  font-size: 1.1rem;
  cursor: pointer;
  transition:
    background-color 0.2s ease,
    opacity 0.2s ease;
}

.ccol__arrow:hover:not(:disabled) {
  background: #fff;
}

.ccol__arrow:disabled {
  opacity: 0.35;
  cursor: default;
}

/* лента: scroll-snap, ≈3,5 карточки на desktop */
.ccol__track {
  --cols: 3.5;

  display: grid;
  grid-auto-columns: calc((100% - (var(--cols) - 0.5) * var(--gap)) / var(--cols));
  grid-auto-flow: column;
  gap: var(--gap);
  margin: 0;
  padding: 0.25rem 0.25rem 1rem;
  overflow-x: auto;
  list-style: none;
  scroll-snap-type: x mandatory;
  scroll-padding-inline: 0.25rem;
  overscroll-behavior-x: contain;
  scrollbar-width: thin;
  /* иначе Chrome учитывает содержимое ленты в ширине документа */
  contain: paint;
}

.ccol__track > li {
  display: flex;
  scroll-snap-align: start;
}

.ccol__card {
  position: relative;
  display: flex;
  flex-direction: column;
  inline-size: 100%;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--surface);
  transition:
    border-color 0.35s ease,
    box-shadow 0.35s ease;
}

.ccol__card:hover {
  box-shadow: 0 10px 28px rgb(36 40 36 / 0.08);
}

/* деликатное выделение активной карточки */
.ccol__card.is-active {
  border-color: var(--olive);
  box-shadow:
    inset 0 0 0 1px var(--olive),
    0 10px 28px rgb(104 114 91 / 0.16);
}

.ccol__photo {
  position: relative;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  background: #ebe8e1;
}

.ccol__pic {
  position: absolute;
  inset: 0;
  transition:
    opacity 0.7s ease,
    transform 0.9s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.ccol__pic--alt {
  opacity: 0;
}

@media (hover: hover) {
  .ccol__card:hover .ccol__pic--alt {
    opacity: 1;
  }

  .ccol__card:hover .ccol__pic {
    transform: scale(1.03);
  }
}

.ccol__card.is-active .ccol__pic--alt {
  opacity: 1;
}

.ccol__built {
  position: absolute;
  inset-block-start: 0.75rem;
  inset-inline-start: 0.75rem;
  padding: 0.3rem 0.6rem;
  border-radius: 6px;
  background: rgb(251 250 247 / 0.92);
  font-size: var(--doma-fs-xs);
  font-weight: 700;
}

.ccol__body {
  display: grid;
  flex: 1;
  grid-template-rows: auto auto 1fr auto;
  gap: 0.5rem;
  padding: 1rem 1.1rem 1.1rem;
}

.ccol__name {
  margin: 0;
  font-size: var(--doma-fs-md);
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.02em;
}

.ccol__select {
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
}

/* вся карточка — зона выбора; «Посмотреть объект» лежит поверх */
.ccol__select::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 1;
}

.ccol__select:focus-visible {
  outline: none;
}

.ccol__card:has(.ccol__select:focus-visible) {
  outline: 2px solid var(--olive);
  outline-offset: -2px;
}

.ccol__where {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-sm);
}

.ccol__specs {
  display: grid;
  grid-template-columns: repeat(3, auto);
  justify-content: start;
  gap: 0.75rem 1.25rem;
  margin: 0.35rem 0 0;
  padding-block-start: 0.75rem;
  border-block-start: 1px solid var(--line);
}

.ccol__specs dt {
  color: var(--muted);
  font-size: 0.6875rem;
}

.ccol__specs dd {
  margin: 0.15rem 0 0;
  font-size: var(--doma-fs-xs);
  font-weight: 700;
}

.ccol__foot {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 0.5rem 1rem;
  margin-block-start: 0.5rem;
}

.ccol__visit {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
}

.ccol__visit.is-on {
  color: var(--olive);
}

.ccol__dot {
  inline-size: 0.5rem;
  block-size: 0.5rem;
  border: 1.5px solid currentColor;
  border-radius: 50%;
}

.ccol__visit.is-on .ccol__dot {
  background: currentColor;
}

.ccol__more {
  position: relative;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-block-size: 40px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--ink);
  font: 700 var(--doma-fs-sm) / 1 inherit;
  text-decoration: underline;
  text-decoration-color: rgb(36 40 36 / 0.3);
  text-underline-offset: 0.3em;
  cursor: pointer;
  transition: text-decoration-color 0.2s ease;
}

.ccol__more:hover {
  text-decoration-color: currentColor;
}

.ccol__more span[aria-hidden] {
  transition: transform 0.25s ease;
}

.ccol__more:hover span[aria-hidden] {
  transform: translateX(3px);
}

.ccol__more:focus-visible,
.ccol__arrow:focus-visible {
  outline: 2px solid var(--olive);
  outline-offset: 3px;
}

.ccol__hint {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-xs);
}

/* ===== Появление ===== */
.ccol.is-armed :is(.ccol__head, .ccol__bar, .ccol__map, .ccol__collection) {
  opacity: 0;
  transform: translateY(1.25rem);
}

.ccol.is-armed.is-in :is(.ccol__head, .ccol__bar, .ccol__map, .ccol__collection) {
  opacity: 1;
  transform: none;
  transition:
    opacity 0.8s ease,
    transform 1s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.ccol.is-armed.is-in .ccol__map {
  transition-delay: 0.12s;
}

.ccol.is-armed.is-in .ccol__collection {
  transition-delay: 0.24s;
}

/* ===== Адаптив ===== */
@media (max-width: 1279px) {
  .ccol__track {
    --cols: 2.5;
  }
}

@media (max-width: 1023px) {
  .ccol__head {
    grid-template-columns: minmax(0, 1fr);
  }

  .ccol__map {
    block-size: clamp(20rem, 55svh, 28rem);
  }
}

/* мобильные: одна карточка и край следующей; лента до краёв экрана */
@media (max-width: 767px) {
  .ccol__track {
    --cols: 1.2;

    margin-inline: calc(var(--doma-gutter) * -1);
    padding-inline: var(--doma-gutter);
    scroll-padding-inline: var(--doma-gutter);
  }

  .ccol__arrows {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ccol__card,
  .ccol__pic,
  .ccol__more span[aria-hidden],
  .ccol__arrow {
    transition: none;
  }

  .ccol.is-armed :is(.ccol__head, .ccol__bar, .ccol__map, .ccol__collection) {
    opacity: 1 !important;
    transform: none !important;
    transition: none !important;
  }
}
</style>
