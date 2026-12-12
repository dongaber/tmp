<script setup lang="ts">
/**
 * Architectural Bento — асимметричная мозаика на 12 колонок в языке
 * HeroMonumental / HeroLiving: молочный фон, графит, оливковый акцент,
 * натуральное дерево.
 *
 * Композиция (desktop) держится на общей вертикали — линии 8-й колонки:
 *   ┌──────────────── 01 ───────────┬──────── 02 ────────┐
 *   │ Сначала результат (2 ряда)    ├──── 03 ────┬─ 04 ──┤
 *   ├────── 05 ──────┬──── 06 ──────┼──────── 07 ────────┤
 *   │ чертёж         │ 5            │ дерево (фото)      │
 *   └────────────────┴──────────────┴────────────────────┘
 * Планшет — 6 колонок, мобильные — одна колонка в том же порядке.
 *
 * Движение: карточки появляются по очереди при входе в viewport, фото
 * раскрываются clip-path, лёгкий параллакс изображений (rAF по scroll),
 * деликатный hover. Числа не анимируются. Reduced motion — всё статично.
 */
import '@fontsource-variable/manrope'
import { computed, onBeforeUnmount, onMounted, ref, useId } from 'vue'
import type { Advantage, AdvantageView } from '~/types/advantage'
import { ADVANTAGES_BENTO_COPY as COPY } from '~/data/advantages'
import { formatValue, pad2, useAdvantages } from '~/composables/advantages/useAdvantages'
import { useInView } from '~/composables/advantages/useInView'
import ProjectPicture from '~/components/projects/ProjectPicture.vue'
import AdvantageNotes from '~/components/advantages/AdvantageNotes.vue'
import AdvantageNoteRef from '~/components/advantages/AdvantageNoteRef.vue'

const props = defineProps<{ advantages?: readonly Advantage[] }>()
const titleId = `${useId()}-title`
const { items, footnotes, noteId, refId } = useAdvantages(() => props.advantages)

/** Роль карточки в композиции; неизвестные id получают нейтральную плитку. */
const LAYOUT: Record<string, string> = {
  postpay: 'lead',
  installment: 'zero',
  'family-mortgage': 'family',
  'preferential-mortgage': 'pref',
  documentation: 'docs',
  warranty: 'warranty',
  materials: 'materials',
}
const cards = computed(() =>
  items.value.map((a) => ({ ...a, role: LAYOUT[a.id] ?? 'generic', copy: COPY.cards[a.id] ?? {} })),
)

/** Подпись для скринридера: всё условие одной фразой. */
const spoken = (a: AdvantageView) => (a.value ? `${a.title} — ${formatValue(a)}` : a.title)

/* ---------- Появление ---------- */
const grid = ref<HTMLElement | null>(null)
const { armed, inView } = useInView(grid, { rootMargin: '0px 0px -10% 0px' })

/* ---------- Параллакс изображений ---------- */
let raf = 0
let medias: HTMLElement[] = []

function updateParallax() {
  raf = 0
  const vh = window.innerHeight
  for (const el of medias) {
    const r = el.getBoundingClientRect()
    if (r.bottom < -100 || r.top > vh + 100) continue
    // -1 … 1: положение центра карточки относительно центра экрана
    const p = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh))
    el.style.setProperty('--py', p.toFixed(3))
  }
}

const onScroll = () => {
  if (!raf) raf = requestAnimationFrame(updateParallax)
}

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  medias = [...(grid.value?.querySelectorAll<HTMLElement>('[data-parallax]') ?? [])]
  if (!medias.length) return
  updateParallax()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
  if (raf) cancelAnimationFrame(raf)
})
</script>

