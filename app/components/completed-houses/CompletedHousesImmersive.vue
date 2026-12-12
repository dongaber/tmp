<script setup lang="ts">
/**
 * Immersive Map — карта во всю ширину на тёмной подложке. Заголовок и
 * фильтры — панель поверх карты, внизу — горизонтальная лента карточек,
 * синхронная с маркерами. Карточка открывает тёмную боковую панель объекта.
 * Высота сцены фиксирована (clamp) — без сдвига вёрстки; нижняя полоса
 * оставлена свободной под атрибуцию провайдера.
 * Мобильные: панель над картой, лента остаётся поверх нижнего края.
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
import ProjectPicture from '~/components/projects/ProjectPicture.vue'
import CompletedHousesMap from '~/components/completed-houses/CompletedHousesMap.vue'
import CompletedHouseFilters from '~/components/completed-houses/CompletedHouseFilters.vue'
import CompletedHouseDetails from '~/components/completed-houses/CompletedHouseDetails.vue'
import CompletedHouseDrawer from '~/components/completed-houses/CompletedHouseDrawer.vue'
import CompletedHouseVisitForm from '~/components/completed-houses/CompletedHouseVisitForm.vue'
import CompletedHousesStatus from '~/components/completed-houses/CompletedHousesStatus.vue'

const props = defineProps<{ demo?: boolean; simulate?: string; provider?: 'auto' | 'schematic' }>()
const V = COMPLETED_HOUSES_VARIANT_COPY.immersive
const uid = useId()

const m = useCompletedHouses({ demo: () => props.demo, simulate: () => props.simulate })
const { filtered, state, active, activeId, technology, visitOnly } = m

const wide = useWide()
const labels = computed(() => Object.fromEntries(m.houses.value.map((h) => [h.id, m.numberOf(h.id)])))

const rail = ref<HTMLElement | null>(null)
useListSync(() => rail.value, m)

const drawer = ref(false)
function openCard(id: string) {
  m.select(id, 'list')
  drawer.value = true
}
</script>

<template>
  <section class="cim" :aria-labelledby="`${uid}-title`">
    <div class="cim__stage">
      <div class="cim__map">
        <CompletedHousesMap
          :houses="filtered"
          :active-id="activeId"
          :labels="labels"
          tone="dark"
          appearance="glow"
          :padding="wide ? [96, 96, 220, 640] : [56, 40, 190, 40]"
          :provider="provider"
          @select="m.select($event, 'map')"
        />
      </div>

      <div class="cim__panel">
        <p class="cim__kicker">{{ V.kicker }}</p>
        <h2 :id="`${uid}-title`" class="cim__title">{{ V.title }}</h2>
        <p class="cim__lead">{{ COPY.lead }}</p>
        <p v-if="m.isDemo.value" class="cim__demo">{{ COPY.demo }}</p>
        <CompletedHouseFilters
          v-model:technology="technology"
          v-model:visit-only="visitOnly"
          class="cim__filters"
          :options="m.technologyOptions.value"
          :visit-count="m.visitCount.value"
          tone="dark"
        />
        <p class="doma-sr-only" aria-live="polite">{{ m.announcement.value }}</p>
      </div>

      <div v-if="state !== 'ready'" class="cim__status">
        <CompletedHousesStatus :state="state" tone="dark" @retry="m.refresh()" @reset="m.resetFilters()" />
      </div>

      <div v-else class="cim__rail-wrap">
        <ul ref="rail" class="cim__rail" :aria-label="`${V.title}: список`">
          <li v-for="h in filtered" :key="h.id" class="cim__item" :data-house="h.id">
            <button
              type="button"
              class="cim__card"
              :class="{ 'is-active': activeId === h.id }"
              :aria-pressed="activeId === h.id"
              @click="openCard(h.id)"
            >
              <span class="cim__thumb">
                <ProjectPicture :image="h.coverImage" sizes="160px" :fit="h.coverImage.cutout ? 'contain' : 'cover'" decorative />
              </span>
              <span class="cim__info">
                <span class="cim__num" aria-hidden="true">{{ labels[h.id] }}</span>
                <span class="cim__locality">{{ h.locality }}</span>
                <span class="cim__meta">{{ technologyShortOf(h) }} · {{ formatHouseArea(h) }}</span>
                <span v-if="h.visitAvailable" class="cim__visit">{{ COPY.visit.available }}</span>
                <span class="doma-sr-only">{{ h.title }}. {{ COPY.details.open }}</span>
              </span>
            </button>
          </li>
        </ul>
      </div>
    </div>

    <CompletedHouseDrawer v-model:open="drawer" :label="active?.title ?? COPY.title" tone="dark">
      <CompletedHouseDetails v-if="active" :house="active" tone="dark" gallery-sizes="(max-width: 600px) 100vw, 36rem" @visit="m.openVisit" />
    </CompletedHouseDrawer>

    <CompletedHouseVisitForm
      v-model:open="m.visitOpen.value"
      :house="m.visitHouse.value"
      :houses="m.houses.value"
      :demo="m.isDemo.value"
      tone="dark"
    />
  </section>
</template>

<style scoped>
.cim {
  --bg: #1f251d;
  --panel: #262d23;
  --ink: #f5f3ee;
  --muted: rgb(245 243 238 / 0.64);
  --hair: rgb(245 243 238 / 0.16);
  --wood: #c9a77c;

  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.cim__stage {
  position: relative;
  block-size: clamp(40rem, 30rem + 26vw, 68rem);
  max-inline-size: 2560px;
  margin-inline: auto;
}

.cim__map {
  position: absolute;
  inset: 0;
}

.cim__panel {
  position: absolute;
  z-index: 5;
  inset-block-start: var(--doma-gutter);
  inset-inline-start: var(--doma-gutter);
  display: grid;
  gap: 0.9rem;
  inline-size: min(32rem, calc(100% - 2 * var(--doma-gutter) - 4rem));
  padding: clamp(1.25rem, 0.8rem + 1.2vw, 2.25rem);
  border-radius: 6px;
  background: var(--panel);
  box-shadow: 0 20px 60px rgb(0 0 0 / 0.35);
}

.cim__kicker {
  margin: 0;
  color: var(--wood);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.cim__title {
  margin: 0;
  font-size: clamp(2rem, 1rem + 2.6vw, 4.5rem);
  font-weight: 600;
  line-height: 0.98;
  letter-spacing: -0.045em;
}

.cim__lead {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-sm);
  line-height: 1.5;
}

.cim__demo {
  margin: 0;
  color: var(--wood);
  font-size: var(--doma-fs-xs);
}

.cim__filters {
  padding-block-start: 0.5rem;
  border-block-start: 1px solid var(--hair);
}

.cim__status {
  position: absolute;
  z-index: 5;
  inset-block-end: 3rem;
  inset-inline: var(--doma-gutter);
  max-inline-size: 30rem;
  padding: 0 1.25rem;
  border-radius: 6px;
  background: var(--panel);
}

/* лента карточек: над нижней полосой с атрибуцией */
.cim__rail-wrap {
  position: absolute;
  z-index: 5;
  inset-inline: 0;
  inset-block-end: 2.75rem;
  pointer-events: none;
}

