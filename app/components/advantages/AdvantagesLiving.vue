<script setup lang="ts">
/**
 * Living — тёплая подача в палитре HeroLiving.
 * - Финансы: мягкая панель цвета дерева. Слева главное условие
 *   (без числа), справа ставки — круглые «печати» с крупной цифрой.
 * - Строительство: ряд арочных «окон» с рендерами дома и подписью под
 *   каждым. На мобильных арка уходит влево, подпись — вправо.
 * Появление — CSS-переходы по IntersectionObserver.
 */
import '@fontsource-variable/manrope'
import { computed, ref, useId } from 'vue'
import type { Advantage } from '~/types/advantage'
import { ADVANTAGE_CATEGORIES, ADVANTAGES_COPY } from '~/data/advantages'
import { formatValue, useAdvantages } from '~/composables/advantages/useAdvantages'
import { useInView } from '~/composables/advantages/useInView'
import ProjectPicture from '~/components/projects/ProjectPicture.vue'
import AdvantageNotes from '~/components/advantages/AdvantageNotes.vue'
import AdvantageNoteRef from '~/components/advantages/AdvantageNoteRef.vue'

const props = defineProps<{ advantages?: readonly Advantage[] }>()
const titleId = `${useId()}-title`
const { byCategory, footnotes, noteId, refId } = useAdvantages(() => props.advantages)

const finance = computed(() => byCategory('finance'))
const financeLead = computed(() => finance.value.filter((a) => !a.value))
const rates = computed(() => finance.value.filter((a) => a.value))
const construction = computed(() => byCategory('construction'))

const label = (id: 'finance' | 'construction') => ADVANTAGE_CATEGORIES.find((c) => c.id === id)!.label

const root = ref<HTMLElement | null>(null)
const arches = ref<HTMLElement | null>(null)
const { armed, inView } = useInView(root)
// арки ниже первого экрана секции — у них своё появление
const { inView: archesIn } = useInView(arches)
</script>

<template>
  <section ref="root" class="al" :class="{ 'is-armed': armed, 'is-in': inView }" :aria-labelledby="titleId">
    <div class="al__inner">
      <header class="al__head">
        <p class="al__kicker">{{ ADVANTAGES_COPY.kicker }}</p>
        <h2 :id="titleId" class="al__title">{{ ADVANTAGES_COPY.title }}</h2>
      </header>

      <!-- ===== Финансы ===== -->
      <section v-if="finance.length" class="al__money" :aria-labelledby="`${titleId}-finance`">
        <h3 :id="`${titleId}-finance`" class="al__label">{{ label('finance') }}</h3>

        <div v-if="financeLead.length" class="al__lead">
          <div v-for="a in financeLead" :key="a.id" class="al__lead-item">
            <p class="al__lead-title">
              {{ a.title }}<AdvantageNoteRef :item="a" :href="noteId(a)" :ref-id="refId(a)" />
            </p>
            <p v-if="a.description" class="al__lead-desc">{{ a.description }}</p>
          </div>
          <div v-if="financeLead[0]?.image" class="al__lead-media">
            <ProjectPicture :image="financeLead[0].image" fit="contain" decorative sizes="(max-width: 767px) 80vw, 34vw" />
          </div>
        </div>

        <ul v-if="rates.length" class="al__rates" :data-count="rates.length">
          <li v-for="(a, i) in rates" :key="a.id" class="al__rate" :style="{ '--i': i }">
            <div class="al__seal" aria-hidden="true">
              <span class="al__seal-num">{{ a.value }}</span><span class="al__seal-unit">{{ a.unit }}</span>
            </div>
            <p class="al__rate-title">
              {{ a.title }}<span class="doma-sr-only"> — {{ formatValue(a) }}</span>
              <AdvantageNoteRef :item="a" :href="noteId(a)" :ref-id="refId(a)" />
            </p>
            <p v-if="a.description" class="al__rate-desc">{{ a.description }}</p>
          </li>
        </ul>
      </section>

      <!-- ===== Строительство ===== -->
      <section v-if="construction.length" class="al__house" :aria-labelledby="`${titleId}-construction`">
        <h3 :id="`${titleId}-construction`" class="al__label">{{ label('construction') }}</h3>
        <ul ref="arches" class="al__arches" :class="{ 'is-in': archesIn }">
          <li v-for="(a, i) in construction" :key="a.id" class="al__arch-item" :style="{ '--i': i }">
            <div class="al__arch" :class="{ 'is-empty': !a.image }">
              <ProjectPicture v-if="a.image" :image="a.image" fit="contain" decorative sizes="(max-width: 767px) 40vw, 30vw" />
            </div>
            <div class="al__arch-text">
              <p v-if="a.value" class="al__arch-value" aria-hidden="true">{{ formatValue(a) }}</p>
              <p class="al__arch-title">
                {{ a.title }}<span v-if="a.value" class="doma-sr-only"> — {{ formatValue(a) }}</span>
                <AdvantageNoteRef :item="a" :href="noteId(a)" :ref-id="refId(a)" />
              </p>
              <p v-if="a.description" class="al__arch-desc">{{ a.description }}</p>
            </div>
          </li>
        </ul>
      </section>

      <AdvantageNotes class="al__notes" :notes="footnotes" />
    </div>
  </section>
