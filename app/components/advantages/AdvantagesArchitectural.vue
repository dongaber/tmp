<script setup lang="ts">
/**
 * Architectural — лист рабочего чертежа.
 * - Рамка листа с координатной сеткой (А–Г / 1–6) по полям.
 * - В поле чертежа — линейный рендер дома; строительные преимущества
 *   подписаны выносками с номерами позиций, как спецификация.
 * - Финансовые условия собраны в «штамп» — таблицу в правом нижнем углу.
 * На узких экранах выноски превращаются в нумерованную легенду под чертежом,
 * штамп — в таблицу на всю ширину. Моноширинный шрифт, синие чернила.
 */
import '@fontsource-variable/manrope'
import '@fontsource-variable/jetbrains-mono'
import { computed, ref, useId } from 'vue'
import type { Advantage } from '~/types/advantage'
import { ADVANTAGE_CATEGORIES, ADVANTAGES_COPY } from '~/data/advantages'
import { HERO_HOUSE, renderSources } from '~/data/hero'
import { formatValue, pad2, useAdvantages } from '~/composables/advantages/useAdvantages'
import { useInView } from '~/composables/advantages/useInView'
import AdvantageGlyph from '~/components/advantages/AdvantageGlyph.vue'
import AdvantageNotes from '~/components/advantages/AdvantageNotes.vue'
import AdvantageNoteRef from '~/components/advantages/AdvantageNoteRef.vue'

const props = defineProps<{ advantages?: readonly Advantage[] }>()
const titleId = `${useId()}-title`
const { byCategory, footnotes, noteId, refId } = useAdvantages(() => props.advantages)

const finance = computed(() => byCategory('finance'))
const construction = computed(() => byCategory('construction'))
const label = (id: 'finance' | 'construction') => ADVANTAGE_CATEGORIES.find((c) => c.id === id)!.label

/**
 * Чертёж — линейный рендер дома (временный ресурс). Точки выносок заданы
 * в долях кадра и привязаны к позиции в списке, а не к id: при замене
 * чертежа их нужно перепроверить.
 */
const DRAWING = renderSources(HERO_HOUSE.stages.wireframe.name)
const ANCHORS = [
  { x: 0.3, y: 0.42, side: 'left' },
  { x: 0.56, y: 0.27, side: 'right' },
  { x: 0.74, y: 0.62, side: 'right' },
  { x: 0.16, y: 0.7, side: 'left' },
] as const
const callouts = computed(() => construction.value.map((a, i) => ({ item: a, pos: i + 1, anchor: ANCHORS[i] })))
/** Выноски — только для позиций, у которых есть точка на чертеже; в спецификации — все. */
const pins = computed(() => callouts.value.filter((c) => c.anchor).map((c) => ({ ...c, anchor: c.anchor! })))

const COLS = ['А', 'Б', 'В', 'Г']
const ROWS = [1, 2, 3, 4, 5, 6]

const root = ref<HTMLElement | null>(null)
const { armed, inView } = useInView(root, { rootMargin: '0px 0px -25% 0px' })
</script>