<template>
  <section class="ab" :aria-labelledby="titleId">
    <div class="ab__inner">
      <header class="ab__head">
        <p class="ab__eyebrow">{{ COPY.eyebrow }}</p>
        <h2 :id="titleId" class="ab__title">
          <span v-for="line in COPY.title" :key="line" class="ab__title-line">{{ line }}</span>
        </h2>
        <p class="ab__lead">{{ COPY.lead }}</p>
      </header>

      <ul ref="grid" class="ab__grid" :class="{ 'is-armed': armed, 'is-in': inView }">
        <li
          v-for="(a, i) in cards"
          :key="a.id"
          class="ab__card"
          :class="`is-${a.role}`"
          :style="{ '--i': i }"
        >
          <!-- 01 — Постоплата: тёмный оливковый, линейная графика -->
          <template v-if="a.role === 'lead'">
            <svg class="ab__lines" viewBox="0 0 400 300" preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
              <path d="M40 300V170L200 60l160 110v130" />
              <path d="M200 60v240" />
              <path d="M0 300h400" />
              <path d="M110 300v-78h52v78" />
              <path d="M238 196h70v52h-70z" />
            </svg>
            <span class="ab__num" aria-hidden="true">{{ pad2(a.index) }}</span>
            <div class="ab__body">
              <h3 class="ab__headline">
                {{ a.copy.headline ?? a.title }}<AdvantageNoteRef :item="a" :href="noteId(a)" :ref-id="refId(a)" />
              </h3>
              <p class="ab__caption">{{ a.copy.caption ?? a.description }}</p>
            </div>
          </template>

          <!-- 05 — Документация: чертёж с размерными линиями -->
          <template v-else-if="a.role === 'docs'">
            <span class="ab__num" aria-hidden="true">{{ pad2(a.index) }}</span>
            <div v-if="a.image" class="ab__drawing" data-parallax>
              <div class="ab__drawing-inner">
                <ProjectPicture :image="a.image" fit="contain" decorative sizes="(max-width: 1023px) 90vw, 34vw" />
                <svg class="ab__dims" viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M8 55h84M8 53v4M92 53v4" />
                  <path d="M96 12v40M94 12h4M94 52h4" />
                </svg>
              </div>
            </div>
            <div class="ab__body">
              <h3 class="ab__headline">
                {{ a.copy.headline ?? a.title }}<AdvantageNoteRef :item="a" :href="noteId(a)" :ref-id="refId(a)" />
              </h3>
              <p class="ab__caption">{{ a.copy.caption ?? a.description }}</p>
            </div>
          </template>

          <!-- 07 — Материалы: крупное фото древесины -->
          <template v-else-if="a.role === 'materials'">
            <div v-if="a.image" class="ab__photo" data-parallax>
              <div class="ab__photo-crop">
                <ProjectPicture :image="a.image" decorative sizes="(max-width: 1023px) 260vw, 120vw" />
              </div>
            </div>
            <span class="ab__num" aria-hidden="true">{{ pad2(a.index) }}</span>
            <div class="ab__body">
              <h3 class="ab__headline">
                {{ a.copy.headline ?? a.title }}<AdvantageNoteRef :item="a" :href="noteId(a)" :ref-id="refId(a)" />
              </h3>
              <p v-if="a.copy.caption ?? a.description" class="ab__caption">{{ a.copy.caption ?? a.description }}</p>
            </div>
          </template>

          <!-- 02, 03, 04, 06 — числа -->
          <template v-else>
            <span class="ab__num" aria-hidden="true">{{ pad2(a.index) }}</span>
            <p v-if="a.copy.accent" class="ab__accent" aria-hidden="true">{{ a.copy.accent }}</p>
            <div class="ab__body">
              <p v-if="a.value" class="ab__figure" aria-hidden="true">
                <span>{{ a.value }}</span><small v-if="a.role !== 'warranty'">{{ a.unit }}</small>
              </p>
              <h3 class="ab__caption ab__caption--title">
                <span aria-hidden="true">{{ a.copy.caption ?? a.title }}</span>
                <span class="doma-sr-only">{{ spoken(a) }}{{ a.copy.accent ? `, ${a.copy.accent}` : '' }}</span>
                <AdvantageNoteRef :item="a" :href="noteId(a)" :ref-id="refId(a)" />
              </h3>
            </div>
          </template>
        </li>
      </ul>

      <AdvantageNotes class="ab__notes" :notes="footnotes" />
    </div>
  </section>
