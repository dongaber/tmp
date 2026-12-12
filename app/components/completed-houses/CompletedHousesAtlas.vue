<script setup lang="ts">
/**
 * Geographic Atlas — редакционный атлас: широкая полоса карты, под ней
 * алфавитный указатель населённых пунктов с номерами, технологией,
 * площадью, годом и приблизительными координатами. Строка раскрывается
 * на месте: галерея + карточка объекта. Выбор на карте раскрывает строку
 * и показывает под картой ссылку «к записи в атласе» — страница сама
 * не прокручивается.
 * Мобильные: строки указателя становятся карточками.
 */
import { computed, nextTick, useId } from 'vue'
import type { CompletedHouse } from '#shared/types/completed-house'
import { COMPLETED_HOUSES_COPY as COPY, COMPLETED_HOUSES_VARIANT_COPY } from '~/data/completed-houses'
import {
  formatCoords,
  technologyShortOf,
  useCompletedHouses,
} from '~/composables/completed-houses/useCompletedHouses'
import CompletedHousesMap from '~/components/completed-houses/CompletedHousesMap.vue'
import CompletedHouseFilters from '~/components/completed-houses/CompletedHouseFilters.vue'
import CompletedHouseDetails from '~/components/completed-houses/CompletedHouseDetails.vue'
import CompletedHouseGallery from '~/components/completed-houses/CompletedHouseGallery.vue'
import CompletedHouseVisitForm from '~/components/completed-houses/CompletedHouseVisitForm.vue'
import CompletedHousesStatus from '~/components/completed-houses/CompletedHousesStatus.vue'

const props = defineProps<{ demo?: boolean; simulate?: string; provider?: 'auto' | 'schematic' }>()
const V = COMPLETED_HOUSES_VARIANT_COPY.atlas
const uid = useId()

const m = useCompletedHouses({ demo: () => props.demo, simulate: () => props.simulate })
const { filtered, state, active, activeId, technology, visitOnly } = m

const labels = computed(() => Object.fromEntries(m.houses.value.map((h) => [h.id, m.numberOf(h.id)])))

/** Алфавитный указатель: буква → дома. */
const groups = computed(() => {
  const sorted = [...filtered.value].sort((a, b) => a.locality.localeCompare(b.locality, 'ru'))
  const out: { letter: string; items: CompletedHouse[] }[] = []
  for (const h of sorted) {
    const letter = h.locality.charAt(0).toUpperCase()
    const g = out.at(-1)
    if (g && g.letter === letter) g.items.push(h)
    else out.push({ letter, items: [h] })
  }
  return out
})

const regions = computed(() => [...new Set(m.houses.value.map((h) => h.region))])

const rowId = (id: string) => `${uid}-row-${id}`
const panelId = (id: string) => `${uid}-panel-${id}`

function toggle(id: string) {
  m.select(activeId.value === id ? null : id, 'list')
}

async function goToEntry() {
  if (!active.value) return
  await nextTick()
  const row = document.getElementById(rowId(active.value.id))
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  row?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
  row?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true })
}
</script>

