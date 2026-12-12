<script setup lang="ts">
/**
 * Living Geography — тёплая история: слева карта в мягком контейнере
 * и населённые пункты чипами, справа «история дома» выбранного объекта:
 * крупная галерея, слова владельцев, характеристики и запись на просмотр.
 * История меняется при выборе на карте или в списке — без модальных окон.
 * Мобильные: карта → пункты → история.
 */
import { computed, ref, useId } from 'vue'
import { COMPLETED_HOUSES_COPY as COPY, COMPLETED_HOUSES_VARIANT_COPY } from '~/data/completed-houses'
import { useCompletedHouses, useListSync } from '~/composables/completed-houses/useCompletedHouses'
import CompletedHousesMap from '~/components/completed-houses/CompletedHousesMap.vue'
import CompletedHouseFilters from '~/components/completed-houses/CompletedHouseFilters.vue'
import CompletedHouseDetails from '~/components/completed-houses/CompletedHouseDetails.vue'
import CompletedHouseVisitForm from '~/components/completed-houses/CompletedHouseVisitForm.vue'
import CompletedHousesStatus from '~/components/completed-houses/CompletedHousesStatus.vue'

const props = defineProps<{ demo?: boolean; simulate?: string; provider?: 'auto' | 'schematic' }>()
const V = COMPLETED_HOUSES_VARIANT_COPY.living
const uid = useId()

const m = useCompletedHouses({ demo: () => props.demo, simulate: () => props.simulate })
const { filtered, state, active, preferred, activeId, technology, visitOnly } = m

const story = computed(() => active.value ?? preferred.value)
const storyId = computed(() => story.value?.id ?? null)

const chips = ref<HTMLElement | null>(null)
useListSync(() => chips.value, m)
</script>

<template>
  <section class="cliv" :aria-labelledby="`${uid}-title`">
    <div class="cliv__inner">
      <header class="cliv__head">
        <p class="cliv__kicker">{{ V.kicker }}</p>
        <h2 :id="`${uid}-title`" class="cliv__title">{{ V.title }}</h2>
        <p class="cliv__lead">{{ COPY.lead }}</p>
        <p v-if="m.isDemo.value" class="cliv__demo">{{ COPY.demo }}</p>
      </header>

      <CompletedHouseFilters
        v-model:technology="technology"
        v-model:visit-only="visitOnly"
        class="cliv__filters"
        :options="m.technologyOptions.value"
        :visit-count="m.visitCount.value"
      />
      <p class="doma-sr-only" aria-live="polite">{{ m.announcement.value }}</p>

      <div class="cliv__grid">
        <div class="cliv__geo">
          <div class="cliv__map">
            <CompletedHousesMap
              :houses="filtered"
              :active-id="storyId"
              appearance="pin"
              :provider="provider"
              @select="m.select($event, 'map')"
            />
          </div>

          <CompletedHousesStatus :state="state" @retry="m.refresh()" @reset="m.resetFilters()" />

          <ul v-if="filtered.length" ref="chips" class="cliv__chips" :aria-label="`${V.title}: населённые пункты`">
            <li v-for="h in filtered" :key="h.id" :data-house="h.id">
              <button
                type="button"
                class="cliv__chip"
                :class="{ 'is-active': storyId === h.id }"
                :aria-pressed="storyId === h.id"
                @click="m.select(h.id, 'list')"
              >
                <span v-if="h.visitAvailable" class="cliv__dot" aria-hidden="true" />
                {{ h.locality }}
                <span class="doma-sr-only">— {{ h.title }}{{ h.visitAvailable ? ', можно посетить' : '' }}</span>
              </button>
            </li>
          </ul>
          <p v-if="m.visitCount.value" class="cliv__legend">
            <span class="cliv__dot" aria-hidden="true" /> {{ COPY.visit.available }}
          </p>
        </div>

        <div v-if="story" class="cliv__story">
          <p class="cliv__story-label">История дома</p>
          <CompletedHouseDetails
            :key="story.id"
            class="cliv__details"
            :house="story"
            :title-id="`${uid}-story`"
            review-size="lg"
            gallery-sizes="(max-width: 1023px) 100vw, 52vw"
            @visit="m.openVisit"
          />
        </div>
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
.cliv {
  --bg: #f2efe8;
  --ink: #30382d;
  --wood: #6e5a3f;
  --muted: rgb(48 56 45 / 0.62);
  --card: #e8e1d4;

  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.cliv__inner {
  display: grid;
  gap: var(--doma-space-md);
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-xl) var(--doma-gutter);
}