</template>

<style scoped>
.ab {
  --bg: #f5f3ee;
  --ink: #242824;
  --olive: #68725b;
  --olive-deep: #4a5240;
  --wood: #ddd2bf;
  --wood-soft: #e9e2d4;
  --card: #ecebe5;
  --muted: rgb(36 40 36 / 0.6);
  --radius: clamp(10px, 0.5rem + 0.4vw, 18px);
  --gap: clamp(0.5rem, 0.3rem + 0.55vw, 1rem);
  --pad: clamp(1.1rem, 0.6rem + 1.4vw, 2.5rem);
  --ease: cubic-bezier(0.65, 0, 0.35, 1);

  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.ab__inner {
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-xl) var(--doma-gutter);
}

/* ===== Шапка на 12 колонках ===== */
.ab__head {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: var(--doma-space-sm) var(--gap);
  align-items: end;
  margin-block-end: var(--doma-space-lg);
}

.ab__eyebrow {
  grid-column: 1 / -1;
  margin: 0;
  color: var(--olive);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.ab__title {
  grid-column: 1 / 9;
  margin: 0;
  font-size: clamp(2.3rem, 1rem + 4vw, 6.75rem);
  font-weight: 700;
  line-height: 0.92;
  letter-spacing: -0.055em;
}

.ab__title-line {
  display: block;
}

.ab__title-line + .ab__title-line {
  color: var(--olive);
}

.ab__lead {
  grid-column: 9 / -1;
  max-inline-size: 36ch;
  margin: 0;
  padding-block-end: 0.4em;
  color: var(--muted);
  font-size: var(--doma-fs-md);
  line-height: 1.5;
}

@media (max-width: 1023px) {
  .ab__title,
  .ab__lead {
    grid-column: 1 / -1;
  }
}

/* ===== Сетка ===== */
.ab__grid {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  grid-template-rows:
    minmax(clamp(12rem, 8rem + 7vw, 20rem), auto)
    minmax(clamp(12rem, 8rem + 7vw, 20rem), auto)
    minmax(clamp(24rem, 14rem + 16vw, 42rem), auto);
  gap: var(--gap);
  margin: 0;
  padding: 0;
  list-style: none;
}

.ab__card {
  container-type: inline-size;
  position: relative;
  display: flex;
  flex-direction: column;
  min-inline-size: 0;
  padding: var(--pad);
  border-radius: var(--radius);
  background: var(--card);
  overflow: hidden;
  isolation: isolate;
}

.is-lead { grid-column: 1 / 8; grid-row: 1 / 3; }
.is-zero { grid-column: 8 / 13; grid-row: 1; }
.is-family { grid-column: 8 / 11; grid-row: 2; }
.is-pref { grid-column: 11 / 13; grid-row: 2; }
.is-docs { grid-column: 1 / 5; grid-row: 3; }
.is-warranty { grid-column: 5 / 8; grid-row: 3; }
.is-materials { grid-column: 8 / 13; grid-row: 3; }
.is-generic { grid-column: span 4; }

@media (max-width: 1023px) {
  .ab__grid {
    grid-template-columns: repeat(6, minmax(0, 1fr));
    grid-template-rows: none;
    grid-auto-rows: minmax(13rem, auto);
  }

  .ab__card { grid-row: auto; }
  .is-lead { grid-column: 1 / -1; min-block-size: 24rem; }
  .is-zero,
  .is-family { grid-column: span 3; }
  .is-pref { grid-column: span 2; }
  .is-docs { grid-column: span 4; }
  .is-warranty { grid-column: span 2; }
  .is-materials { grid-column: span 4; min-block-size: 22rem; }
  .is-generic { grid-column: span 3; }
}

/* мобильные: последовательная вертикальная композиция */
@media (max-width: 639px) {
  .ab__grid {
    grid-template-columns: 1fr;
    grid-auto-rows: auto;
  }

  .ab__card,
  .is-lead,
  .is-zero,
  .is-family,
  .is-pref,
  .is-docs,
  .is-warranty,
  .is-materials,
  .is-generic {
    grid-column: 1 / -1;
    min-block-size: 0;
  }

  .is-lead { min-block-size: 22rem; }
  .is-materials { min-block-size: 24rem; }

  /* карточка выше и уже — кадр сдвигается вниз, к обшивке */
  .ab__photo-crop {
    inline-size: 420%;
    inset-inline-start: -260%;
    inset-block-start: calc(-185% + var(--py, 0) * -6%);
  }
}

/* ===== Общие элементы ===== */
.ab__num {
  position: relative;
  z-index: 1;
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.08em;
  font-variant-numeric: tabular-nums;
  opacity: 0.55;
}

.ab__body {
  position: relative;
  z-index: 1;
  display: grid;
  gap: 0.5rem;
  margin-block-start: auto;
}

.ab__headline {
  margin: 0;
  font-size: var(--doma-fs-xl);
  font-weight: 700;
  line-height: 0.98;
  letter-spacing: -0.045em;
  text-wrap: balance;
}

.ab__caption {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-md);
  line-height: 1.35;
}