<template>
  <section class="cat" :aria-labelledby="`${uid}-title`">
    <div class="cat__inner">
      <header class="cat__head">
        <div class="cat__head-main">
          <p class="cat__kicker">{{ V.kicker }}</p>
          <h2 :id="`${uid}-title`" class="cat__title">{{ V.title }}</h2>
        </div>
        <dl class="cat__facts">
          <div>
            <dt>Объектов</dt>
            <dd>{{ m.houses.value.length }}</dd>
          </div>
          <div>
            <dt>Можно посетить</dt>
            <dd>{{ m.visitCount.value }}</dd>
          </div>
          <div v-if="regions.length">
            <dt>Регион</dt>
            <dd class="cat__region">{{ regions.join(', ') }}</dd>
          </div>
        </dl>
        <p class="cat__lead">{{ COPY.lead }} {{ COPY.precision.approximate }}.</p>
        <p v-if="m.isDemo.value" class="cat__demo">{{ COPY.demo }}</p>
      </header>

      <div class="cat__band">
        <CompletedHousesMap
          :houses="filtered"
          :active-id="activeId"
          :labels="labels"
          appearance="index"
          controls="bottom-left"
          :padding="72"
          :provider="provider"
          @select="m.select($event, 'map')"
        />
      </div>

      <div class="cat__selected" aria-live="polite">
        <button v-if="active && m.lastSource.value === 'map'" type="button" class="cat__jump" @click="goToEntry">
          <span class="cat__jump-num">{{ labels[active.id] }}</span>
          {{ active.locality }} — к записи в атласе <span aria-hidden="true">↓</span>
        </button>
      </div>

      <div class="cat__bar">
        <CompletedHouseFilters
          v-model:technology="technology"
          v-model:visit-only="visitOnly"
          :options="m.technologyOptions.value"
          :visit-count="m.visitCount.value"
          variant="line"
        />
        <p class="cat__count" aria-live="polite">{{ m.announcement.value }}</p>
      </div>

      <CompletedHousesStatus :state="state" @retry="m.refresh()" @reset="m.resetFilters()" />

      <div v-if="groups.length" class="cat__index">
        <div class="cat__cols" aria-hidden="true">
          <span>№</span><span>Населённый пункт</span><span>Технология</span><span>Площадь</span><span>Год</span><span>Координаты ≈</span><span>Показ</span>
        </div>

        <section v-for="g in groups" :key="g.letter" class="cat__group" :aria-label="`Буква ${g.letter}`">
          <p class="cat__letter" aria-hidden="true">{{ g.letter }}</p>
          <ul class="cat__rows">
            <li v-for="h in g.items" :id="rowId(h.id)" :key="h.id" class="cat__item" :class="{ 'is-open': activeId === h.id }">
              <button
                type="button"
                class="cat__row"
                :aria-expanded="activeId === h.id"
                :aria-controls="panelId(h.id)"
                @click="toggle(h.id)"
              >
                <span class="cat__c cat__c--num">{{ labels[h.id] }}</span>
                <span class="cat__c cat__c--name">
                  <span class="cat__locality">{{ h.locality }}</span>
                  <span class="cat__sub">{{ h.publicLocationLabel }}</span>
                </span>
                <span class="cat__c" data-k="Технология">{{ technologyShortOf(h) }}</span>
                <span class="cat__c" data-k="Площадь">{{ h.area }}&nbsp;м²</span>
                <span class="cat__c" data-k="Год">{{ h.completionYear ?? '—' }}</span>
                <span class="cat__c cat__c--coords" data-k="Координаты ≈">{{ formatCoords(h) }}</span>
                <span class="cat__c cat__c--visit">
                  <span v-if="h.visitAvailable" class="cat__visit">{{ COPY.visit.available }}</span>
                  <span v-else class="cat__novisit">—</span>
                </span>
                <span class="cat__toggle" aria-hidden="true">{{ activeId === h.id ? '−' : '+' }}</span>
              </button>

              <div v-if="activeId === h.id" :id="panelId(h.id)" class="cat__panel">
                <CompletedHouseGallery
                  :key="h.id"
                  class="cat__gallery"
                  :images="h.gallery.length ? h.gallery : [h.coverImage]"
                  :label="`Фото: ${h.title}`"
                  sizes="(max-width: 1023px) 100vw, 55vw"
                />
                <CompletedHouseDetails
                  :house="h"
                  :gallery="false"
                  :level="4"
                  @visit="m.openVisit"
                />
              </div>
            </li>
          </ul>
        </section>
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
.cat {
  --bg: #f5f3ee;
  --ink: #1d1f1d;
  --accent: #b4532a;
  --muted: rgb(29 31 29 / 0.55);
  --hair: rgb(29 31 29 / 0.14);
  --mono: 'JetBrains Mono Variable', 'JetBrains Mono', var(--doma-font-mono);

  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.cat__inner {
  display: grid;
  gap: var(--doma-space-md);
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-xl) var(--doma-gutter);
}

.cat__head {
  display: grid;
  grid-template-columns: minmax(0, 8fr) minmax(0, 4fr);
  gap: var(--doma-space-sm) var(--doma-gutter);
  align-items: end;
}

.cat__kicker,
.cat__count,
.cat__demo,
.cat__cols {
  margin: 0;
  font: 500 var(--doma-fs-xs) / 1.3 var(--mono);
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.cat__kicker {
  margin-block-end: var(--doma-space-sm);
  color: var(--accent);
}

.cat__title {
  margin: 0;
  font-family: var(--doma-font-serif);
  font-size: clamp(2.6rem, 1rem + 5vw, 8rem);
  font-weight: 400;
  line-height: 0.92;
  letter-spacing: -0.03em;
}

.cat__facts {
  display: grid;
  gap: 0;
  margin: 0;
  border-block-start: 1px solid var(--ink);
}

.cat__facts div {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding-block: 0.55rem;
  border-block-end: 1px solid var(--hair);
  font: 500 var(--doma-fs-xs) / 1.3 var(--mono);
}

.cat__facts dt {
  color: var(--muted);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.cat__facts dd {
  margin: 0;
  font-weight: 600;
  text-align: end;
}

.cat__lead {
  grid-column: 1 / -1;
  max-inline-size: 48rem;
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-md);
  line-height: 1.5;
}

.cat__demo {
  grid-column: 1 / -1;
  color: var(--accent);
}

/* ===== Полоса карты ===== */
.cat__band {
  aspect-ratio: 21 / 9;
  min-block-size: 24rem;
  max-block-size: 80svh;
  inline-size: 100%;
  border-block: 1px solid var(--ink);
}

.cat__band :deep(.chmap) {
  --chmap-bg: #efece4;
}

.cat__selected {
  min-block-size: 44px;
  margin-block-start: calc(-1 * var(--doma-space-sm));
}

.cat__jump {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  min-block-size: 44px;
  padding: 0 1rem 0 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: 600 var(--doma-fs-sm) / 1 inherit;
  cursor: pointer;
}

.cat__jump-num {
  display: grid;
  place-items: center;
  min-inline-size: 2rem;
  block-size: 2rem;
  background: var(--accent);
  color: #fff;
  font: 600 0.75rem/1 var(--mono);
}

.cat__jump:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.cat__bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1.5rem;
}

