<script setup lang="ts">
/**
 * Architectural Details — системный подход на двухколоночной сетке.
 *
 * Слева «Качество строительства»: clay-модель дома на координатной сетке,
 * вокруг — три технические выноски. Линии выносок заканчиваются на рамке
 * вокруг всего дома, а не на конкретных узлах: преимущества не привязаны
 * к конструктивным элементам. Наведение/фокус на выноске деликатно
 * показывает дом в соответствующем состоянии того же кадра
 * (см. ADVANTAGES_ARCHITECTURAL_COPY.highlight): чертёж, рамка, отделка.
 *
 * Справа «Условия сотрудничества»: вертикальный список с крупными
 * акцентами, разделённый волосяными линиями.
 *
 * Движение: модель проявляется через мягкую маску, линии прорисовываются,
 * условия раскрываются по очереди. Reduced motion — статично.
 * Мобильные: выноски становятся последовательным списком под моделью.
 */
import '@fontsource-variable/manrope'
import '@fontsource-variable/jetbrains-mono'
import { computed, ref, useId } from 'vue'
import type { Advantage, AdvantageView } from '~/types/advantage'
import { ADVANTAGES_ARCHITECTURAL_COPY as COPY } from '~/data/advantages'
import { HERO_HOUSE, renderSources } from '~/data/hero'
import { formatValue, pad2, useAdvantages } from '~/composables/advantages/useAdvantages'
import { useInView } from '~/composables/advantages/useInView'
import AdvantageNotes from '~/components/advantages/AdvantageNotes.vue'
import AdvantageNoteRef from '~/components/advantages/AdvantageNoteRef.vue'

const props = defineProps<{ advantages?: readonly Advantage[] }>()
const titleId = `${useId()}-title`
const { byCategory, footnotes, noteId, refId } = useAdvantages(() => props.advantages)

const copyOf = (a: AdvantageView) => COPY.cards[a.id] ?? {}
const caption = (a: AdvantageView) => copyOf(a).caption ?? a.description ?? a.title

/* ---------- Слои модели: один кадр, разные состояния ---------- */
const LAYERS = {
  clay: renderSources(HERO_HOUSE.stages.clay.name),
  wireframe: renderSources(HERO_HOUSE.stages.wireframe.name),
  realistic: renderSources(HERO_HOUSE.stages.realistic.name),
}
const SIZES = '(max-width: 899px) 92vw, 56vw'

/*
 * Геометрия сцены (проценты сцены 4:3). Кадр рендера занимает её по ширине
 * целиком и по высоте с 15% до 90%. Рамка дома — HERO_HOUSE.bounds в этих
 * координатах. Выноски заканчиваются на рамке, не на узлах.
 */
const PLATE = { top: 15, height: 75 }
const B = HERO_HOUSE.bounds
const box = {
  x1: B.left * 100,
  x2: B.right * 100,
  y1: PLATE.top + B.top * PLATE.height,
  y2: PLATE.top + B.bottom * PLATE.height,
}
const r1 = (n: number) => Math.round(n * 10) / 10
const SLOTS = [
  // 01 — слева сверху: от левого края подписи к левой стороне рамки
  { pos: 'tl', d: `M5.5 5.5 H3 V${r1(box.y1 + 12)} H${r1(box.x1)}`, end: { x: box.x1, y: box.y1 + 12 } },
  // 02 — справа сверху: от правого края подписи к верхней стороне рамки
  { pos: 'tr', d: `M94.5 5.5 H97 V20 H64 V${r1(box.y1)}`, end: { x: 64, y: box.y1 } },
  // 03 — справа снизу: от правого края подписи к правой стороне рамки
  { pos: 'br', d: `M94.5 95 H97 V${r1(box.y2 - 8)} H${r1(box.x2)}`, end: { x: box.x2, y: box.y2 - 8 } },
] as const

const callouts = computed(() =>
  byCategory('construction').map((a, i) => ({
    ...a,
    num: pad2(i + 1),
    slot: SLOTS[i],
    highlight: copyOf(a).highlight,
  })),
)

const finance = computed(() => byCategory('finance'))

/* ---------- Подсветка ---------- */
const active = ref<string | null>(null)
const activeHighlight = computed(() => callouts.value.find((c) => c.id === active.value)?.highlight ?? null)
const toggle = (id: string) => (active.value = active.value === id ? null : id)

