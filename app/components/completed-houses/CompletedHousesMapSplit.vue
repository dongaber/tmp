<script setup lang="ts">
/**
 * Architectural Map — технический лист: слева пронумерованный индекс
 * объектов, справа карта в рамке с номерными марками, ниже — лист
 * выбранного объекта (галерея + характеристики).
 * Мобильные: карта → индекс; карточка объекта открывается снизу.
 */
import { computed, ref, useId } from 'vue'
import { COMPLETED_HOUSES_COPY as COPY, COMPLETED_HOUSES_VARIANT_COPY } from '~/data/completed-houses'
import {
  formatHouseArea,
  technologyShortOf,
  useCompletedHouses,
  useListSync,
  useWide,
} from '~/composables/completed-houses/useCompletedHouses'
import CompletedHousesMap from '~/components/completed-houses/CompletedHousesMap.vue'
import CompletedHouseFilters from '~/components/completed-houses/CompletedHouseFilters.vue'
import CompletedHouseDetails from '~/components/completed-houses/CompletedHouseDetails.vue'
import CompletedHouseDrawer from '~/components/completed-houses/CompletedHouseDrawer.vue'
import CompletedHouseVisitForm from '~/components/completed-houses/CompletedHouseVisitForm.vue'
import CompletedHousesStatus from '~/components/completed-houses/CompletedHousesStatus.vue'

const props = defineProps<{ demo?: boolean; simulate?: string; provider?: 'auto' | 'schematic' }>()
const V = COMPLETED_HOUSES_VARIANT_COPY.architectural
const uid = useId()

const m = useCompletedHouses({ demo: () => props.demo, simulate: () => props.simulate })
const { filtered, state, active, preferred, activeId, technology, visitOnly } = m
const wide = useWide()

const labels = computed(() => Object.fromEntries(m.houses.value.map((h) => [h.id, m.numberOf(h.id)])))
const shown = computed(() => active.value ?? preferred.value)

const list = ref<HTMLElement | null>(null)
useListSync(() => list.value, m)

const drawer = ref(false)
function pick(id: string, source: 'map' | 'list') {
  m.select(id, source)
  if (!wide.value) drawer.value = true
}
</script>

<template>
  <section class="cma" :aria-labelledby="`${uid}-title`">
    <div class="cma__inner">
      <header class="cma__head">
        <p class="cma__kicker">{{ V.kicker }}</p>
        <h2 :id="`${uid}-title`" class="cma__title">{{ V.title }}</h2>
        <p class="cma__lead">{{ COPY.lead }}</p>
        <p v-if="m.isDemo.value" class="cma__demo">{{ COPY.demo }}</p>
      </header>

      <div class="cma__bar">
        <CompletedHouseFilters
          v-model:technology="technology"
          v-model:visit-only="visitOnly"
          :options="m.technologyOptions.value"
          :visit-count="m.visitCount.value"
          variant="mono"
        />
        <p class="cma__count" aria-live="polite">{{ m.announcement.value }}</p>
      </div>

      <div class="cma__sheet">
        <!-- индекс -->
        <div class="cma__index">
          <p class="cma__label" aria-hidden="true">
            <span>№</span><span>Объект</span><span>м²</span>
          </p>
          <CompletedHousesStatus
            :state="state"
            @retry="m.refresh()"
            @reset="m.resetFilters()"
          />
          <ol v-if="filtered.length" ref="list" class="cma__list">
            <li v-for="h in filtered" :key="h.id" :data-house="h.id">
              <button
                type="button"
                class="cma__row"
                :class="{ 'is-active': activeId === h.id }"
                :aria-pressed="activeId === h.id"
                @click="pick(h.id, 'list')"
              >
                <span class="cma__num">{{ labels[h.id] }}</span>
                <span class="cma__name">
                  <span class="cma__locality">{{ h.locality }}</span>
                  <span class="cma__meta">
                    {{ technologyShortOf(h) }}<template v-if="h.completionYear">&nbsp;· {{ h.completionYear }}</template><span
                      v-if="h.visitAvailable"
                      class="cma__visit"
                    >&nbsp;· {{ COPY.visit.available }}</span>
                  </span>
                </span>
                <span class="cma__area">{{ h.area }}</span>
                <span class="doma-sr-only">{{ h.title }}, {{ formatHouseArea(h) }}</span>
              </button>
            </li>
          </ol>
        </div>

        <!-- карта -->
        <div class="cma__map">
          <span class="cma__corner cma__corner--tl" aria-hidden="true" />
          <span class="cma__corner cma__corner--br" aria-hidden="true" />
          <CompletedHousesMap
            :houses="filtered"
            :active-id="activeId"
            :labels="labels"
            appearance="index"
            :provider="provider"
            @select="pick($event, 'map')"
          />
        </div>
      </div>

      <!-- лист объекта (широкие экраны) -->
      <div v-if="wide && shown" class="cma__detail">
        <p class="cma__label cma__label--detail" aria-hidden="true">
          <span>Объект {{ labels[shown.id] }}</span><span>{{ shown.publicLocationLabel }}</span>
        </p>
        <CompletedHouseDetails
          :key="shown.id"
          class="cma__details"
          :house="shown"
          :title-id="`${uid}-house`"
          gallery-sizes="(max-width: 1023px) 100vw, 58vw"
          @visit="m.openVisit"
        />
      </div>
    </div>

    <CompletedHouseDrawer v-model:open="drawer" :label="active?.title ?? COPY.title" side="bottom">
      <CompletedHouseDetails v-if="active" :house="active" gallery-sizes="100vw" @visit="m.openVisit" />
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
.cma {
  --bg: #f3f2ef;
  --ink: #242824;
  --olive: #68725b;
  --muted: rgb(36 40 36 / 0.56);
  --hair: rgb(36 40 36 / 0.14);
  --mono: 'JetBrains Mono Variable', 'JetBrains Mono', var(--doma-font-mono);

  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.cma__inner {
  display: grid;
  gap: var(--doma-space-md);
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-xl) var(--doma-gutter);
}

