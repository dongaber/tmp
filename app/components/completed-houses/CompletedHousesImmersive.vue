<script setup lang="ts">
/**
 * Immersive Map — «Лучше один раз увидеть».
 *
 * Карта почти во весь viewport (650–800px на desktop) как витрина:
 * - слева сверху — компактная панель фильтров (технология, «Доступны
 *   для просмотра») и раскрываемый список домов (доступ с клавиатуры);
 * - справа — масштаб и возврат к исходному охвату (сдвигаются, когда
 *   открыта карточка);
 * - маркеры-дома с превью при наведении; клик выбирает дом и плавно
 *   переводит карту так, чтобы дом оказался левее карточки;
 * - карточка объекта поверх карты: галерея (crossfade), характеристики,
 *   отзыв, статус посещения, запись, «Подробнее» → боковая панель.
 * Мобильные: фильтры над картой, внизу bottom sheet — в свёрнутом виде
 * занимает узкую полосу, раскрывается кнопкой. Атрибуция провайдера
 * переносится наверх, чтобы sheet её не закрывал.
 * Скролл страницы не перехватывается (см. CompletedHousesMap).
 */
import { computed, nextTick, ref, useId, watch } from 'vue'
import type { TechnologyFilter } from '~/types/project'
import { COMPLETED_HOUSES_COPY as COPY } from '~/data/completed-houses'
import {
  formatHouseArea,
  formatHouseFloors,
  technologyLabelOf,
  technologyShortOf,
  useCompletedHouses,
  useWide,
} from '~/composables/completed-houses/useCompletedHouses'
import { useInView } from '~/composables/advantages/useInView'
import CompletedHousesMap from '~/components/completed-houses/CompletedHousesMap.vue'
import CompletedHouseFilters from '~/components/completed-houses/CompletedHouseFilters.vue'
import CompletedHouseGallery from '~/components/completed-houses/CompletedHouseGallery.vue'
import CompletedHouseReview from '~/components/completed-houses/CompletedHouseReview.vue'
import CompletedHouseDetails from '~/components/completed-houses/CompletedHouseDetails.vue'
import CompletedHouseDrawer from '~/components/completed-houses/CompletedHouseDrawer.vue'
import CompletedHouseVisitForm from '~/components/completed-houses/CompletedHouseVisitForm.vue'
import CompletedHousesStatus from '~/components/completed-houses/CompletedHousesStatus.vue'

const props = defineProps<{ demo?: boolean; simulate?: string; provider?: 'auto' | 'schematic' }>()

const HEAD = {
  eyebrow: 'Реализованные проекты',
  title: 'Лучше один раз увидеть',
  lead: 'Выберите готовый дом на карте и познакомьтесь с результатом нашей работы',
}
const FILTER_LABELS: Partial<Record<TechnologyFilter, string>> = {
  all: 'Все дома',
  'aerated-concrete': 'Газосиликатный блок',
  'solid-timber': 'Сухой строганый брус',
  'timber-frame': 'Каркасные дома',
}
const VISIT_LABEL = 'Доступны для просмотра'

const uid = useId()
const m = useCompletedHouses({ demo: () => props.demo, simulate: () => props.simulate })
const { filtered, state, active, activeId, technology, visitOnly } = m
const wide = useWide()

/* ---------- Геометрия: карточка и sheet поверх карты ---------- */
const CARD_W = 480 // px, совпадает с --card-w
const SHEET_PEEK = 96 // px, высота свёрнутого sheet

const focusOffset = computed<[number, number]>(() =>
  wide.value ? [CARD_W / 2 + 16, 0] : [0, SHEET_PEEK / 2 + 24],
)
const mapPadding = computed<[number, number, number, number]>(() =>
  // поля постоянные: провайдер принимает их только при создании карты
  wide.value ? [96, 96, 96, 360] : [72, 56, SHEET_PEEK + 56, 40],
)