<template>
  <section ref="root" class="aa" :class="{ 'is-armed': armed, 'is-in': inView }" :aria-labelledby="titleId">
    <div class="aa__inner">
      <div class="aa__sheet">
        <!-- поля с координатами -->
        <div class="aa__ruler aa__ruler--top" aria-hidden="true">
          <span v-for="n in ROWS" :key="n">{{ n }}</span>
        </div>
        <div class="aa__ruler aa__ruler--side" aria-hidden="true">
          <span v-for="c in COLS" :key="c">{{ c }}</span>
        </div>

        <div class="aa__field">
          <header class="aa__head">
            <p class="aa__kicker">Лист 03 · Преимущества</p>
            <h2 :id="titleId" class="aa__title">{{ ADVANTAGES_COPY.title }}</h2>
          </header>

          <!-- ===== Чертёж с выносками ===== -->
          <div v-if="construction.length" class="aa__drawing">
            <h3 :id="`${titleId}-c`" class="aa__section-label">{{ label('construction') }}</h3>

            <figure class="aa__figure">
              <picture class="aa__plan">
                <source type="image/avif" :srcset="DRAWING.avif" sizes="(max-width: 1199px) 92vw, 60vw">
                <source type="image/webp" :srcset="DRAWING.webp" sizes="(max-width: 1199px) 92vw, 60vw">
                <img
                  :src="DRAWING.fallback"
                  :width="HERO_HOUSE.width"
                  :height="HERO_HOUSE.height"
                  alt=""
                  loading="lazy"
                  decoding="async"
                >
              </picture>

              <span
                v-for="c in pins"
                :key="c.item.id"
                class="aa__pin"
                :class="`is-${c.anchor.side}`"
                :style="{ left: `${c.anchor.x * 100}%`, top: `${c.anchor.y * 100}%`, '--i': c.pos }"
                aria-hidden="true"
              >
                <span class="aa__pin-dot" />
                <span class="aa__pin-leader" />
                <span class="aa__pin-num">{{ c.pos }}</span>
              </span>
            </figure>
          </div>

          <!-- спецификация позиций чертежа -->
          <ol v-if="construction.length" class="aa__spec" :aria-labelledby="`${titleId}-c`">
            <li v-for="c in callouts" :key="c.item.id" class="aa__spec-row" :style="{ '--i': c.pos }">
              <span class="aa__spec-pos" aria-hidden="true">{{ c.pos }}</span>
              <AdvantageGlyph class="aa__glyph" :name="c.item.icon" />
              <p class="aa__spec-title">
                {{ c.item.value ? `${c.item.title} ${formatValue(c.item)}` : c.item.title }}
                <AdvantageNoteRef :item="c.item" :href="noteId(c.item)" :ref-id="refId(c.item)" />
              </p>
              <p v-if="c.item.description" class="aa__spec-desc">{{ c.item.description }}</p>
            </li>
          </ol>

          <!-- ===== Штамп: финансовые условия ===== -->
          <section v-if="finance.length" class="aa__stamp" :aria-labelledby="`${titleId}-f`">
            <h3 :id="`${titleId}-f`" class="aa__stamp-head">
              <span>{{ label('finance') }}</span>
              <span aria-hidden="true">ДОМА</span>
            </h3>
            <table class="aa__table">
              <caption class="doma-sr-only">{{ label('finance') }}: условия</caption>
              <thead class="doma-sr-only">
                <tr><th scope="col">№</th><th scope="col">Условие</th><th scope="col">Значение</th></tr>
              </thead>
              <tbody>
                <tr v-for="a in finance" :key="a.id">
                  <td class="aa__cell-num">{{ pad2(a.index) }}</td>
                  <th scope="row" class="aa__cell-name">
                    {{ a.title }}<AdvantageNoteRef :item="a" :href="noteId(a)" :ref-id="refId(a)" />
                    <span v-if="a.description && !a.value" class="aa__cell-desc">{{ a.description }}</span>
                  </th>
                  <td class="aa__cell-value">
                    <template v-if="a.value">
                      <strong>{{ formatValue(a) }}</strong>
                      <span v-if="a.description" class="aa__cell-desc">{{ a.description }}</span>
                    </template>
                    <span v-else aria-label="нет числового значения">—</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </section>

          <AdvantageNotes class="aa__notes" :notes="footnotes" />
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.aa {
  --paper: #eef0f2;
  --ink: var(--doma-ink-700);
  --ink-soft: rgb(31 61 138 / 0.62);
  --line: rgb(31 61 138 / 0.28);
  --grid: rgb(31 61 138 / 0.07);
  --mono: 'JetBrains Mono Variable', 'JetBrains Mono', var(--doma-font-mono);
  --rail: clamp(1.25rem, 0.9rem + 0.8vw, 2rem);

  background: var(--paper);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.aa__inner {
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-lg) var(--doma-gutter);
}

/* ===== Лист ===== */
.aa__sheet {
  position: relative;
  display: grid;
  grid-template-columns: var(--rail) minmax(0, 1fr);
  grid-template-rows: var(--rail) auto;
  border: 1px solid var(--ink);
  background:
    linear-gradient(var(--grid) 1px, transparent 1px) 0 0 / 24px 24px,
    linear-gradient(90deg, var(--grid) 1px, transparent 1px) 0 0 / 24px 24px;
}