.ab__caption--title {
  color: inherit;
  font-weight: 600;
  letter-spacing: -0.015em;
}

/* ===== 01 — Постоплата ===== */
.is-lead {
  background: var(--olive-deep);
  color: var(--bg);
}

.is-lead .ab__headline {
  max-inline-size: 9ch;
  font-size: clamp(2.6rem, 13cqi, 8.5rem);
  line-height: 0.9;
}

.is-lead .ab__body {
  gap: 1rem;
}

.is-lead .ab__caption {
  color: rgb(245 243 238 / 0.72);
  font-size: var(--doma-fs-lg);
}

.ab__lines {
  position: absolute;
  inset-block-start: var(--pad);
  inset-inline-end: var(--pad);
  inline-size: min(46%, 26rem);
  max-block-size: 42%;
  block-size: auto;
  fill: none;
  stroke: rgb(245 243 238 / 0.22);
  stroke-width: 1;
  transition: transform 1.2s var(--doma-ease-out);
}

.ab__lines path {
  vector-effect: non-scaling-stroke;
}

/* ===== Числа ===== */
.ab__figure {
  display: flex;
  align-items: baseline;
  margin: 0 0 0.35rem;
  font-weight: 700;
  line-height: 0.78;
  letter-spacing: -0.075em;
  white-space: nowrap;
}

.ab__figure small {
  margin-inline-start: 0.04em;
  font-size: 0.45em;
  font-weight: 500;
  letter-spacing: -0.04em;
}

.is-zero {
  background: var(--wood-soft);
}

.is-zero .ab__figure {
  font-size: clamp(6rem, 52cqi, 22rem);
}

.is-family .ab__figure,
.is-pref .ab__figure {
  font-size: clamp(4.5rem, 50cqi, 11rem);
}

/* «до 30 лет» — оливковая плашка в углу */
.ab__accent {
  position: absolute;
  inset-block-start: var(--pad);
  inset-inline-end: var(--pad);
  z-index: 1;
  margin: 0;
  padding: 0.4em 0.8em;
  border-radius: 999px;
  background: var(--olive);
  color: var(--bg);
  font-size: var(--doma-fs-sm);
  font-weight: 600;
  white-space: nowrap;
}

/* 04 — минимальная композиция: без заливки, тонкая рамка */
.is-pref {
  background: transparent;
  box-shadow: inset 0 0 0 1px rgb(36 40 36 / 0.16);
}

.is-pref .ab__figure {
  font-weight: 300;
}

.is-pref .ab__caption {
  font-size: var(--doma-fs-sm);
}

/* 06 — гарантия: цифра на всю ширину */
.is-warranty {
  background: var(--ink);
  color: var(--bg);
}

.is-warranty .ab__figure {
  font-size: clamp(9rem, 95cqi, 30rem);
  font-weight: 600;
  line-height: 0.72;
  letter-spacing: -0.09em;
}

