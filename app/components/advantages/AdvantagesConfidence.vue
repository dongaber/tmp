<script setup lang="ts">
/**
 * Confidence — тёмная сцена с одним условием в фокусе.
 * Desktop: слева закреплённое «табло» — крупно значение активного пункта
 * (или его название, если числа нет), счётчик 03 / 07 и шкала прогресса.
 * Справа — список условий; активный пункт определяется прокруткой
 * (IntersectionObserver по середине экрана), остальные приглушены.
 * Клик по пункту или фокус на ссылке внутри него тоже делает его активным.
 * Mobile: табло нет, значение стоит в каждом пункте.
 */
import '@fontsource-variable/manrope'
import { computed, onBeforeUnmount, onMounted, ref, useId } from 'vue'
import type { Advantage } from '~/types/advantage'
import { ADVANTAGE_CATEGORIES, ADVANTAGES_COPY } from '~/data/advantages'
import { formatValue, pad2, useAdvantages } from '~/composables/advantages/useAdvantages'
import AdvantageNotes from '~/components/advantages/AdvantageNotes.vue'
import AdvantageNoteRef from '~/components/advantages/AdvantageNoteRef.vue'

const props = defineProps<{ advantages?: readonly Advantage[] }>()
const titleId = `${useId()}-title`
const { items, footnotes, noteId, refId } = useAdvantages(() => props.advantages)

const activeId = ref<string | undefined>(undefined)
const active = computed(() => items.value.find((a) => a.id === activeId.value) ?? items.value[0])
const progress = computed(() => (active.value ? active.value.index / items.value.length : 0))
const categoryLabel = (id: string) => ADVANTAGE_CATEGORIES.find((c) => c.id === id)?.label ?? ''

/** Первый пункт новой категории — перед ним подпись главы. */
const startsGroup = (i: number) => i === 0 || items.value[i - 1]?.category !== items.value[i]?.category

const list = ref<HTMLElement | null>(null)
let io: IntersectionObserver | null = null

onMounted(() => {
  if (!list.value || !('IntersectionObserver' in window)) return
  io = new IntersectionObserver(
    (entries) => {
      const hit = entries.filter((e) => e.isIntersecting).at(-1)
      if (hit) activeId.value = (hit.target as HTMLElement).dataset.id
    },
    // узкая полоса посередине экрана: активен пункт, который её пересекает
    { rootMargin: '-48% 0px -48% 0px' },
  )
  list.value.querySelectorAll('[data-id]').forEach((el) => io!.observe(el))
})

onBeforeUnmount(() => io?.disconnect())
</script>

<template>
  <section class="ac" :aria-labelledby="titleId">
    <div class="ac__inner">
      <div class="ac__stage">
        <header class="ac__head">
          <p class="ac__kicker">{{ ADVANTAGES_COPY.kicker }}</p>
          <h2 :id="titleId" class="ac__title">{{ ADVANTAGES_COPY.title }}</h2>
        </header>

        <!-- Табло: дублирует активный пункт, поэтому скрыто от скринридеров -->
        <div v-if="active" class="ac__board" aria-hidden="true">
          <p class="ac__board-cat">{{ categoryLabel(active.category) }}</p>
          <div class="ac__board-screen">
            <Transition name="ac-swap" mode="out-in">
              <p
                :key="active.id"
                class="ac__board-main"
                :class="active.value ? 'is-figure' : 'is-word'"
              >
                <template v-if="active.value">{{ active.value }}<small>{{ active.unit }}</small></template>
                <template v-else>{{ active.title }}</template>
              </p>
            </Transition>
          </div>
          <div class="ac__board-foot">
            <span class="ac__counter">{{ pad2(active.index) }} / {{ pad2(items.length) }}</span>
            <span class="ac__bar"><span :style="{ transform: `scaleX(${progress})` }" /></span>
          </div>
        </div>
      </div>

      <ol ref="list" class="ac__list">
        <li
          v-for="(a, i) in items"
          :key="a.id"
          class="ac__item"
          :class="{ 'is-active': active?.id === a.id, 'is-group-start': startsGroup(i) }"
          :data-id="a.id"
          @click="activeId = a.id"
          @focusin="activeId = a.id"
        >
          <p v-if="startsGroup(i)" class="ac__group">{{ categoryLabel(a.category) }}</p>
          <div class="ac__row">
            <span class="ac__index" aria-hidden="true">{{ pad2(a.index) }}</span>
            <div class="ac__text">
              <p v-if="a.value" class="ac__inline-value" aria-hidden="true">{{ formatValue(a) }}</p>
              <h3 class="ac__name">
                {{ a.title }}<span v-if="a.value" class="doma-sr-only"> — {{ formatValue(a) }}</span>
                <AdvantageNoteRef :item="a" :href="noteId(a)" :ref-id="refId(a)" />
              </h3>
              <p v-if="a.description" class="ac__desc">{{ a.description }}</p>
            </div>
          </div>
        </li>
      </ol>

      <AdvantageNotes class="ac__notes" :notes="footnotes" />
    </div>
  </section>
</template>