.aa__ruler {
  display: grid;
  color: var(--ink-soft);
  font: 500 10px/1 var(--mono);
}

.aa__ruler span {
  display: grid;
  place-items: center;
}

.aa__ruler--top {
  grid-column: 2;
  grid-row: 1;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  border-block-end: 1px solid var(--ink);
}

.aa__ruler--top span + span,
.aa__ruler--side span + span {
  border-inline-start: 1px solid var(--line);
}

.aa__ruler--side {
  grid-column: 1;
  grid-row: 2;
  grid-auto-rows: 1fr;
  border-inline-end: 1px solid var(--ink);
}

.aa__ruler--side span + span {
  border-inline-start: 0;
  border-block-start: 1px solid var(--line);
}

.aa__field {
  grid-column: 2;
  grid-row: 2;
  display: grid;
  grid-template-columns: minmax(0, 8fr) minmax(0, 4fr);
  grid-template-rows: auto 1fr auto auto;
  grid-template-areas:
    'head    spec'
    'drawing spec'
    'drawing stamp'
    'notes   notes';
  gap: var(--doma-space-md) var(--doma-space-lg);
  padding: clamp(1rem, 0.5rem + 2vw, 3.5rem);
}

.aa__head {
  grid-area: head;
  display: grid;
  gap: 0.6rem;
}

