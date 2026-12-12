<script setup lang="ts">
/**
 * Map & Collection — коллекция карточек с фотографиями и компактная
 * карта рядом (sticky на широких экранах: карта остаётся в поле зрения,
 * пока листается коллекция; секция при этом не закрепляется).
 * Наведение на карточку подсвечивает маркер, клик открывает панель объекта.
 * Мобильные: переключатель «Коллекция / Карта».
 */
import { computed, ref, useId } from 'vue'
import { COMPLETED_HOUSES_COPY as COPY, COMPLETED_HOUSES_VARIANT_COPY } from '~/data/completed-houses'
import {
  formatHouseArea,
  formatHouseFloors,
  technologyShortOf,
  useCompletedHouses,
  useWide,
} from '~/composables/completed-houses/useCompletedHouses'
import ProjectPicture from '~/components/projects/ProjectPicture.vue'
import CompletedHousesMap from '~/components/completed-houses/CompletedHousesMap.vue'
import CompletedHouseFilters from '~/components/completed-houses/CompletedHouseFilters.vue'
import CompletedHouseDetails from '~/components/completed-houses/CompletedHouseDetails.vue'
import CompletedHouseDrawer from '~/components/completed-houses/CompletedHouseDrawer.vue'
import CompletedHouseVisitForm from '~/components/completed-houses/CompletedHouseVisitForm.vue'
import CompletedHousesStatus from '~/components/completed-houses/CompletedHousesStatus.vue'

const props = defineProps<{ demo?: boolean; simulate?: string; provider?: 'auto' | 'schematic' }>()
const V = COMPLETED_HOUSES_VARIANT_COPY.collection
const uid = useId()

const m = useCompletedHouses({ demo: () => props.demo, simulate: () => props.simulate })
const { filtered, state, active, activeId, technology, visitOnly } = m
const wide = useWide()

/** Подсветка маркера при наведении (без перелёта карты). */
const hovered = ref<string | null>(null)

const view = ref<'collection' | 'map'>('collection')
const drawer = ref(false)

function open(id: string) {
  m.select(id, 'list')
  drawer.value = true
}

function onMarker(id: string) {
  m.select(id, 'map')
  drawer.value = true
}

const showGrid = computed(() => wide.value || view.value === 'collection')
const showMap = computed(() => wide.value || view.value === 'map')
</script>

<template>
  <section class="ccol" :aria-labelledby="`${uid}-title`">
    <div class="ccol__inner">
      <header class="ccol__head">
        <div>
          <p class="ccol__kicker">{{ V.kicker }}</p>
          <h2 :id="`${uid}-title`" class="ccol__title">{{ V.title }}</h2>
        </div>
        <p class="ccol__lead">{{ COPY.lead }}</p>
        <p v-if="m.isDemo.value" class="ccol__demo">{{ COPY.demo }}</p>
      </header>

      <div class="ccol__bar">
        <CompletedHouseFilters
          v-model:technology="technology"
          v-model:visit-only="visitOnly"
          :options="m.technologyOptions.value"
          :visit-count="m.visitCount.value"
        />
        <div v-if="!wide" class="ccol__views" role="group" aria-label="Вид">
          <button type="button" :aria-pressed="view === 'collection'" @click="view = 'collection'">Коллекция</button>
          <button type="button" :aria-pressed="view === 'map'" @click="view = 'map'">Карта</button>
        </div>
        <p class="ccol__count" aria-live="polite">{{ m.announcement.value }}</p>
      </div>

      <div class="ccol__layout">
        <div v-show="showGrid" class="ccol__grid-wrap">
          <CompletedHousesStatus :state="state" @retry="m.refresh()" @reset="m.resetFilters()" />
          <ul v-if="filtered.length" class="ccol__grid">
            <li v-for="h in filtered" :key="h.id" :data-house="h.id">
              <article
                class="ccol__card"
                :class="{ 'is-active': activeId === h.id, 'is-hover': hovered === h.id }"
                @mouseenter="hovered = h.id"
                @mouseleave="hovered = null"
              >
                <div class="ccol__photo">
                  <ProjectPicture
                    :image="h.coverImage"
                    sizes="(max-width: 679px) 100vw, (max-width: 1023px) 50vw, 30vw"
                    :fit="h.coverImage.cutout ? 'contain' : 'cover'"
                  />
                  <span v-if="h.visitAvailable" class="ccol__badge">{{ COPY.visit.available }}</span>
                </div>
                <div class="ccol__body">
                  <p class="ccol__where">{{ h.locality }}</p>
                  <h3 class="ccol__name">
                    <button type="button" class="ccol__open" @click="open(h.id)">{{ h.title }}</button>
                  </h3>
                  <p class="ccol__meta">
                    {{ technologyShortOf(h) }} · {{ formatHouseArea(h) }} · {{ formatHouseFloors(h) }}<template v-if="h.completionYear"> · {{ h.completionYear }}</template>
                  </p>
                </div>
              </article>
            </li>
          </ul>
        </div>

        <div v-show="showMap" class="ccol__aside">
          <div class="ccol__map">
            <CompletedHousesMap
              :houses="filtered"
              :active-id="activeId"
              :hover-id="hovered"
              appearance="pin"
              :provider="provider"
              @select="onMarker"
            />
          </div>
          <p class="ccol__privacy">{{ COPY.privacy }}</p>
        </div>
      </div>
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
.ccol {
  --bg: #f5f3ee;
  --ink: #161717;
  --muted: rgb(22 23 23 / 0.56);
  --hair: rgb(22 23 23 / 0.12);
  --card: #ecebe5;
  --accent: #4f5a3f;

  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.ccol__inner {
  display: grid;
  gap: var(--doma-space-md);
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-xl) var(--doma-gutter);
}