/* ---------- Появление ---------- */
const root = ref<HTMLElement | null>(null)
const { armed, inView } = useInView(root, { rootMargin: '0px 0px -20% 0px' })
</script>

<template>
  <section ref="root" class="ad" :class="{ 'is-armed': armed, 'is-in': inView }" :aria-labelledby="titleId">
    <div class="ad__inner">
      <header class="ad__head">
        <p class="ad__eyebrow">{{ COPY.eyebrow }}</p>
        <h2 :id="titleId" class="ad__title">{{ COPY.title }}</h2>
      </header>

      <div class="ad__grid">
        <!-- ===== Качество строительства ===== -->
        <section v-if="callouts.length" class="ad__quality" :aria-labelledby="`${titleId}-q`">
          <h3 :id="`${titleId}-q`" class="ad__label">{{ COPY.columns.construction }}</h3>

          <div class="ad__stage" :data-highlight="activeHighlight ?? undefined">
            <!-- координатная сетка -->
            <div class="ad__axis ad__axis--x" aria-hidden="true">
              <span v-for="n in 6" :key="n">{{ n }}</span>
            </div>
            <div class="ad__axis ad__axis--y" aria-hidden="true">
              <span v-for="c in ['А', 'Б', 'В', 'Г']" :key="c">{{ c }}</span>
            </div>

            <!-- модель: clay + состояния для подсветки, один кадр -->
            <div class="ad__plate">
              <picture v-for="(src, name) in LAYERS" :key="name" class="ad__layer" :class="`ad__layer--${name}`">
                <source type="image/avif" :srcset="src.avif" :sizes="SIZES">
                <source type="image/webp" :srcset="src.webp" :sizes="SIZES">
                <img
                  :src="src.fallback"
                  :width="HERO_HOUSE.width"
                  :height="HERO_HOUSE.height"
                  :alt="name === 'clay' ? 'Модель дома: одноэтажный дом с двускатной кровлей и террасой' : ''"
                  loading="lazy"
                  decoding="async"
                >
              </picture>

              <!-- рамка всего дома -->
              <svg class="ad__bounds" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <rect
                  :x="B.left * 100"
                  :y="B.top * 100"
                  :width="(B.right - B.left) * 100"
                  :height="(B.bottom - B.top) * 100"
                />
              </svg>
            </div>

            <!-- линии выносок -->
            <svg class="ad__leaders" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <path
                v-for="(c, i) in callouts.filter((x) => x.slot)"
                :key="c.id"
                :d="c.slot!.d"
                :class="{ 'is-active': active === c.id }"
                :style="{ '--i': i }"
              />
            </svg>
            <span
              v-for="(c, i) in callouts.filter((x) => x.slot)"
              :key="`dot-${c.id}`"
              class="ad__dot"
              :class="{ 'is-active': active === c.id }"
              :style="{ left: `${c.slot!.end.x}%`, top: `${c.slot!.end.y}%`, '--i': i }"
              aria-hidden="true"
            />

            <!-- выноски (на мобильных — список под моделью) -->
            <ol class="ad__callouts">
              <li
                v-for="(c, i) in callouts"
                :key="c.id"
                class="ad__callout"
                :class="[c.slot ? `is-${c.slot.pos}` : 'is-free', { 'is-active': active === c.id }]"
                :style="{ '--i': i }"
              >
                <button
                  type="button"
                  class="ad__callout-btn"
                  :aria-pressed="active === c.id"
                  @mouseenter="active = c.id"
                  @mouseleave="active = null"
                  @focus="active = c.id"
                  @blur="active = null"
                  @click="toggle(c.id)"
                >
                  <span class="ad__callout-num" aria-hidden="true">{{ c.num }}</span>
                  <span class="ad__callout-text">
                    <span v-if="c.value" class="ad__callout-value" aria-hidden="true">{{ formatValue(c) }}</span>
                    <span class="ad__callout-caption">{{ caption(c) }}</span>
                    <span v-if="c.value" class="doma-sr-only">{{ formatValue(c) }}</span>
                  </span>
                </button>
                <AdvantageNoteRef :item="c" :href="noteId(c)" :ref-id="refId(c)" />
              </li>
            </ol>
          </div>
        </section>

        <!-- ===== Условия сотрудничества ===== -->
        <section v-if="finance.length" class="ad__terms" :aria-labelledby="`${titleId}-f`">
          <h3 :id="`${titleId}-f`" class="ad__label">{{ COPY.columns.finance }}</h3>
          <ul class="ad__list">
            <li v-for="(a, i) in finance" :key="a.id" class="ad__term" :style="{ '--i': i }">
              <span class="ad__term-num" aria-hidden="true">{{ pad2(i + 1) }}</span>
              <p class="ad__term-accent" :class="a.value ? 'is-figure' : 'is-word'" aria-hidden="true">
                <template v-if="a.value">{{ a.value }}<span>{{ a.unit }}</span></template>
                <template v-else>{{ copyOf(a).accent ?? a.title }}</template>
              </p>
              <p class="ad__term-caption">
                <span aria-hidden="true">{{ caption(a) }}</span>
                <span class="doma-sr-only">{{ a.value ? `${caption(a)} — ${formatValue(a)}` : `${a.title}: ${caption(a)}` }}</span>
                <AdvantageNoteRef :item="a" :href="noteId(a)" :ref-id="refId(a)" />
              </p>
            </li>
          </ul>
        </section>
      </div>

      <AdvantageNotes class="ad__notes" :notes="footnotes" />
    </div>
  </section>