</template>

<style scoped>
.al {
  --bg: #f2efe8;
  --ink: #30382d;
  --wood: #ddd2bf;
  --leaf: #5d6b4f;
  --muted: rgb(48 56 45 / 0.62);
  --radius: clamp(18px, 1rem + 1vw, 36px);

  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.al__inner {
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-xl) var(--doma-gutter);
}

.al__head {
  display: grid;
  justify-items: center;
  gap: var(--doma-space-xs);
  margin-block-end: var(--doma-space-lg);
  text-align: center;
}

.al__kicker {
  margin: 0;
  padding: 0.45em 1em;
  border: 1px solid rgb(48 56 45 / 0.25);
  border-radius: 999px;
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.06em;
}

.al__title {
  max-inline-size: 14ch;
  margin: 0;
  font-size: var(--doma-fs-2xl);
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.045em;
  text-wrap: balance;
}

.al__label {
  margin: 0;
  font-size: var(--doma-fs-xs);
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--leaf);
}

/* ===== Финансы ===== */
.al__money {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  grid-template-areas:
    'label label'
    'lead rates';
  gap: var(--doma-space-md) var(--doma-space-lg);
  padding: clamp(1.25rem, 0.5rem + 3vw, 4.5rem);
  border-radius: var(--radius);
  background: var(--wood);
}

.al__money > .al__label {
  grid-area: label;
}

.al__lead {
  grid-area: lead;
  display: grid;
  align-content: space-between;
  gap: var(--doma-space-md);
}

.al__lead-item + .al__lead-item {
  margin-block-start: var(--doma-space-sm);
}

.al__lead-title {
  margin: 0;
  font-size: var(--doma-fs-xl);
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.04em;
}

.al__lead-desc {
  margin: 0.6rem 0 0;
  font-size: var(--doma-fs-lg);
  color: var(--muted);
}

.al__lead-media {
  position: relative;
  aspect-ratio: 16 / 9;
  margin-inline: -4%;
}

.al__lead-media :deep(.pp) {
  position: absolute;
  inset: 0;
}

.al__rates {
  grid-area: rates;
  display: grid;
  grid-template-columns: repeat(var(--cols, 3), minmax(0, 1fr));
  align-content: center;
  gap: var(--doma-space-sm);
  margin: 0;
  padding: 0;
  list-style: none;
}

.al__rates[data-count='1'] { --cols: 1; }
.al__rates[data-count='2'] { --cols: 2; }
.al__rates[data-count='4'] { --cols: 2; }

