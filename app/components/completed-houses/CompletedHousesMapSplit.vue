<script setup lang="ts">
/**
 * Architectural Map — «Наши дома уже живут».
 *
 * Двухколоночная сетка: слева интерактивная карта (~65%, 600–700px),
 * справа панель выбранного объекта (~35%). Пока ничего не выбрано —
 * приглашение выбрать дом и короткий список (доступ с клавиатуры).
 * При выборе: галерея с crossfade, плавная смена информации, отзыв
 * (только опубликованный с согласия), возможность посещения и запись.
 *
 * Маркеры — минималистичные дома (оливковый / активный графитовый),
 * кластеры, масштаб и «вернуть исходный охват» — общий CompletedHousesMap.
 * Точные адреса не публикуются: только согласованные приблизительные точки.
 * Мобильные: карта сверху, панель снизу.
 */
import { computed, ref, useId } from 'vue'
import { COMPLETED_HOUSES_COPY as COPY, COMPLETED_HOUSES_VARIANT_COPY } from '~/data/completed-houses'
import {
  formatHouseArea,
  technologyShortOf,
  useCompletedHouses,
} from '~/composables/completed-houses/useCompletedHouses'
import { useInView } from '~/composables/advantages/useInView'
import CompletedHousesMap from '~/components/completed-houses/CompletedHousesMap.vue'
import CompletedHouseFilters from '~/components/completed-houses/CompletedHouseFilters.vue'
import CompletedHouseGallery from '~/components/completed-houses/CompletedHouseGallery.vue'
import CompletedHouseDetails from '~/components/completed-houses/CompletedHouseDetails.vue'
import CompletedHouseVisitForm from '~/components/completed-houses/CompletedHouseVisitForm.vue'
import CompletedHousesStatus from '~/components/completed-houses/CompletedHousesStatus.vue'

const props = defineProps<{ demo?: boolean; simulate?: string; provider?: 'auto' | 'schematic' }>()
const V = COMPLETED_HOUSES_VARIANT_COPY.architectural
const uid = useId()

const m = useCompletedHouses({ demo: () => props.demo, simulate: () => props.simulate })
const { filtered, state, active, activeId, technology, visitOnly } = m

const panelTitleId = `${uid}-house`
const panel = ref<HTMLElement | null>(null)

/** После «Все дома» фокус — на пункт списка этого дома (когда список появится). */
let returnFocusTo: string | null = null
function back() {
  returnFocusTo = activeId.value
  m.select(null, 'list')
}
function onPanelEnter() {
  if (!returnFocusTo || activeId.value) return
  panel.value?.querySelector<HTMLElement>(`[data-house="${CSS.escape(returnFocusTo)}"] button`)?.focus()
  returnFocusTo = null
}

const gallery = computed(() => (active.value ? (active.value.gallery.length ? active.value.gallery : [active.value.coverImage]) : []))

const root = ref<HTMLElement | null>(null)
const { armed, inView } = useInView(root, { rootMargin: '0px 0px -15% 0px' })
</script>