</template>

<style scoped>
.ad {
  --bg: #f3f2ef;
  --ink: #242824;
  --olive: #68725b;
  --muted: rgb(36 40 36 / 0.56);
  --line: rgb(36 40 36 / 0.5);
  --hair: rgb(36 40 36 / 0.14);
  --grid: rgb(36 40 36 / 0.06);
  --mono: 'JetBrains Mono Variable', 'JetBrains Mono', var(--doma-font-mono);
  --ease: cubic-bezier(0.65, 0, 0.35, 1);
  --gap: clamp(1.5rem, 0.5rem + 3vw, 5rem);

  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.ad__inner {
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-xl) var(--doma-gutter);
}

/* ===== Шапка ===== */
.ad__head {
  display: grid;
  gap: var(--doma-space-sm);
  margin-block-end: var(--doma-space-lg);
}

.ad__eyebrow,
.ad__label {
  margin: 0;
  color: var(--olive);
  font: 500 var(--doma-fs-xs) / 1.2 var(--mono);
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.ad__title {
  margin: 0;
  font-size: clamp(2.3rem, 1rem + 4vw, 6.5rem);
  font-weight: 700;
  line-height: 0.95;
  letter-spacing: -0.05em;
}

.ad__label {
  padding-block-end: 0.85rem;
  border-block-end: 1px solid var(--ink);
  color: var(--ink);
}

/* ===== Две колонки ===== */
.ad__grid {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: var(--gap);
  align-items: start;
}

.ad__quality,
.ad__terms {
  display: grid;
  gap: var(--doma-space-md);
}

/* ===== Сцена с моделью ===== */
.ad__stage {
  position: relative;
  aspect-ratio: 4 / 3;
  border: 1px solid var(--hair);
  border-radius: 2px;
  background:
    linear-gradient(var(--grid) 1px, transparent 1px) 0 0 / 5% 6.667%,
    linear-gradient(90deg, var(--grid) 1px, transparent 1px) 0 0 / 5% 6.667%;
}

.ad__axis {
  position: absolute;
  display: flex;
  color: var(--muted);
  font: 500 10px/1 var(--mono);
  pointer-events: none;
}

.ad__axis--x {
  inset-block-start: -1.4rem;
  inset-inline: 0;
}

.ad__axis--y {
  flex-direction: column;
  inset-block: 0;
  inset-inline-start: -1.25rem;
}

.ad__axis span {
  flex: 1;
  display: grid;
  place-items: center;
}

.ad__plate {
  position: absolute;
  inset-inline: 0;
  inset-block-start: 15%;
  block-size: 75%;
}

.ad__layer {
  position: absolute;
  inset: 0;
  transition: opacity 0.6s ease;
}

.ad__layer img {
  inline-size: 100%;
  block-size: 100%;
  object-fit: contain;
}

.ad__layer--wireframe,
.ad__layer--realistic {
  opacity: 0;
}

.ad__stage[data-highlight='wireframe'] .ad__layer--wireframe,
.ad__stage[data-highlight='realistic'] .ad__layer--realistic {
  opacity: 1;
}

.ad__stage[data-highlight='wireframe'] .ad__layer--clay {
  opacity: 0.25;
}

.ad__bounds,
.ad__leaders {
  position: absolute;
  inset: 0;
  inline-size: 100%;
  block-size: 100%;
  overflow: visible;
  fill: none;
  pointer-events: none;
}

.ad__bounds rect {
  stroke: var(--line);
  stroke-width: 1;
  stroke-dasharray: 4 4;
  vector-effect: non-scaling-stroke;
  transition: stroke 0.4s ease, fill 0.4s ease;
}

.ad__stage[data-highlight='bounds'] .ad__bounds rect {
  stroke: var(--olive);
  stroke-dasharray: none;
  fill: rgb(104 114 91 / 0.07);
}

.ad__leaders path {
  stroke: var(--line);
  stroke-width: 1;
  vector-effect: non-scaling-stroke;
  transition: stroke 0.3s ease;
}

.ad__leaders path.is-active {
  stroke: var(--olive);
}

.ad__dot {
  position: absolute;
  inline-size: 7px;
  block-size: 7px;
  border: 1px solid var(--ink);
  border-radius: 50%;
  background: var(--bg);
  translate: -50% -50%;
  transition: background-color 0.3s ease, border-color 0.3s ease;
}

.ad__dot.is-active {
  border-color: var(--olive);
  background: var(--olive);
}

/* ===== Выноски ===== */
.ad__callouts {
  margin: 0;
  padding: 0;
  list-style: none;
}

.ad__callout {
  position: absolute;
  display: flex;
  align-items: flex-start;
  max-inline-size: 40%;
}

.ad__callout.is-tl {
  inset-block-start: 2%;
  inset-inline-start: 6%;
}

.ad__callout.is-tr {
  inset-block-start: 2%;
  inset-inline-end: 6%;
  justify-content: flex-end;
  text-align: end;
}

.ad__callout.is-br {
  inset-block-end: 2%;
  inset-inline-end: 6%;
  justify-content: flex-end;
  text-align: end;
}

.ad__callout-btn {
  display: flex;
  align-items: baseline;
  gap: 0.6rem;
  padding: 0.35rem 0.5rem;
  border: 0;
  border-radius: 2px;
  background: var(--bg);
  color: inherit;
  font: inherit;
  text-align: inherit;
  cursor: pointer;
  transition: color 0.3s ease, box-shadow 0.3s ease;
}

.ad__callout:is(.is-tr, .is-br) .ad__callout-btn {
  flex-direction: row-reverse;
}

.ad__callout-num {
  color: var(--olive);
  font: 600 var(--doma-fs-xs) / 1 var(--mono);
}

.ad__callout-text {
  display: grid;
  gap: 0.2rem;
}

.ad__callout-value {
  font-size: var(--doma-fs-xl);
  font-weight: 700;
  line-height: 0.9;
  letter-spacing: -0.05em;
}

.ad__callout-caption {
  font-size: var(--doma-fs-sm);
  font-weight: 600;
  line-height: 1.25;
}

.ad__callout.is-active .ad__callout-btn {
  box-shadow: inset 0 0 0 1px var(--olive);
}

.ad__callout-btn:focus-visible {
  outline: 1px solid var(--ink);
  outline-offset: 3px;
}

/* ===== Условия ===== */
.ad__list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.ad__term {
  display: grid;
  grid-template-columns: 2.25rem minmax(0, 1fr);
  column-gap: 0.75rem;
  padding-block: var(--doma-space-md);
  border-block-end: 1px solid var(--hair);
}

.ad__term-num {
  grid-row: span 2;
  padding-block-start: 0.4em;
  color: var(--muted);
  font: 500 var(--doma-fs-xs) / 1 var(--mono);
}

.ad__term-accent {
  margin: 0;
  font-weight: 700;
  line-height: 0.85;
  letter-spacing: -0.06em;
}

.ad__term-accent.is-figure {
  font-size: clamp(3.5rem, 1.2rem + 5vw, 7.5rem);
}

.ad__term-accent.is-figure span {
  margin-inline-start: 0.03em;
  color: var(--olive);
  font-size: 0.55em;
  font-weight: 500;
}

.ad__term-accent.is-word {
  font-size: clamp(2.2rem, 0.9rem + 2.8vw, 4.75rem);
  letter-spacing: -0.05em;
}

.ad__term-caption {
  margin: 0.75rem 0 0;
  color: var(--muted);
  font: 500 var(--doma-fs-sm) / 1.35 var(--mono);
  letter-spacing: -0.01em;
}

.ad__notes {
  margin-block-start: var(--doma-space-lg);
  font-family: var(--mono);
}

/* ===== Мобильные и планшеты: одна колонка, выноски — список ===== */
@media (max-width: 899px) {
  .ad__grid {
    grid-template-columns: 1fr;
  }

  .ad__stage {
    aspect-ratio: auto;
    display: grid;
    gap: var(--doma-space-sm);
    padding-block-start: var(--doma-space-sm);
    background-size: 5% 1.5rem, 5% 1.5rem;
  }

  .ad__plate {
    position: relative;
    inset: auto;
    block-size: auto;
    aspect-ratio: 1672 / 941;
  }

  .ad__axis,
  .ad__leaders,
  .ad__dot {
    display: none;
  }

  .ad__callouts {
    display: grid;
    border-block-start: 1px solid var(--hair);
  }

  .ad__callout,
  .ad__callout.is-tl,
  .ad__callout.is-tr,
  .ad__callout.is-br {
    position: static;
    max-inline-size: none;
    justify-content: flex-start;
    text-align: start;
    border-block-end: 1px solid var(--hair);
  }

  .ad__callout-btn,
  .ad__callout:is(.is-tr, .is-br) .ad__callout-btn {
    flex: 1;
    flex-direction: row;
    padding: 0.9rem 0.5rem;
    background: transparent;
  }
}

/* ===== Появление ===== */
.ad.is-armed .ad__plate {
  clip-path: inset(0 0 100% 0 round 2px);
  opacity: 0;
}

.ad.is-armed.is-in .ad__plate {
  clip-path: inset(0 0 0 0 round 2px);
  opacity: 1;
  transition:
    clip-path 1.6s var(--ease),
    opacity 1.2s ease;
}

/* non-scaling-stroke: штрих считается в пикселях экрана, 3000px длиннее любой выноски */
.ad.is-armed .ad__leaders path {
  stroke-dasharray: 3000px;
  stroke-dashoffset: 3000px;
}

.ad.is-armed .ad__bounds {
  opacity: 0;
}

.ad.is-armed.is-in .ad__bounds {
  opacity: 1;
  transition: opacity 0.8s ease 0.9s;
}

.ad.is-armed.is-in .ad__leaders path {
  stroke-dashoffset: 0;
  transition:
    stroke-dashoffset 1.6s var(--ease) calc(1s + var(--i) * 0.2s),
    stroke 0.3s ease;
}

.ad.is-armed :is(.ad__dot, .ad__callout, .ad__term) {
  opacity: 0;
}

.ad.is-armed .ad__term {
  transform: translateY(1rem);
}

.ad.is-armed.is-in :is(.ad__dot, .ad__callout) {
  opacity: 1;
  transition: opacity 0.6s ease calc(1.6s + var(--i) * 0.2s);
}

.ad.is-armed.is-in .ad__term {
  opacity: 1;
  transform: none;
  transition:
    opacity 0.8s var(--doma-ease-out) calc(0.3s + var(--i) * 0.15s),
    transform 0.9s var(--doma-ease-out) calc(0.3s + var(--i) * 0.15s);
}

@media (prefers-reduced-motion: reduce) {
  .ad__layer,
  .ad__bounds rect,
  .ad__leaders path,
  .ad__dot,
  .ad__callout-btn {
    transition: none !important;
  }

  .ad.is-armed .ad__leaders path {
    stroke-dashoffset: 0 !important;
  }

  .ad.is-armed :is(.ad__plate, .ad__bounds, .ad__dot, .ad__callout, .ad__term) {
    clip-path: none !important;
    opacity: 1 !important;
    transform: none !important;
  }
}
</style>