.cma__head {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  column-gap: var(--doma-gutter);
  row-gap: var(--doma-space-sm);
  align-items: end;
}

.cma__kicker,
.cma__label,
.cma__count,
.cma__demo {
  margin: 0;
  font: 500 var(--doma-fs-xs) / 1.3 var(--mono);
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.cma__kicker {
  grid-column: 1 / -1;
  color: var(--olive);
}

.cma__title {
  margin: 0;
  font-size: clamp(2.3rem, 1rem + 4vw, 6.5rem);
  font-weight: 700;
  line-height: 0.95;
  letter-spacing: -0.05em;
}

.cma__lead {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-md);
  line-height: 1.5;
}

.cma__demo {
  grid-column: 1 / -1;
  justify-self: start;
  padding: 0.35rem 0.6rem;
  border: 1px dashed var(--olive);
  color: var(--olive);
}

.cma__bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1.5rem;
  padding-block: 0.75rem;
  border-block: 1px solid var(--ink);
}

.cma__count {
  color: var(--muted);
}

/* ===== Лист: индекс + карта ===== */
.cma__sheet {
  display: grid;
  grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
  gap: var(--doma-gutter);
  block-size: clamp(30rem, 20rem + 22vw, 54rem);
}

.cma__index {
  display: flex;
  flex-direction: column;
  min-block-size: 0;
}

.cma__label {
  display: grid;
  grid-template-columns: 2.75rem minmax(0, 1fr) auto;
  gap: 0.75rem;
  padding-block-end: 0.6rem;
  border-block-end: 1px solid var(--hair);
  color: var(--muted);
}

.cma__list {
  flex: 1;
  min-block-size: 0;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
  scrollbar-width: thin;
}

.cma__row {
  display: grid;
  grid-template-columns: 2.75rem minmax(0, 1fr) auto;
  align-items: baseline;
  gap: 0.75rem;
  inline-size: 100%;
  padding: 0.85rem 0.25rem 0.85rem 0;
  border: 0;
  border-block-end: 1px solid var(--hair);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
  transition: background-color 0.2s ease;
}

.cma__row:hover {
  background: rgb(36 40 36 / 0.035);
}

.cma__row.is-active {
  background: var(--ink);
  color: var(--bg);
}

.cma__row:focus-visible {
  outline: 2px solid var(--olive);
  outline-offset: -2px;
}

.cma__num,
.cma__area {
  font: 600 var(--doma-fs-xs) / 1 var(--mono);
  padding-inline-start: 0.4rem;
}

.cma__area {
  font-size: var(--doma-fs-sm);
}

.cma__name {
  display: grid;
  gap: 0.25rem;
  min-inline-size: 0;
}

.cma__locality {
  font-size: var(--doma-fs-md);
  font-weight: 700;
  letter-spacing: -0.02em;
}

.cma__meta {
  color: var(--muted);
  font: 500 var(--doma-fs-xs) / 1.3 var(--mono);
}

.cma__row.is-active .cma__meta {
  color: rgb(243 242 239 / 0.7);
}

.cma__visit {
  color: var(--olive);
}

.cma__row.is-active .cma__visit {
  color: #c9d1bb;
}

.cma__map {
  position: relative;
  min-inline-size: 0;
  border: 1px solid var(--hair);
}

.cma__corner {
  position: absolute;
  z-index: 5;
  inline-size: 14px;
  block-size: 14px;
  border: 0 solid var(--ink);
  pointer-events: none;
}

.cma__corner--tl {
  inset: -1px auto auto -1px;
  border-width: 2px 0 0 2px;
}

.cma__corner--br {
  inset: auto -1px -1px auto;
  border-width: 0 2px 2px 0;
}

/* ===== Лист объекта ===== */
.cma__detail {
  display: grid;
  gap: var(--doma-space-sm);
  padding-block-start: var(--doma-space-md);
}

.cma__label--detail {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  border-block-end-color: var(--ink);
}

.cma__details {
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  column-gap: var(--doma-gutter);
  align-items: start;
  --chd-radius: 2px;
  --chd-cta-radius: 2px;
}

/* ===== Планшет и мобильные ===== */
@media (max-width: 1023px) {
  .cma__head {
    grid-template-columns: 1fr;
  }

  .cma__sheet {
    grid-template-columns: 1fr;
    block-size: auto;
  }

  .cma__map {
    order: -1;
    aspect-ratio: 4 / 5;
    max-block-size: 75svh;
    inline-size: 100%;
  }

  .cma__list {
    overflow: visible;
  }
}

@media (min-width: 680px) and (max-width: 1023px) {
  .cma__map {
    aspect-ratio: 4 / 3;
  }
}
</style>