<template>
  <section ref="root" class="cms" :class="{ 'is-armed': armed, 'is-in': inView }" :aria-labelledby="`${uid}-title`">
    <div class="cms__inner">
      <header class="cms__head">
        <p class="cms__eyebrow">{{ V.kicker }}</p>
        <h2 :id="`${uid}-title`" class="cms__title">{{ V.title }}</h2>
        <p class="cms__lead">{{ V.lead }}</p>
        <p v-if="m.isDemo.value" class="cms__demo">{{ COPY.demo }}</p>
      </header>

      <div class="cms__bar">
        <CompletedHouseFilters
          v-model:technology="technology"
          v-model:visit-only="visitOnly"
          class="cms__filters"
          :options="m.technologyOptions.value"
          :visit-count="m.visitCount.value"
        />
        <p class="cms__count" aria-live="polite">{{ m.announcement.value }}</p>
      </div>

      <div class="cms__grid">
        <!-- карта -->
        <div class="cms__map">
          <CompletedHousesMap
            :houses="filtered"
            :active-id="activeId"
            appearance="home"
            :padding="72"
            :provider="provider"
            @select="m.select($event, 'map')"
          />
        </div>

        <!-- панель объекта -->
        <aside ref="panel" class="cms__panel" :aria-label="active ? active.title : 'Выбор дома'">
          <CompletedHousesStatus
            v-if="state !== 'ready'"
            :state="state"
            @retry="m.refresh()"
            @reset="m.resetFilters()"
          />

          <Transition v-else name="cms-swap" mode="out-in" @after-enter="onPanelEnter">
            <!-- приглашение -->
            <div v-if="!active" key="invite" class="cms__invite">
              <svg class="cms__invite-mark" viewBox="0 0 32 32" aria-hidden="true">
                <path d="M16 3 29 13.5V29H3V13.5Z" />
                <path d="M13 29v-7.5h6V29" />
              </svg>
              <h3 class="cms__invite-title">Выберите дом на карте</h3>
              <p class="cms__invite-text">
                Нажмите на маркер, чтобы увидеть фотографии, характеристики и отзывы владельцев. {{ COPY.precision.approximate }}.
              </p>
              <p class="cms__invite-label">Или выберите из списка</p>
              <ul class="cms__list">
                <li v-for="h in filtered" :key="h.id" :data-house="h.id">
                  <button type="button" class="cms__item" @click="m.select(h.id, 'list')">
                    <span class="cms__item-name">{{ h.publicLocationLabel }}</span>
                    <span class="cms__item-meta">
                      {{ technologyShortOf(h) }} · {{ formatHouseArea(h) }}
                    </span>
                    <span v-if="h.visitAvailable" class="cms__item-visit" :title="COPY.visit.available">
                      <span class="doma-sr-only">{{ COPY.visit.available }}</span>
                    </span>
                    <span class="doma-sr-only">— {{ h.title }}</span>
                  </button>
                </li>
              </ul>
              <p v-if="m.visitCount.value" class="cms__legend">
                <span class="cms__item-visit" aria-hidden="true" /> {{ COPY.visit.available }}
              </p>
            </div>

            <!-- выбранный дом -->
            <div v-else key="house" class="cms__house">
              <button type="button" class="cms__back" @click="back">
                <span aria-hidden="true">←</span> Все дома
              </button>
              <CompletedHouseGallery
                class="cms__gallery"
                :images="gallery"
                :label="`Фото: ${active.title}`"
                ratio="4 / 3"
                sizes="(max-width: 1023px) 100vw, 34vw"
              />
              <Transition name="cms-swap" mode="out-in">
                <CompletedHouseDetails
                  :key="active.id"
                  class="cms__details"
                  :house="active"
                  :gallery="false"
                  :title-id="panelTitleId"
                  reviews="first"
                  @visit="m.openVisit"
                />
              </Transition>
            </div>
          </Transition>
        </aside>
      </div>
    </div>

    <CompletedHouseVisitForm
      v-model:open="m.visitOpen.value"
      :house="m.visitHouse.value"
      :houses="m.houses.value"
      :demo="m.isDemo.value"
    />
  </section>
</template>

<style scoped>
.cms {
  --bg: #f5f3ee;
  --ink: #242824;
  --olive: #68725b;
  --muted: rgb(36 40 36 / 0.58);
  --hair: rgb(36 40 36 / 0.14);
  --panel: #fbfaf7;
  --radius: 12px;

  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.cms__inner {
  display: grid;
  gap: var(--doma-space-md);
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-xl) var(--doma-gutter);
}

/* ===== Шапка ===== */
.cms__head {
  display: grid;
  grid-template-columns: minmax(0, 13fr) minmax(0, 7fr);
  gap: var(--doma-space-sm) var(--doma-gutter);
  align-items: end;
}

.cms__eyebrow {
  grid-column: 1 / -1;
  margin: 0;
  color: var(--olive);
  font-size: var(--doma-fs-xs);
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.cms__title {
  margin: 0;
  font-size: clamp(2.4rem, 1rem + 4.4vw, 7rem);
  font-weight: 700;
  line-height: 0.94;
  letter-spacing: -0.05em;
}

.cms__lead {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-md);
  line-height: 1.5;
}

.cms__demo {
  grid-column: 1 / -1;
  margin: 0;
  color: var(--olive);
  font-size: var(--doma-fs-xs);
}

.cms__bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1.5rem;
  padding-block: var(--doma-space-sm);
  border-block: 1px solid var(--hair);
}

.cms__filters {
  --chf-on-bg: var(--ink);
  --chf-accent: var(--olive);
}

.cms__count {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-xs);
}

/* ===== Сетка 65 / 35 ===== */
.cms__grid {
  display: grid;
  grid-template-columns: minmax(0, 13fr) minmax(0, 7fr);
  gap: var(--doma-gutter);
  align-items: start;
}

.cms__map {
  /* карта остаётся в поле зрения, пока читается панель (секция не закрепляется) */
  position: sticky;
  inset-block-start: 1.5rem;
  block-size: clamp(37.5rem, 30rem + 9vw, 43.75rem);
  overflow: hidden;
  border: 1px solid var(--hair);
  border-radius: var(--radius);
}