.is-warranty .ab__caption {
  color: var(--bg);
}

/* ===== 05 — чертёж ===== */
.is-docs {
  background: var(--wood-soft);
}

.ab__drawing {
  position: relative;
  flex: 1 1 auto;
  min-block-size: 12rem;
  margin-block: var(--doma-space-sm);
}

.ab__drawing-inner {
  position: absolute;
  inset: -6% 0;
  transform: translate3d(0, calc(var(--py, 0) * -4%), 0);
}

.ab__drawing-inner :deep(.pp) {
  position: absolute;
  inset: 0;
}

.ab__dims {
  position: absolute;
  inset: 0;
  inline-size: 100%;
  block-size: 100%;
  fill: none;
  stroke: var(--olive);
  stroke-width: 1;
}

.ab__dims path {
  vector-effect: non-scaling-stroke;
}

/* ===== 07 — материалы ===== */
.is-materials {
  background: #6b5a43;
  color: var(--bg);
}

.ab__photo {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
}

/*
 * ВРЕМЕННЫЙ кадр: фрагмент деревянной обшивки фасада с рендера
 * house-realistic (≈ 52–86% по ширине, 40–78% по высоте). Заменить
 * фотографией древесины/материалов — тогда .ab__photo-crop не нужен.
 */
.ab__photo-crop {
  position: absolute;
  inline-size: 294%;
  block-size: 290%;
  inset-inline-start: -153%;
  inset-block-start: calc(-112% + var(--py, 0) * -6%);
  transition: scale 1.4s var(--doma-ease-out);
}

.ab__photo-crop :deep(.pp) {
  position: absolute;
  inset: 0;
}

/* контраст для текста поверх фото — без градиента: ровная тёмная подложка снизу */
.is-materials .ab__body {
  margin-inline: calc(-1 * var(--pad));
  margin-block-end: calc(-1 * var(--pad));
  padding: var(--pad);
  background: rgb(36 40 36 / 0.82);
  backdrop-filter: blur(6px);
}

.is-materials .ab__headline {
  font-size: clamp(2rem, 9cqi, 5.5rem);
}

.is-materials .ab__num {
  color: var(--bg);
  opacity: 0.85;
}

/* ===== Hover: деликатно ===== */
@media (hover: hover) {
  .ab__card {
    transition: background-color 0.5s ease;
  }

  .is-lead:hover .ab__lines {
    transform: translateY(-0.5rem);
  }

  .is-materials:hover .ab__photo-crop {
    scale: 1.03;
  }

  .is-pref:hover {
    background: var(--wood-soft);
  }

  .is-zero:hover,
  .is-docs:hover {
    background: var(--wood);
  }
}

.ab__notes {
  margin-block-start: var(--doma-space-md);
}

/* ===== Последовательное появление и раскрытие фото ===== */
.ab__grid.is-armed .ab__card {
  opacity: 0;
  transform: translateY(1.75rem);
}

.ab__grid.is-armed :is(.ab__photo, .ab__drawing) {
  clip-path: inset(0 0 100% 0);
}

.ab__grid.is-armed.is-in .ab__card {
  opacity: 1;
  transform: none;
  transition:
    opacity 0.8s var(--doma-ease-out) calc(var(--i) * 90ms),
    transform 1s var(--doma-ease-out) calc(var(--i) * 90ms),
    background-color 0.5s ease;
}

.ab__grid.is-armed.is-in :is(.ab__photo, .ab__drawing) {
  clip-path: inset(0 0 0 0);
  transition: clip-path 1.3s var(--ease) calc(var(--i) * 90ms + 0.25s);
}

@media (prefers-reduced-motion: reduce) {
  .ab__grid.is-armed .ab__card,
  .ab__grid.is-armed :is(.ab__photo, .ab__drawing) {
    opacity: 1;
    transform: none;
    clip-path: none;
    transition: none;
  }

  .ab__lines,
  .ab__photo-crop {
    transition: none;
  }
}
</style>
