<script setup lang="ts">
/**
 * Bento — асимметричная мозаика плиток на 12-колоночной сетке.
 * Роль плитки задают данные, а не id:
 * - lead — первое преимущество с изображением: крупная плитка 6×2;
 * - figure — есть value: число на всю ширину плитки (container query units);
 * - media — изображение без числа: широкая плитка с рендером.
 * Финансы — светлые плитки, строительство — тёмные. Без иконок.
 */
import '@fontsource-variable/manrope'
import { computed, ref, useId } from 'vue'
import type { Advantage, AdvantageView } from '~/types/advantage'
import { ADVANTAGES_COPY } from '~/data/advantages'
import { formatValue, pad2, useAdvantages } from '~/composables/advantages/useAdvantages'
import { useInView } from '~/composables/advantages/useInView'
import ProjectPicture from '~/components/projects/ProjectPicture.vue'
import AdvantageNotes from '~/components/advantages/AdvantageNotes.vue'
import AdvantageNoteRef from '~/components/advantages/AdvantageNoteRef.vue'

const props = defineProps<{ advantages?: readonly Advantage[] }>()
const titleId = `${useId()}-title`

const { items, footnotes, noteId, refId } = useAdvantages(() => props.advantages)

const leadId = computed(() => items.value.find((a) => a.image && !a.value)?.id)

type Kind = 'lead' | 'figure' | 'media' | 'text'
const kindOf = (a: AdvantageView): Kind =>
  a.id === leadId.value ? 'lead' : a.value ? 'figure' : a.image ? 'media' : 'text'

const CATEGORY_LABEL = { finance: 'Финансы', construction: 'Строительство' } as const

const root = ref<HTMLElement | null>(null)
const { armed, inView } = useInView(root)
</script>

<template>
  <section
    ref="root"
    class="ab"
    :class="{ 'is-armed': armed, 'is-in': inView }"
    :aria-labelledby="titleId"
  >
    <div class="ab__inner">
      <header class="ab__head">
        <p class="ab__kicker">{{ ADVANTAGES_COPY.kicker }}</p>
        <h2 :id="titleId" class="ab__title">{{ ADVANTAGES_COPY.title }}</h2>
        <p class="ab__count" aria-hidden="true">{{ pad2(items.length) }}</p>
      </header>

      <ul class="ab__grid">
        <li
          v-for="(a, i) in items"
          :key="a.id"
          class="ab__tile"
          :class="[`is-${kindOf(a)}`, `is-${a.category}`]"
          :style="{ '--i': i }"
        >
          <p class="ab__meta">
            <span>{{ pad2(a.index) }}</span>
            <span>{{ CATEGORY_LABEL[a.category] }}</span>
          </p>

          <div v-if="a.image && kindOf(a) !== 'figure'" class="ab__media">
            <ProjectPicture
              :image="a.image"
              fit="contain"
              decorative
              :sizes="kindOf(a) === 'lead' ? '(max-width: 1023px) 90vw, 48vw' : '(max-width: 1023px) 90vw, 46vw'"
            />
          </div>

          <div class="ab__body">
            <p v-if="a.value" class="ab__value" aria-hidden="true">
              <span class="ab__num">{{ a.value }}</span><span class="ab__unit">{{ a.unit }}</span>
            </p>
            <h3 class="ab__name">
              {{ a.title }}<span v-if="a.value" class="doma-sr-only"> — {{ formatValue(a) }}</span>
              <AdvantageNoteRef :item="a" :href="noteId(a)" :ref-id="refId(a)" />
            </h3>
            <p v-if="a.description" class="ab__desc">{{ a.description }}</p>
          </div>
        </li>
      </ul>

      <AdvantageNotes class="ab__notes" :notes="footnotes" />
    </div>
  </section>
</template>

<style scoped>
.ab {
  --bg: var(--doma-paper-50);
  --ink: var(--doma-ink-text);
  --tile: var(--doma-paper-100);
  --dark: var(--doma-graphite-900);
  --moss: var(--doma-moss-600);
  --gap: clamp(0.5rem, 0.3rem + 0.6vw, 1rem);

  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.ab__inner {
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-xl) var(--doma-gutter);
}

/* ===== Шапка ===== */
.ab__head {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: end;
  gap: var(--doma-space-sm);
  margin-block-end: var(--doma-space-lg);
}

.ab__kicker {
  grid-column: 1 / -1;
  margin: 0;
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  opacity: 0.55;
}

.ab__title {
  max-inline-size: 13ch;
  margin: 0;
  font-size: var(--doma-fs-2xl);
  font-weight: 700;
  line-height: 0.95;
  letter-spacing: -0.045em;
  text-wrap: balance;
}