.cms__map :deep(.chmap) {
  --chmap-bg: #ece9e1;
}

.cms__panel {
  display: grid;
  min-inline-size: 0;
  min-block-size: clamp(37.5rem, 30rem + 9vw, 43.75rem);
  padding: clamp(1.25rem, 0.8rem + 1vw, 2rem);
  border: 1px solid var(--hair);
  border-radius: var(--radius);
  background: var(--panel);
}

/* приглашение */
.cms__invite {
  display: grid;
  align-content: start;
  gap: 0.9rem;
}

.cms__invite-mark {
  inline-size: 2.5rem;
  block-size: 2.5rem;
  fill: none;
  stroke: var(--olive);
  stroke-width: 1.4;
  stroke-linejoin: round;
}

.cms__invite-title {
  margin: 0;
  font-size: var(--doma-fs-lg);
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.03em;
}

.cms__invite-text {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-sm);
  line-height: 1.55;
}

.cms__invite-label {
  margin: var(--doma-space-sm) 0 0;
  color: var(--muted);
  font-size: var(--doma-fs-xs);
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.cms__list {
  margin: 0;
  padding: 0;
  list-style: none;
  border-block-start: 1px solid var(--hair);
}

.cms__item {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  align-items: center;
  gap: 0.75rem;
  inline-size: 100%;
  min-block-size: 48px;
  padding: 0.55rem 0.25rem;
  border: 0;
  border-block-end: 1px solid var(--hair);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
  transition: color 0.2s ease, padding 0.3s ease;
}

.cms__item:hover {
  padding-inline-start: 0.6rem;
  color: var(--olive);
}

.cms__item:focus-visible {
  outline: 2px solid var(--olive);
  outline-offset: -2px;
}

.cms__item-name {
  overflow: hidden;
  font-size: var(--doma-fs-sm);
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cms__item-meta {
  color: var(--muted);
  font-size: var(--doma-fs-xs);
  white-space: nowrap;
}

.cms__item-visit {
  inline-size: 0.5rem;
  block-size: 0.5rem;
  border-radius: 50%;
  background: var(--olive);
}

.cms__legend {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-xs);
}

/* выбранный дом */
.cms__house {
  display: grid;
  align-content: start;
  gap: 1rem;
  min-inline-size: 0;
}

.cms__back {
  justify-self: start;
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-block-size: 40px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--muted);
  font: 600 var(--doma-fs-sm) / 1 inherit;
  cursor: pointer;
}

.cms__back:hover {
  color: var(--ink);
}

.cms__back:focus-visible {
  outline: 2px solid var(--olive);
  outline-offset: 2px;
}

.cms__gallery {
  border-radius: 8px;
}

.cms__gallery :deep(.chg__frame) {
  border-radius: 8px;
}

.cms__details {
  --chd-fg: var(--ink);
  --chd-cta-bg: var(--ink);
  --chd-cta-radius: 8px;
}

/* плавная смена панели */
.cms-swap-enter-active,
.cms-swap-leave-active {
  transition:
    opacity 0.35s ease,
    transform 0.45s var(--doma-ease-out, ease);
}

.cms-swap-enter-from {
  opacity: 0;
  transform: translateY(10px);
}

.cms-swap-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

/* ===== Появление секции ===== */
.cms.is-armed :is(.cms__head, .cms__bar, .cms__map, .cms__panel) {
  opacity: 0;
  transform: translateY(1.25rem);
}

.cms.is-armed.is-in :is(.cms__head, .cms__bar, .cms__map, .cms__panel) {
  opacity: 1;
  transform: none;
  transition:
    opacity 0.9s ease,
    transform 1s var(--doma-ease-out, ease);
}

.cms.is-armed.is-in .cms__bar {
  transition-delay: 0.1s;
}

.cms.is-armed.is-in .cms__map {
  transition-delay: 0.2s;
}

.cms.is-armed.is-in .cms__panel {
  transition-delay: 0.32s;
}

/* ===== Планшет и мобильные: карта сверху, панель снизу ===== */
@media (max-width: 1023px) {
  .cms__head,
  .cms__grid {
    grid-template-columns: 1fr;
  }

  .cms__map {
    position: relative;
    inset-block-start: auto;
    block-size: clamp(22rem, 68svh, 34rem);
  }

  .cms__panel {
    min-block-size: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cms-swap-enter-active,
  .cms-swap-leave-active,
  .cms__item {
    transition: none;
  }

  .cms.is-armed :is(.cms__head, .cms__bar, .cms__map, .cms__panel) {
    opacity: 1 !important;
    transform: none !important;
    transition: none !important;
  }
}
</style>