.cliv__head {
  display: grid;
  gap: var(--doma-space-sm);
  max-inline-size: 60rem;
}

.cliv__kicker {
  margin: 0;
  color: var(--wood);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.cliv__title {
  margin: 0;
  font-size: clamp(2.4rem, 1rem + 4.2vw, 6.75rem);
  font-weight: 600;
  line-height: 0.96;
  letter-spacing: -0.05em;
}

.cliv__lead {
  margin: 0;
  max-inline-size: 40rem;
  color: var(--muted);
  font-size: var(--doma-fs-md);
  line-height: 1.5;
}

.cliv__demo {
  margin: 0;
  color: var(--wood);
  font-size: var(--doma-fs-xs);
}

.cliv__filters {
  --chf-on-bg: var(--ink);
  --chf-accent: #6e5a3f;
}

.cliv__grid {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  gap: var(--doma-gutter);
  align-items: start;
}

.cliv__geo {
  display: grid;
  gap: var(--doma-space-sm);
  min-inline-size: 0;
}

.cliv__map {
  aspect-ratio: 1;
  max-block-size: 78svh;
  overflow: hidden;
  border-radius: 24px;
  background: var(--card);
}

.cliv__map :deep(.chmap) {
  --chmap-bg: #e8e1d4;
}

.cliv__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.cliv__chip {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  min-block-size: 40px;
  padding: 0 0.95rem;
  border: 0;
  border-radius: 999px;
  background: var(--card);
  color: inherit;
  font: 600 var(--doma-fs-sm) / 1 inherit;
  cursor: pointer;
  transition: background-color 0.2s ease, color 0.2s ease;
}

.cliv__chip.is-active {
  background: var(--ink);
  color: var(--bg);
}

.cliv__chip:focus-visible {
  outline: 2px solid var(--wood);
  outline-offset: 2px;
}

.cliv__dot {
  display: inline-block;
  inline-size: 0.5rem;
  block-size: 0.5rem;
  border-radius: 50%;
  background: var(--wood);
}

.cliv__chip.is-active .cliv__dot {
  background: #d9c3a1;
}

.cliv__legend {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-xs);
}

.cliv__story {
  display: grid;
  gap: var(--doma-space-sm);
  min-inline-size: 0;
  padding: clamp(1rem, 0.5rem + 1.5vw, 2rem);
  border-radius: 24px;
  background: #fbf9f5;
}

.cliv__story-label {
  margin: 0;
  color: var(--wood);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.cliv__details {
  --chd-fg: var(--ink);
  --chd-cta-bg: var(--ink);
  --chd-radius: 16px;
  animation: cliv-in 0.6s var(--doma-ease-out, ease) both;
}

@keyframes cliv-in {
  from { opacity: 0; transform: translateY(10px); }
}

@media (max-width: 1023px) {
  .cliv__grid {
    grid-template-columns: 1fr;
  }

  .cliv__map {
    aspect-ratio: 4 / 5;
    max-block-size: 70svh;
    inline-size: 100%;
  }
}

@media (min-width: 680px) and (max-width: 1023px) {
  .cliv__map {
    aspect-ratio: 4 / 3;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cliv__details {
    animation: none;
  }

  .cliv__chip {
    transition: none;
  }
}
</style>