<style scoped>
.ac {
  --bg: var(--doma-graphite-950);
  --ink: var(--doma-paper-50);
  --muted: rgb(245 243 238 / 0.45);
  --rule: rgb(245 243 238 / 0.14);
  --accent: #a9b58f;

  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.ac__inner {
  display: grid;
  grid-template-columns: minmax(0, 6fr) minmax(0, 5fr);
  grid-template-areas:
    'stage list'
    'notes notes';
  column-gap: var(--doma-space-xl);
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-xl) var(--doma-gutter);
}

/* ===== Табло ===== */
.ac__stage {
  grid-area: stage;
  align-self: start;
  position: sticky;
  inset-block-start: 0;
  display: grid;
  grid-template-rows: auto 1fr;
  gap: var(--doma-space-lg);
  min-block-size: 100svh;
  padding-block: var(--doma-space-md);
}

.ac__head {
  display: grid;
  gap: 0.6rem;
}

.ac__kicker,
.ac__board-cat,
.ac__group {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.16em;
  text-transform: uppercase;
}

.ac__title {
  max-inline-size: 15ch;
  margin: 0;
  font-size: var(--doma-fs-xl);
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.035em;
}

.ac__board {
  container-type: inline-size;
  align-self: end;
  display: grid;
  gap: var(--doma-space-sm);
}

.ac__board-cat {
  color: var(--accent);
}

/* фиксированная высота экрана табло — смена значения не двигает вёрстку */
.ac__board-screen {
  display: flex;
  align-items: flex-end;
  block-size: clamp(9rem, 38cqi, 26rem);
}

.ac__board-main {
  margin: 0;
  font-weight: 600;
  line-height: 0.8;
  letter-spacing: -0.07em;
}

.ac__board-main.is-figure {
  font-size: clamp(8rem, 46cqi, 32rem);
}

.ac__board-main small {
  margin-inline-start: 0.04em;
  font-size: 0.38em;
  font-weight: 400;
  letter-spacing: -0.03em;
  color: var(--accent);
}

.ac__board-main.is-word {
  max-inline-size: 12ch;
  font-size: clamp(2.5rem, 11cqi, 8rem);
  line-height: 0.95;
  letter-spacing: -0.05em;
  text-wrap: balance;
}

.ac__board-foot {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 1.25rem;
  font-size: var(--doma-fs-xs);
  font-variant-numeric: tabular-nums;
  color: var(--muted);
}

.ac__bar {
  block-size: 1px;
  background: var(--rule);
}

.ac__bar span {
  display: block;
  block-size: 100%;
  background: var(--ink);
  transform-origin: left;
  transition: transform 0.6s var(--doma-ease-out);
}

/* ===== Список ===== */
.ac__list {
  grid-area: list;
  margin: 0;
  padding: 30svh 0;
  list-style: none;
}

.ac__item {
  padding-block: clamp(2.5rem, 1rem + 6vh, 6rem);
  cursor: default;
}

.ac__item.is-group-start:not(:first-child) {
  margin-block-start: var(--doma-space-lg);
}

.ac__group {
  margin-block-end: var(--doma-space-md);
  padding-block-end: 0.75rem;
  border-block-end: 1px solid var(--rule);
}

.ac__row {
  display: grid;
  grid-template-columns: 3rem minmax(0, 1fr);
  gap: 0.75rem;
  opacity: 0.32;
  transition: opacity 0.5s ease;
}

.ac__item.is-active .ac__row {
  opacity: 1;
}

.ac__index {
  padding-block-start: 0.5em;
  color: var(--muted);
  font-size: var(--doma-fs-xs);
  font-variant-numeric: tabular-nums;
}

.ac__text {
  display: grid;
  gap: 0.5rem;
}

.ac__inline-value {
  display: none;
  margin: 0;
  font-size: clamp(4rem, 2rem + 12vw, 7rem);
  font-weight: 600;
  line-height: 0.85;
  letter-spacing: -0.07em;
}

.ac__name {
  margin: 0;
  font-size: var(--doma-fs-lg);
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: -0.02em;
  text-wrap: balance;
}

.ac__desc {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-md);
}

.ac__notes {
  grid-area: notes;
  margin-block-start: var(--doma-space-lg);
  padding-block-start: var(--doma-space-sm);
  border-block-start: 1px solid var(--rule);
}

/* ===== Смена значения на табло ===== */
.ac-swap-enter-active,
.ac-swap-leave-active {
  transition:
    opacity 0.35s ease,
    transform 0.45s var(--doma-ease-out);
}

.ac-swap-enter-from {
  opacity: 0;
  transform: translateY(0.12em);
}

.ac-swap-leave-to {
  opacity: 0;
  transform: translateY(-0.08em);
}

/* ===== Мобильные и планшеты: без табло ===== */
@media (max-width: 899px) {
  .ac__inner {
    grid-template-columns: 1fr;
    grid-template-areas:
      'stage'
      'list'
      'notes';
  }

  .ac__stage {
    position: static;
    min-block-size: 0;
    padding-block: 0 var(--doma-space-md);
  }

  .ac__board {
    display: none;
  }

  .ac__list {
    padding: 0;
  }

  .ac__item {
    padding-block: var(--doma-space-md);
  }

  .ac__item + .ac__item:not(.is-group-start) {
    border-block-start: 1px solid var(--rule);
  }

  .ac__row {
    opacity: 1;
  }

  .ac__inline-value {
    display: block;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ac-swap-enter-active,
  .ac-swap-leave-active,
  .ac__row,
  .ac__bar span {
    transition: none;
  }
}
</style>