.ccol__head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 28rem);
  gap: var(--doma-space-sm) var(--doma-gutter);
  align-items: end;
}

.ccol__kicker {
  margin: 0 0 var(--doma-space-sm);
  color: var(--accent);
  font-size: var(--doma-fs-xs);
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.ccol__title {
  margin: 0;
  font-size: clamp(2.3rem, 1rem + 4vw, 6.25rem);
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
  color: var(--accent);
  font-size: var(--doma-fs-xs);
}

.ccol__bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem 1.5rem;
}

.ccol__count {
  margin: 0 0 0 auto;
  color: var(--muted);
  font-size: var(--doma-fs-xs);
}

.ccol__views {
  display: inline-flex;
  padding: 3px;
  border-radius: 999px;
  background: var(--card);
}

.ccol__views button {
  min-block-size: 38px;
  padding: 0 1rem;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font: 600 var(--doma-fs-sm) / 1 inherit;
  cursor: pointer;
}

.ccol__views button[aria-pressed='true'] {
  background: var(--ink);
  color: var(--bg);
}

.ccol__views button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.ccol__layout {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: var(--doma-gutter);
  align-items: start;
}

.ccol__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--doma-space-md) var(--doma-gutter);
  margin: 0;
  padding: 0;
  list-style: none;
}

.ccol__card {
  position: relative;
  display: grid;
  gap: 0.85rem;
}

.ccol__photo {
  position: relative;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border-radius: 8px;
  background: var(--card);
}

.ccol__photo :deep(.pp) {
  position: absolute;
  inset: 0;
  transition: transform 0.8s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.ccol__card:hover .ccol__photo :deep(.pp) {
  transform: scale(1.03);
}

.ccol__card.is-active .ccol__photo {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
}

.ccol__badge {
  position: absolute;
  inset-block-start: 0.75rem;
  inset-inline-start: 0.75rem;
  padding: 0.35rem 0.6rem;
  border-radius: 999px;
  background: var(--bg);
  color: var(--accent);
  font-size: var(--doma-fs-xs);
  font-weight: 700;
}

.ccol__body {
  display: grid;
  gap: 0.3rem;
}

.ccol__where {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.ccol__name {
  margin: 0;
  font-size: var(--doma-fs-md);
  font-weight: 700;
  letter-spacing: -0.02em;
}

/* вся карточка кликабельна через растянутую кнопку */
.ccol__open {
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
}

.ccol__open::after {
  content: '';
  position: absolute;
  inset: 0;
}

.ccol__open:focus-visible {
  outline: none;
}

.ccol__card:has(.ccol__open:focus-visible) {
  outline: 2px solid var(--accent);
  outline-offset: 4px;
  border-radius: 8px;
}

.ccol__meta {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-sm);
}

.ccol__aside {
  position: sticky;
  inset-block-start: 1.5rem;
  display: grid;
  gap: 0.6rem;
}

.ccol__map {
  block-size: min(82svh, 52rem);
  overflow: hidden;
  border-radius: 8px;
}

.ccol__privacy {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-xs);
}

@media (max-width: 1023px) {
  .ccol__head {
    grid-template-columns: 1fr;
  }

  .ccol__layout {
    grid-template-columns: 1fr;
  }

  .ccol__aside {
    position: static;
  }

  .ccol__map {
    block-size: clamp(26rem, 70svh, 40rem);
  }

  .ccol__count {
    inline-size: 100%;
    margin: 0;
  }
}

@media (max-width: 599px) {
  .ccol__grid {
    grid-template-columns: 1fr;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ccol__photo :deep(.pp) {
    transition: none;
  }
}
</style>