/* ---------- Список домов в панели фильтров ---------- */
const listOpen = ref(false)

/* ---------- Карточка / sheet ---------- */
const sheetOpen = ref(false)
const card = ref<HTMLElement | null>(null)
let opener: HTMLElement | null = null

watch(activeId, async (id, prev) => {
  if (id && !prev) opener = document.activeElement as HTMLElement | null
  if (!id) return
  await nextTick()
  card.value?.querySelector('.cim__card-scroll')?.scrollTo({ top: 0 })
})

function close() {
  m.select(null, 'list')
  sheetOpen.value = false
  if (opener?.isConnected) opener.focus({ preventScroll: true })
  opener = null
}

function pick(id: string) {
  m.select(id, 'list')
  listOpen.value = false
  if (!wide.value) sheetOpen.value = false
}

const gallery = computed(() => (active.value ? (active.value.gallery.length ? active.value.gallery : [active.value.coverImage]) : []))
const review = computed(() => active.value?.reviews[0] ?? null)
const moreReviews = computed(() => Math.max(0, (active.value?.reviews.length ?? 0) - 1))

/* ---------- Подробнее ---------- */
const drawer = ref(false)

/* ---------- Появление ---------- */
const root = ref<HTMLElement | null>(null)
const { armed, inView } = useInView(root, { rootMargin: '0px 0px -10% 0px' })
</script>