.al__rate {
  container-type: inline-size;
  display: grid;
  justify-items: center;
  align-content: start;
  gap: 0.35rem;
  text-align: center;
}

.al__seal {
  display: grid;
  place-content: center;
  grid-auto-flow: column;
  align-items: baseline;
  inline-size: min(100%, 15rem);
  aspect-ratio: 1;
  margin-block-end: 0.6rem;
  border-radius: 50%;
  background: var(--bg);
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.06em;
}

.al__seal-num {
  font-size: clamp(2.5rem, 40cqi, 7rem);
}

.al__seal-unit {
  font-size: clamp(1.25rem, 18cqi, 3rem);
  font-weight: 500;
}

.al__rate-title {
  margin: 0;
  font-size: var(--doma-fs-md);
  font-weight: 600;
  line-height: 1.2;
  text-wrap: balance;
}

.al__rate-desc {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-sm);
}

@media (max-width: 899px) {
  .al__money {
    grid-template-columns: 1fr;
    grid-template-areas:
      'label'
      'lead'
      'rates';
  }
}

@media (max-width: 479px) {
  .al__rate-title {
    font-size: var(--doma-fs-sm);
  }
}

/* ===== Строительство: арки ===== */
.al__house {
  display: grid;
  gap: var(--doma-space-md);
  margin-block-start: var(--doma-space-xl);
}

.al__house > .al__label {
  text-align: center;
}

.al__arches {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
  gap: var(--doma-space-md);
  margin: 0;
  padding: 0;
  list-style: none;
}

.al__arch-item {
  display: grid;
  gap: var(--doma-space-sm);
  align-content: start;
}

.al__arch {
  position: relative;
  aspect-ratio: 4 / 5;
  border-radius: 999px 999px var(--radius) var(--radius);
  background: #e7e1d4;
  overflow: hidden;
}

.al__arch :deep(.pp) {
  position: absolute;
  inset: 22% -4% 20%;
}

.al__arch-text {
  display: grid;
  gap: 0.3rem;
  justify-items: center;
  text-align: center;
}

.al__arch-value {
  margin: 0;
  font-size: var(--doma-fs-xl);
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.05em;
}

.al__arch-title {
  margin: 0;
  max-inline-size: 18ch;
  font-size: var(--doma-fs-lg);
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: -0.02em;
  text-wrap: balance;
}

.al__arch-desc {
  margin: 0;
  color: var(--muted);
}

/* мобильные: арка слева, подпись справа */
@media (max-width: 599px) {
  .al__arch-item {
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
    align-items: center;
  }

  .al__arch-text {
    justify-items: start;
    text-align: start;
  }

  .al__arch-title {
    font-size: var(--doma-fs-md);
  }
}

.al__notes {
  margin-block-start: var(--doma-space-lg);
}

/* ===== Появление ===== */
.al.is-armed :is(.al__money, .al__arch-item) {
  opacity: 0;
  transform: translateY(2rem);
}

.al.is-armed .al__arches.is-in .al__arch-item {
  opacity: 1;
  transform: none;
  transition:
    opacity 0.9s var(--doma-ease-out) calc(var(--i) * 0.12s),
    transform 1.1s var(--doma-ease-out) calc(var(--i) * 0.12s);
}

.al.is-armed .al__seal {
  transform: scale(0.85);
}

.al.is-armed.is-in .al__money {
  opacity: 1;
  transform: none;
  transition:
    opacity 0.9s var(--doma-ease-out) 0.1s,
    transform 1.1s var(--doma-ease-out) 0.1s;
}

.al.is-armed.is-in .al__seal {
  transform: none;
  transition: transform 1.2s var(--doma-ease-out) calc(0.4s + var(--i) * 0.1s);
}

@media (prefers-reduced-motion: reduce) {
  .al.is-armed :is(.al__money, .al__arch-item, .al__seal) {
    opacity: 1;
    transform: none;
    transition: none;
  }
}
</style>