.cat__count {
  color: var(--muted);
}

/* ===== Указатель ===== */
.cat__index {
  --cols: 3.5rem minmax(0, 2.4fr) minmax(0, 1fr) minmax(0, 0.8fr) minmax(0, 0.6fr) minmax(0, 1.6fr) minmax(0, 1.1fr) 2rem;

  display: grid;
  border-block-start: 1px solid var(--ink);
}

.cat__cols {
  display: grid;
  grid-template-columns: var(--cols);
  gap: 1rem;
  padding: 0.7rem 0 0.7rem 4.5rem;
  border-block-end: 1px solid var(--hair);
  color: var(--muted);
}

.cat__group {
  display: grid;
  grid-template-columns: 4.5rem minmax(0, 1fr);
  border-block-end: 1px solid var(--hair);
}

.cat__letter {
  margin: 0;
  padding-block-start: 0.6rem;
  color: var(--accent);
  font-family: var(--doma-font-serif);
  font-size: var(--doma-fs-xl);
  line-height: 1;
}

.cat__rows {
  margin: 0;
  padding: 0;
  list-style: none;
}

.cat__item + .cat__item {
  border-block-start: 1px solid var(--hair);
}

.cat__row {
  display: grid;
  grid-template-columns: var(--cols);
  align-items: baseline;
  gap: 1rem;
  inline-size: 100%;
  padding: 1rem 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
}

.cat__row:hover .cat__locality,
.cat__item.is-open .cat__locality {
  color: var(--accent);
}

.cat__row:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.cat__c {
  min-inline-size: 0;
  font: 500 var(--doma-fs-sm) / 1.3 var(--mono);
}

.cat__c--num {
  font-weight: 600;
}

.cat__c--name {
  display: grid;
  gap: 0.2rem;
  font-family: inherit;
}

.cat__locality {
  font-size: var(--doma-fs-lg);
  font-weight: 700;
  line-height: 1.05;
  letter-spacing: -0.03em;
  transition: color 0.2s ease;
}

.cat__sub {
  color: var(--muted);
  font-size: var(--doma-fs-xs);
}

.cat__c--coords {
  color: var(--muted);
  font-size: var(--doma-fs-xs);
}

.cat__visit {
  color: #4f5a3f;
  font-weight: 600;
}

.cat__novisit {
  color: var(--muted);
}

.cat__toggle {
  justify-self: end;
  font: 400 1.5rem/1 var(--mono);
}

.cat__panel {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: var(--doma-gutter);
  align-items: start;
  padding: 0.5rem 0 var(--doma-space-lg);
  animation: cat-open 0.45s ease both;
}

@keyframes cat-open {
  from { opacity: 0; transform: translateY(-6px); }
}

/* ===== Планшет / мобильные ===== */
@media (max-width: 1023px) {
  .cat__head {
    grid-template-columns: 1fr;
  }

  .cat__band {
    aspect-ratio: 4 / 3;
  }

  .cat__cols {
    display: none;
  }

  .cat__group {
    grid-template-columns: 2.5rem minmax(0, 1fr);
  }

  .cat__row {
    grid-template-columns: 2.5rem minmax(0, 1fr) 1.5rem;
    row-gap: 0.4rem;
  }

  .cat__c:not(.cat__c--num, .cat__c--name) {
    grid-column: 2;
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    font-size: var(--doma-fs-xs);
  }

  .cat__c[data-k]::before {
    content: attr(data-k);
    color: var(--muted);
  }

  .cat__c--visit:empty {
    display: none;
  }

  .cat__toggle {
    grid-column: 3;
    grid-row: 1;
  }

  .cat__panel {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 599px) {
  .cat__c--coords,
  .cat__c--visit:has(.cat__novisit) {
    display: none !important;
  }

  .cat__band {
    aspect-ratio: 4 / 5;
    min-block-size: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .cat__panel {
    animation: none;
  }
}
</style>