.aa__kicker,
.aa__section-label {
  margin: 0;
  color: var(--ink-soft);
  font: 500 var(--doma-fs-xs) / 1.2 var(--mono);
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.aa__title {
  max-inline-size: 18ch;
  margin: 0;
  font-size: var(--doma-fs-xl);
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.035em;
  text-wrap: balance;
}

/* ===== Чертёж ===== */
.aa__drawing {
  grid-area: drawing;
  display: grid;
  align-content: center;
  gap: var(--doma-space-sm);
}

.aa__figure {
  position: relative;
  margin: 0;
  aspect-ratio: 1672 / 941;
}

.aa__plan {
  position: absolute;
  inset: 0;
  display: block;
}

.aa__plan img {
  inline-size: 100%;
  block-size: 100%;
  object-fit: contain;
  /* серые линии рендера → синие чернила */
  filter: grayscale(1) sepia(1) hue-rotate(190deg) saturate(2.4) brightness(0.9) contrast(1.9);
  mix-blend-mode: multiply;
}

/* выноска: точка на объекте, линия, номер позиции в круге */
.aa__pin {
  --len: clamp(1.75rem, 0.5rem + 4vw, 6rem);

  position: absolute;
  display: flex;
  align-items: center;
  translate: -0.25rem -50%;
}

.aa__pin.is-left {
  flex-direction: row-reverse;
  translate: calc(-100% + 0.25rem) -50%;
}

.aa__pin-dot {
  inline-size: 0.5rem;
  block-size: 0.5rem;
  border-radius: 50%;
  background: var(--ink);
}

.aa__pin-leader {
  inline-size: var(--len);
  block-size: 1px;
  background: var(--ink);
  transform-origin: left;
}

.aa__pin.is-left .aa__pin-leader {
  transform-origin: right;
}

.aa__pin-num {
  display: grid;
  place-items: center;
  inline-size: 1.75rem;
  block-size: 1.75rem;
  border: 1px solid var(--ink);
  border-radius: 50%;
  background: var(--paper);
  font: 600 12px/1 var(--mono);
}

/* спецификация позиций */
.aa__spec {
  grid-area: spec;
  align-self: start;
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
  border-block-start: 1px solid var(--ink);
}

.aa__spec-row {
  display: grid;
  grid-template-columns: 1.75rem 1.5rem minmax(0, 1fr);
  align-items: center;
  column-gap: 0.75rem;
  padding-block: 0.85rem;
  border-block-end: 1px solid var(--line);
}

.aa__spec-pos {
  display: grid;
  place-items: center;
  inline-size: 1.75rem;
  block-size: 1.75rem;
  border: 1px solid var(--ink);
  border-radius: 50%;
  font: 600 12px/1 var(--mono);
}

.aa__glyph {
  font-size: 1rem;
  color: var(--ink-soft);
}

.aa__spec-title {
  margin: 0;
  font-size: var(--doma-fs-md);
  font-weight: 600;
  line-height: 1.2;
}

.aa__spec-desc {
  grid-column: 3;
  margin: 0.2rem 0 0;
  color: var(--ink-soft);
  font-size: var(--doma-fs-sm);
}

/* ===== Штамп ===== */
.aa__stamp {
  grid-area: stamp;
  align-self: end;
  border: 1px solid var(--ink);
  background: var(--paper);
  font-family: var(--mono);
}

.aa__stamp-head {
  display: flex;
  justify-content: space-between;
  margin: 0;
  padding: 0.6rem 0.8rem;
  border-block-end: 1px solid var(--ink);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.aa__table {
  inline-size: 100%;
  border-collapse: collapse;
  font-size: var(--doma-fs-xs);
}

.aa__table tr + tr {
  border-block-start: 1px solid var(--line);
}

.aa__table :is(td, th) {
  padding: 0.7rem 0.8rem;
  text-align: start;
  vertical-align: top;
}

.aa__cell-num {
  inline-size: 2.5rem;
  border-inline-end: 1px solid var(--line);
  color: var(--ink-soft);
}

.aa__cell-name {
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
  font-size: var(--doma-fs-sm);
  font-weight: 600;
}

.aa__cell-value {
  inline-size: 6.5rem;
  border-inline-start: 1px solid var(--line);
  text-align: end !important;
  white-space: nowrap;
}

.aa__cell-value strong {
  display: block;
  font-size: var(--doma-fs-lg);
  font-weight: 600;
  line-height: 1;
}

.aa__cell-desc {
  display: block;
  margin-block-start: 0.25rem;
  color: var(--ink-soft);
  font-family: var(--mono);
  font-size: var(--doma-fs-xs);
  font-weight: 400;
}

.aa__notes {
  grid-area: notes;
  align-self: end;
  font-family: var(--mono);
}

/* ===== Адаптив ===== */
@media (max-width: 1199px) {
  .aa__field {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    grid-template-rows: auto;
    grid-template-areas:
      'head    head'
      'drawing drawing'
      'spec    stamp'
      'notes   notes';
  }
}

@media (max-width: 767px) {
  .aa__field {
    grid-template-columns: 1fr;
    grid-template-areas:
      'head'
      'drawing'
      'spec'
      'stamp'
      'notes';
  }

  .aa__pin {
    --len: 1.25rem;
  }

  .aa__pin-num {
    inline-size: 1.4rem;
    block-size: 1.4rem;
    font-size: 10px;
  }
}

@media (max-width: 479px) {
  .aa__sheet {
    grid-template-columns: 0 minmax(0, 1fr);
  }

  .aa__ruler--side {
    visibility: hidden;
  }

  .aa__cell-value {
    inline-size: auto;
  }
}

/* ===== Появление: чертёж «вычерчивается» ===== */
.aa.is-armed .aa__plan {
  clip-path: inset(0 100% 0 0);
}

.aa.is-armed :is(.aa__pin, .aa__spec-row) {
  opacity: 0;
}

.aa.is-armed .aa__pin-leader {
  transform: scaleX(0);
}

.aa.is-armed.is-in .aa__plan {
  clip-path: inset(0 0 0 0);
  transition: clip-path 1.6s var(--doma-ease-in-out);
}

.aa.is-armed.is-in :is(.aa__pin, .aa__spec-row) {
  opacity: 1;
  transition: opacity 0.5s ease calc(1s + var(--i) * 0.15s);
}

.aa.is-armed.is-in .aa__pin-leader {
  transform: none;
  transition: transform 0.6s var(--doma-ease-out) calc(1.1s + var(--i) * 0.15s);
}

@media (prefers-reduced-motion: reduce) {
  .aa.is-armed .aa__plan {
    clip-path: none;
  }

  .aa.is-armed :is(.aa__pin, .aa__spec-row, .aa__pin-leader) {
    opacity: 1;
    transform: none;
    transition: none;
  }
}
</style>