.ab__count {
  margin: 0;
  font-size: var(--doma-fs-2xl);
  font-weight: 300;
  line-height: 0.95;
  letter-spacing: -0.05em;
  font-variant-numeric: tabular-nums;
  opacity: 0.25;
}

/* ===== Мозаика ===== */
.ab__grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  grid-auto-flow: dense;
  gap: var(--gap);
  margin: 0;
  padding: 0;
  list-style: none;
}

.ab__tile {
  container-type: inline-size;
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--doma-space-sm);
  min-inline-size: 0;
  padding: clamp(1rem, 0.6rem + 1.2vw, 2.25rem);
  border-radius: 6px;
  background: var(--tile);
  overflow: hidden;
}

.ab__tile.is-construction {
  background: var(--dark);
  color: var(--doma-paper-50);
}

/* рендеры (в т.ч. линейный чертёж) читаются только на светлом */
.ab__tile.is-construction.is-media {
  background: #e3e0d7;
  color: var(--ink);
}

.ab__tile.is-lead {
  grid-column: span 6;
  grid-row: span 2;
  background: var(--moss);
  color: var(--doma-paper-50);
}

.ab__tile.is-figure,
.ab__tile.is-text {
  grid-column: span 3;
  min-block-size: clamp(13rem, 9rem + 8vw, 22rem);
}

.ab__tile.is-media {
  grid-column: span 6;
}

@media (max-width: 1023px) {
  .ab__grid {
    grid-template-columns: repeat(6, minmax(0, 1fr));
  }

  .ab__tile.is-lead {
    grid-row: auto;
  }
}

@media (max-width: 639px) {
  .ab__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .ab__tile.is-lead,
  .ab__tile.is-media {
    grid-column: 1 / -1;
  }

  .ab__tile.is-figure,
  .ab__tile.is-text {
    grid-column: span 1;
    min-block-size: 11rem;
  }

  /* в узкой плитке остаётся только номер */
  :is(.ab__tile.is-figure, .ab__tile.is-text) .ab__meta span + span {
    display: none;
  }
}

/* ===== Содержимое плитки ===== */
.ab__meta {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  margin: 0;
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  opacity: 0.55;
}

.ab__media {
  position: relative;
  flex: 1 1 auto;
  min-block-size: 9rem;
  aspect-ratio: 16 / 8;
}

.ab__tile.is-lead .ab__media {
  aspect-ratio: 16 / 10;
}

.ab__media :deep(.pp) {
  position: absolute;
  inset: 0;
}

.ab__body {
  display: grid;
  gap: 0.4rem;
  margin-block-start: auto;
}

/* число на всю ширину плитки: размер от ширины контейнера */
.ab__value {
  display: flex;
  align-items: baseline;
  margin: 0 0 0.25rem;
  font-weight: 700;
  line-height: 0.8;
  letter-spacing: -0.07em;
  white-space: nowrap;
}

.ab__num {
  font-size: clamp(3rem, 58cqi, 12rem);
}

.ab__unit {
  margin-inline-start: 0.06em;
  font-size: clamp(1.5rem, 26cqi, 5.5rem);
  font-weight: 500;
  letter-spacing: -0.04em;
}

.ab__name {
  margin: 0;
  font-size: var(--doma-fs-md);
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: -0.02em;
  text-wrap: balance;
}

.ab__tile.is-lead .ab__name {
  font-size: var(--doma-fs-2xl);
  line-height: 0.95;
  letter-spacing: -0.05em;
}

.ab__tile.is-media .ab__name {
  font-size: var(--doma-fs-lg);
  max-inline-size: 18ch;
}

.ab__desc {
  margin: 0;
  font-size: var(--doma-fs-sm);
  opacity: 0.7;
}

.ab__tile.is-lead .ab__desc {
  font-size: var(--doma-fs-lg);
  opacity: 0.85;
}

.ab__notes {
  margin-block-start: var(--doma-space-md);
}

/* ===== Появление: плитки поднимаются по очереди ===== */
.ab.is-armed .ab__tile {
  opacity: 0;
  transform: translateY(1.5rem);
}

.ab.is-armed.is-in .ab__tile {
  opacity: 1;
  transform: none;
  transition:
    opacity 0.7s var(--doma-ease-out) calc(var(--i) * 70ms),
    transform 0.9s var(--doma-ease-out) calc(var(--i) * 70ms);
}

@media (prefers-reduced-motion: reduce) {
  .ab.is-armed .ab__tile {
    opacity: 1;
    transform: none;
    transition: none;
  }
}
</style>