.cim__rail {
  display: flex;
  gap: 0.75rem;
  margin: 0;
  padding: 0.5rem var(--doma-gutter);
  overflow-x: auto;
  list-style: none;
  scroll-snap-type: x proximity;
  scroll-padding-inline: var(--doma-gutter);
  scrollbar-width: none;
  overscroll-behavior-x: contain;
}

.cim__item {
  flex: none;
  scroll-snap-align: start;
  pointer-events: auto;
}

.cim__card {
  display: grid;
  grid-template-columns: 6.5rem minmax(0, 1fr);
  gap: 0.9rem;
  align-items: center;
  inline-size: 19rem;
  padding: 0.6rem 1rem 0.6rem 0.6rem;
  border: 1px solid var(--hair);
  border-radius: 6px;
  background: var(--panel);
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
  transition: border-color 0.25s ease, transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.cim__card.is-active {
  border-color: var(--wood);
  transform: translateY(-4px);
}

.cim__card:focus-visible {
  outline: 2px solid var(--wood);
  outline-offset: 2px;
}

.cim__thumb {
  display: block;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border-radius: 4px;
  background: #3a4336;
}

.cim__thumb :deep(.pp) {
  inline-size: 100%;
  block-size: 100%;
}

.cim__info {
  display: grid;
  gap: 0.2rem;
  min-inline-size: 0;
}

.cim__num {
  color: var(--wood);
  font: 600 0.6875rem/1 'JetBrains Mono Variable', 'JetBrains Mono', var(--doma-font-mono);
}

.cim__locality {
  overflow: hidden;
  font-size: var(--doma-fs-md);
  font-weight: 700;
  letter-spacing: -0.02em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cim__meta {
  color: var(--muted);
  font-size: var(--doma-fs-xs);
}

.cim__visit {
  color: var(--wood);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
}

@media (max-width: 1023px) {
  .cim__stage {
    display: flex;
    flex-direction: column;
    block-size: auto;
  }

  .cim__panel {
    position: static;
    inline-size: auto;
    padding: var(--doma-space-lg) var(--doma-gutter) var(--doma-space-md);
    border-radius: 0;
    box-shadow: none;
    background: var(--bg);
  }

  .cim__map {
    position: relative;
    order: 2;
    block-size: clamp(28rem, 72svh, 44rem);
  }

  .cim__rail-wrap,
  .cim__status {
    order: 3;
  }
}

@media (max-width: 479px) {
  .cim__card {
    inline-size: 16.5rem;
    grid-template-columns: 5rem minmax(0, 1fr);
  }
}

@media (prefers-reduced-motion: reduce) {
  .cim__card {
    transition: none;
  }
}
</style>