<template>
  <section
    ref="root"
    class="cim"
    :class="{ 'is-armed': armed, 'is-in': inView, 'has-card': !!active }"
    :aria-labelledby="`${uid}-title`"
  >
    <header class="cim__head">
      <p class="cim__eyebrow">{{ HEAD.eyebrow }}</p>
      <h2 :id="`${uid}-title`" class="cim__title">{{ HEAD.title }}</h2>
      <p class="cim__lead">{{ HEAD.lead }}</p>
      <p v-if="m.isDemo.value" class="cim__demo">{{ COPY.demo }}</p>
    </header>

    <!-- мобильные: фильтры над картой -->
    <div v-if="!wide" class="cim__mfilters">
      <CompletedHouseFilters
        v-model:technology="technology"
        v-model:visit-only="visitOnly"
        :options="m.technologyOptions.value"
        :visit-count="m.visitCount.value"
        :visit-label="VISIT_LABEL"
        :counts="false"
      />
    </div>

    <div class="cim__stage">
      <CompletedHousesMap
        class="cim__map"
        :houses="filtered"
        :active-id="activeId"
        appearance="home"
        :previews="wide"
        :focus-offset="focusOffset"
        :padding="mapPadding"
        :provider="provider"
        :copyrights-position="wide ? undefined : 'top left'"
        @select="m.select($event, 'map')"
      />

      <!-- компактная панель фильтров -->
      <div v-if="wide" class="cim__filters">
        <p class="cim__filters-label">Фильтр</p>
        <CompletedHouseFilters
          v-model:technology="technology"
          v-model:visit-only="visitOnly"
          variant="stack"
          :options="m.technologyOptions.value"
          :visit-count="m.visitCount.value"
          :option-labels="FILTER_LABELS"
          :visit-label="VISIT_LABEL"
        />
        <div class="cim__list-box">
          <button
            type="button"
            class="cim__list-toggle"
            :aria-expanded="listOpen"
            :aria-controls="`${uid}-list`"
            @click="listOpen = !listOpen"
          >
            <span aria-live="polite">{{ m.announcement.value }}</span>
            <span aria-hidden="true">{{ listOpen ? '−' : 'Список +' }}</span>
          </button>
          <ul v-show="listOpen" :id="`${uid}-list`" class="cim__list">
            <li v-for="h in filtered" :key="h.id">
              <button type="button" class="cim__list-item" :aria-pressed="activeId === h.id" @click="pick(h.id)">
                <span>{{ h.publicLocationLabel }}</span>
                <span class="cim__list-meta">{{ technologyShortOf(h) }} · {{ formatHouseArea(h) }}</span>
              </button>
            </li>
          </ul>
        </div>
      </div>

      <div v-if="state !== 'ready'" class="cim__status">
        <CompletedHousesStatus :state="state" @retry="m.refresh()" @reset="m.resetFilters()" />
      </div>

      <!-- карточка объекта (desktop) / bottom sheet (мобильные) -->
      <Transition name="cim-card">
        <article
          v-if="!wide || active"
          ref="card"
          class="cim__card"
          :class="wide ? 'is-card' : ['is-sheet', { 'is-open': sheetOpen }]"
          :aria-labelledby="active ? `${uid}-house` : undefined"
          :aria-label="active ? undefined : 'Список домов'"
        >
          <!-- мобильные: ручка sheet и краткая сводка -->
          <button
            v-if="!wide"
            type="button"
            class="cim__peek"
            :aria-expanded="sheetOpen"
            :aria-controls="`${uid}-sheet`"
            @click="sheetOpen = !sheetOpen"
          >
            <span class="cim__handle" aria-hidden="true" />
            <span class="cim__peek-title">{{ active ? active.publicLocationLabel : m.announcement.value }}</span>
            <span class="cim__peek-meta">
              {{ active ? `${technologyShortOf(active)} · ${formatHouseArea(active)}` : 'Выберите дом на карте или в списке' }}
            </span>
            <span class="cim__peek-arrow" aria-hidden="true">{{ sheetOpen ? '↓' : '↑' }}</span>
          </button>

          <div :id="`${uid}-sheet`" class="cim__card-scroll">
            <template v-if="active">
              <button type="button" class="cim__close" @click="close">
                <span aria-hidden="true">×</span>
                <span class="doma-sr-only">{{ COPY.details.close }}</span>
              </button>

              <CompletedHouseGallery
                class="cim__gallery"
                :images="gallery"
                :label="`Фото: ${active.title}`"
                ratio="16 / 10"
                :thumbs="false"
                :sizes="wide ? '480px' : '100vw'"
              />

              <Transition name="cim-swap" mode="out-in">
                <div :key="active.id" class="cim__info">
                  <p class="cim__where">{{ active.publicLocationLabel }} · {{ active.region }}</p>
                  <h3 :id="`${uid}-house`" class="cim__name">{{ active.title }}</h3>
                  <ul class="cim__specs">
                    <li>{{ formatHouseArea(active) }}</li>
                    <li>{{ formatHouseFloors(active) }}</li>
                    <li>{{ technologyLabelOf(active) }}</li>
                    <li v-if="active.completionYear">{{ active.completionYear }}</li>
                  </ul>
                  <p class="cim__desc">{{ active.description }}</p>

                  <CompletedHouseReview v-if="review" class="cim__review" :review="review" />

                  <p class="cim__visit" :class="{ 'is-on': active.visitAvailable }">
                    <span class="cim__visit-dot" aria-hidden="true" />
                    {{ active.visitAvailable ? 'Доступен для просмотра' : COPY.visit.unavailable }}
                  </p>

                  <div class="cim__actions">
                    <button v-if="active.visitAvailable" type="button" class="cim__cta" @click="m.openVisit(active)">
                      {{ COPY.visit.cta }}
                    </button>
                    <button type="button" class="cim__more" @click="drawer = true">
                      Подробнее<template v-if="moreReviews"> и ещё {{ moreReviews }} отзыв{{ moreReviews === 1 ? '' : 'а' }}</template>
                    </button>
                  </div>
                  <p class="cim__privacy">{{ COPY.privacy }}</p>
                </div>
              </Transition>
            </template>

            <!-- мобильные без выбора: список -->
            <ul v-else class="cim__list cim__list--sheet">
              <li v-for="h in filtered" :key="h.id">
                <button type="button" class="cim__list-item" @click="pick(h.id)">
                  <span>{{ h.publicLocationLabel }}</span>
                  <span class="cim__list-meta">{{ technologyShortOf(h) }} · {{ formatHouseArea(h) }}</span>
                </button>
              </li>
            </ul>
          </div>
        </article>
      </Transition>
    </div>

    <CompletedHouseDrawer v-model:open="drawer" :label="active?.title ?? COPY.title" :side="wide ? 'right' : 'bottom'">
      <CompletedHouseDetails v-if="active" :house="active" gallery-sizes="(max-width: 600px) 100vw, 36rem" @visit="m.openVisit" />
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
.cim {
  --bg: #f3f1ec;
  --ink: #242824;
  --olive: #68725b;
  --muted: rgb(36 40 36 / 0.58);
  --hair: rgb(36 40 36 / 0.12);
  --surface: #fbfaf7;
  --card-w: 480px;
  --edge: clamp(0.5rem, 0.2rem + 1vw, 1.5rem);
  --shadow: 0 18px 50px rgb(36 40 36 / 0.14), 0 2px 6px rgb(36 40 36 / 0.06);

  padding-block: var(--doma-space-xl);
  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

/* ===== Шапка ===== */
.cim__head {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: var(--doma-space-sm) var(--doma-gutter);
  align-items: end;
  max-inline-size: var(--doma-max-width);
  margin: 0 auto var(--doma-space-md);
  padding-inline: var(--doma-gutter);
}

.cim__eyebrow {
  grid-column: 1 / -1;
  margin: 0;
  color: var(--olive);
  font-size: var(--doma-fs-xs);
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.cim__title {
  margin: 0;
  font-size: clamp(2.4rem, 1rem + 4.4vw, 7rem);
  font-weight: 700;
  line-height: 0.94;
  letter-spacing: -0.05em;
}

.cim__lead {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-md);
  line-height: 1.5;
}

.cim__demo {
  grid-column: 1 / -1;
  margin: 0;
  color: var(--olive);
  font-size: var(--doma-fs-xs);
}

/* ===== Сцена: карта почти во весь viewport ===== */
.cim__stage {
  position: relative;
  block-size: clamp(40.625rem, 30rem + 13vw, 50rem);
  max-inline-size: 2560px;
  margin-inline: var(--edge);
  overflow: hidden;
  border-radius: 20px;
  background: #ece9e1;
}

@media (min-width: 2608px) {
  .cim__stage {
    margin-inline: auto;
  }
}

.cim__map {
  position: absolute;
  inset: 0;
  --chmap-bg: #ece9e1;
  --chmap-controls-top: 16px;
  --chmap-controls-end: 16px;
}

.cim.has-card .cim__map {
  --chmap-controls-end: calc(var(--card-w) + 32px);
}

/* компактная панель фильтров */
.cim__filters {
  position: absolute;
  z-index: 6;
  inset-block-start: 16px;
  inset-inline-start: 16px;
  display: grid;
  gap: 0.5rem;
  inline-size: 17.5rem;
  max-block-size: calc(100% - 32px);
  padding: 0.75rem;
  overflow: auto;
  border-radius: 14px;
  background: var(--surface);
  box-shadow: var(--shadow);
  overscroll-behavior: contain;
}

.cim__filters :deep(.chf) {
  --chf-on-bg: var(--ink);
  --chf-accent: var(--olive);
  font-size: var(--doma-fs-sm);
}

.cim__filters-label {
  margin: 0;
  padding-inline: 0.75rem;
  color: var(--muted);
  font-size: var(--doma-fs-xs);
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.cim__list-box {
  border-block-start: 1px solid var(--hair);
}

.cim__list-toggle {
  display: flex;
  justify-content: space-between;
  inline-size: 100%;
  min-block-size: 40px;
  align-items: center;
  padding: 0 0.75rem;
  border: 0;
  background: transparent;
  color: var(--muted);
  font: 600 var(--doma-fs-xs) / 1 inherit;
  cursor: pointer;
}

.cim__list {
  max-block-size: 14rem;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}

.cim__list-item {
  display: grid;
  gap: 0.15rem;
  inline-size: 100%;
  padding: 0.55rem 0.75rem;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font: 600 var(--doma-fs-sm) / 1.25 inherit;
  text-align: start;
  cursor: pointer;
}

.cim__list-item:hover,
.cim__list-item[aria-pressed='true'] {
  background: rgb(36 40 36 / 0.05);
}

.cim__list-meta {
  color: var(--muted);
  font-size: var(--doma-fs-xs);
  font-weight: 500;
}

.cim__list-toggle:focus-visible,
.cim__list-item:focus-visible {
  outline: 2px solid var(--olive);
  outline-offset: -2px;
}

.cim__status {
  position: absolute;
  z-index: 6;
  inset-block-end: 3rem;
  inset-inline-start: 50%;
  translate: -50% 0;
  padding: 0 1.25rem;
  border-radius: 14px;
  background: var(--surface);
  box-shadow: var(--shadow);
}

/* ===== Карточка объекта ===== */
.cim__card {
  position: absolute;
  z-index: 7;
  display: flex;
  flex-direction: column;
  background: var(--surface);
  box-shadow: var(--shadow);
}

.cim__card.is-card {
  inset-block: 16px 2.75rem; /* нижняя полоса — атрибуция провайдера */
  inset-inline-end: 16px;
  inline-size: min(var(--card-w), 42%);
  border-radius: 16px;
}

.cim__card-scroll {
  position: relative;
  flex: 1;
  min-block-size: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
}

.cim__close {
  position: absolute;
  z-index: 2;
  inset-block-start: 10px;
  inset-inline-end: 10px;
  display: grid;
  place-items: center;
  inline-size: 40px;
  block-size: 40px;
  border: 0;
  border-radius: 50%;
  background: rgb(251 250 247 / 0.94);
  color: var(--ink);
  font-size: 1.5rem;
  line-height: 1;
  cursor: pointer;
  box-shadow: 0 2px 8px rgb(36 40 36 / 0.12);
}

.cim__close:focus-visible,
.cim__cta:focus-visible,
.cim__more:focus-visible,
.cim__peek:focus-visible {
  outline: 2px solid var(--olive);
  outline-offset: 2px;
}

.cim__gallery :deep(.chg__frame) {
  border-radius: 0;
}

.cim__info {
  display: grid;
  gap: 0.85rem;
  padding: 1.25rem clamp(1.1rem, 0.8rem + 0.8vw, 1.6rem) 1.5rem;
}

.cim__where {
  margin: 0;
  color: var(--olive);
  font-size: var(--doma-fs-xs);
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.cim__name {
  margin: 0;
  font-size: var(--doma-fs-lg);
  font-weight: 700;
  line-height: 1.08;
  letter-spacing: -0.03em;
}

.cim__specs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.cim__specs li {
  padding: 0.35rem 0.65rem;
  border-radius: 999px;
  background: #ece9e1;
  font-size: var(--doma-fs-xs);
  font-weight: 600;
}

.cim__desc {
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  color: var(--muted);
  font-size: var(--doma-fs-sm);
  line-height: 1.55;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
}

.cim__review {
  padding: 0.9rem 1rem;
  border-inline-start: 2px solid var(--olive);
  background: #f3f1ec;
}

.cim__review :deep(.chr__text p) {
  display: -webkit-box;
  overflow: hidden;
  font-size: var(--doma-fs-sm);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
  line-clamp: 4;
}

.cim__visit {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-sm);
  font-weight: 600;
}

.cim__visit.is-on {
  color: var(--olive);
}

.cim__visit-dot {
  inline-size: 0.55rem;
  block-size: 0.55rem;
  border-radius: 50%;
  background: currentColor;
}

.cim__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.cim__cta,
.cim__more {
  min-block-size: 46px;
  padding: 0 1.2rem;
  border-radius: 10px;
  font: 700 var(--doma-fs-sm) / 1 inherit;
  cursor: pointer;
}

.cim__cta {
  border: 0;
  background: var(--ink);
  color: var(--bg);
}

.cim__more {
  border: 1px solid var(--hair);
  background: transparent;
  color: var(--ink);
}

.cim__privacy {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-xs);
}

/* появление карточки: fade + translate */
.cim-card-enter-active,
.cim-card-leave-active {
  transition:
    opacity 0.35s ease,
    transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.cim-card-enter-from,
.cim-card-leave-to {
  opacity: 0;
  transform: translateX(24px);
}

/* смена объекта в карточке */
.cim-swap-enter-active,
.cim-swap-leave-active {
  transition:
    opacity 0.3s ease,
    transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.cim-swap-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.cim-swap-leave-to {
  opacity: 0;
}

/* ===== Появление секции ===== */
.cim.is-armed :is(.cim__head, .cim__stage) {
  opacity: 0;
  transform: translateY(1.5rem);
}

.cim.is-armed.is-in :is(.cim__head, .cim__stage) {
  opacity: 1;
  transform: none;
  transition:
    opacity 0.9s ease,
    transform 1.1s var(--doma-ease-out, ease);
}

.cim.is-armed.is-in .cim__stage {
  transition-delay: 0.15s;
}

/* ===== Мобильные: фильтры сверху, bottom sheet ===== */
.cim__mfilters {
  margin: 0 var(--doma-gutter) var(--doma-space-sm);
}

.cim__mfilters :deep(.chf) {
  --chf-on-bg: var(--ink);
  --chf-accent: var(--olive);
}

@media (max-width: 1023px) {
  .cim__head {
    grid-template-columns: 1fr;
  }

  .cim__stage {
    block-size: clamp(34rem, 84svh, 46rem);
    border-radius: 16px;
  }

  .cim__card.is-sheet {
    inset-inline: 0;
    inset-block-end: 0;
    block-size: 96px; /* SHEET_PEEK */
    border-radius: 18px 18px 0 0;
    transition: block-size 0.45s cubic-bezier(0.2, 0.8, 0.2, 1);
  }

  .cim__card.is-sheet.is-open {
    block-size: 80%;
  }

  /* свёрнутый sheet — только сводка; содержимое скрыто и от клавиатуры */
  .cim__card.is-sheet:not(.is-open) .cim__card-scroll {
    overflow: hidden;
    visibility: hidden;
    transition: visibility 0s 0.45s;
  }

  .cim__peek {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0.15rem 0.75rem;
    flex: none;
    padding: 1.1rem 1.1rem 0.9rem;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
  }

  .cim__handle {
    position: absolute;
    inset-block-start: 0.45rem;
    inset-inline-start: 50%;
    inline-size: 2.5rem;
    block-size: 4px;
    border-radius: 2px;
    background: rgb(36 40 36 / 0.2);
    translate: -50% 0;
  }

  .cim__peek-title {
    overflow: hidden;
    font-size: var(--doma-fs-md);
    font-weight: 700;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .cim__peek-meta {
    grid-column: 1;
    color: var(--muted);
    font-size: var(--doma-fs-xs);
  }

  .cim__peek-arrow {
    grid-column: 2;
    grid-row: 1 / 3;
    align-self: center;
    font-size: 1.1rem;
  }

  .cim__list--sheet {
    max-block-size: none;
    padding: 0 0.5rem 1rem;
  }

  .cim-card-enter-from,
  .cim-card-leave-to {
    transform: translateY(24px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .cim-card-enter-active,
  .cim-card-leave-active,
  .cim-swap-enter-active,
  .cim-swap-leave-active,
  .cim__card.is-sheet {
    transition: none;
  }

  .cim.is-armed :is(.cim__head, .cim__stage) {
    opacity: 1 !important;
    transform: none !important;
    transition: none !important;
  }
}
</style>
