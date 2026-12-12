<script setup lang="ts">
/**
 * Cinematic — тёмный кинозал.
 * Горизонтальная лента широких кадров (нативный scroll-snap: свайп,
 * колесо с Shift, тачпад, стрелки на сфокусированной ленте), номер кадра
 * и кнопки ←/→. Внутри кадров — лёгкий параллакс изображения
 * относительно ленты (выключается при prefers-reduced-motion).
 * Горизонтальная прокрутка есть только у ленты — страница не скроллится вбок.
 */
import { nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import type { HouseProject } from '~/types/project'
import { PROJECTS_COPY, PROJECTS_HOME_LIMIT } from '~/data/projects'
import { projectHref, useProjectCatalog } from '~/composables/projects/useProjectCatalog'
import {
  formatArea,
  formatBedrooms,
  formatFloors,
  formatPrice,
  formatProjectsCount,
  hasPrice,
  pad2,
  resultsAnnouncement,
  technologyLabel,
} from '~/composables/projects/format'
import ProjectPicture from '~/components/projects/ProjectPicture.vue'

const props = withDefaults(defineProps<{ projects?: readonly HouseProject[]; limit?: number }>(), {
  projects: undefined,
  limit: PROJECTS_HOME_LIMIT,
})

const titleId = useId()
const { technology, categories, emptyTitle, filtered, visible, remaining, isEmpty, total, catalogHref, select } = useProjectCatalog({
  projects: () => props.projects,
  limit: () => props.limit,
})

const track = ref<HTMLElement | null>(null)
const current = ref(0)
const atStart = ref(true)
const atEnd = ref(false)

let raf = 0
let reduce: MediaQueryList | null = null

const slides = () => (track.value ? [...track.value.querySelectorAll<HTMLElement>('[data-slide]')] : [])

/** Текущий кадр, края ленты и сдвиг изображений для параллакса. */
function measure() {
  raf = 0
  const el = track.value
  if (!el) return
  const list = slides()
  const start = el.scrollLeft
  const view = el.clientWidth
  const pad = parseFloat(getComputedStyle(el).scrollPaddingInlineStart) || 0
  let nearest = 0
  let best = Infinity
  list.forEach((s, i) => {
    const d = Math.abs(s.offsetLeft - pad - start)
    if (d < best) {
      best = d
      nearest = i
    }
    if (!reduce?.matches) {
      const center = s.offsetLeft + s.offsetWidth / 2 - start - view / 2
      const shift = Math.max(-1, Math.min(1, center / view))
      s.style.setProperty('--shift', shift.toFixed(3))
    }
  })
  current.value = Math.min(nearest, visible.value.length - 1)
  atStart.value = start <= 2
  atEnd.value = start + view >= el.scrollWidth - 2
}

function onScroll() {
  if (!raf) raf = requestAnimationFrame(measure)
}

function go(step: 1 | -1) {
  const el = track.value
  const list = slides()
  if (!el || !list.length) return
  const target = list[Math.max(0, Math.min(list.length - 1, current.value + step))]!
  const pad = parseFloat(getComputedStyle(el).scrollPaddingInlineStart) || 0
  el.scrollTo({ left: target.offsetLeft - pad, behavior: reduce?.matches ? 'instant' : 'smooth' })
}

// Новый фильтр — лента с первого кадра.
watch(technology, async () => {
  await nextTick()
  track.value?.scrollTo({ left: 0, behavior: 'instant' })
  measure()
})

onMounted(() => {
  reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
  measure()
  window.addEventListener('resize', onScroll, { passive: true })
})

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  window.removeEventListener('resize', onScroll)
})

const SIZES = '(max-width: 767px) 88vw, 78vw'
</script>

<template>
  <section class="pc" :aria-labelledby="titleId">
    <div class="pc__inner">
      <header class="pc__head">
        <h2 :id="titleId" class="pc__title">
          <span class="pc__kicker">{{ PROJECTS_COPY.kicker }}</span>
          Дома в кадре
        </h2>
        <div class="pc__controls">
          <p class="pc__counter" aria-hidden="true">
            <span class="pc__counter-now">{{ pad2(isEmpty ? 0 : current + 1) }}</span>
            <span class="pc__counter-sep">/</span>
            {{ pad2(visible.length) }}
          </p>
          <button type="button" class="pc__nav" :disabled="isEmpty || atStart" @click="go(-1)">
            <span aria-hidden="true">←</span><span class="doma-sr-only">Предыдущий проект</span>
          </button>
          <button type="button" class="pc__nav" :disabled="isEmpty || atEnd" @click="go(1)">
            <span aria-hidden="true">→</span><span class="doma-sr-only">Следующий проект</span>
          </button>
        </div>
      </header>

      <div class="pc__filters" role="group" aria-label="Технология строительства">
        <button
          v-for="c in categories"
          :key="c.id"
          type="button"
          class="pc__filter"
          :aria-pressed="technology === c.id"
          @click="select(c.id)"
        >
          {{ c.id === 'all' ? c.label : c.short }}
          <span class="pc__filter-count">{{ pad2(c.count) }}</span>
        </button>
      </div>

      <p class="doma-sr-only" aria-live="polite">{{ resultsAnnouncement(visible.length, filtered.length) }}</p>
    </div>

    <div v-if="isEmpty" class="pc__empty">
      <p class="pc__empty-title">{{ emptyTitle }}</p>
      <p class="pc__empty-text">{{ PROJECTS_COPY.empty.text }}</p>
      <div class="pc__empty-actions">
        <button v-if="technology !== 'all' && total > 0" type="button" class="pc__btn" @click="select('all')">
          {{ PROJECTS_COPY.empty.reset }}
        </button>
        <a class="pc__btn pc__btn--ghost" :href="PROJECTS_COPY.consult.href">{{ PROJECTS_COPY.consult.label }}</a>
      </div>
    </div>

    <div
      v-else
      ref="track"
      class="pc__track"
      role="region"
      tabindex="0"
      aria-label="Лента проектов, прокручивается горизонтально"
      @scroll.passive="onScroll"
    >
      <ol class="pc__reel">
        <li v-for="(p, i) in visible" :key="p.id" class="pc__slide" data-slide>
          <article class="pc__frame">
            <div class="pc__shot">
              <ProjectPicture
                class="pc__picture"
                :image="p.coverImage"
                :sizes="SIZES"
                :eager="i === 0"
                decorative
              />
            </div>
            <div class="pc__caption">
              <p class="pc__num" aria-hidden="true">{{ pad2(i + 1) }}</p>
              <h3 class="pc__name">
                <NuxtLink class="pc__stretch" :to="projectHref(p)">{{ p.title }}</NuxtLink>
              </h3>
              <p class="pc__meta">
                {{ technologyLabel(p) }} · {{ formatArea(p) }} · {{ formatFloors(p) }} · {{ formatBedrooms(p) }}
              </p>
              <p v-if="hasPrice(p)" class="pc__price">{{ formatPrice(p) }}</p>
            </div>
          </article>
        </li>
        <li class="pc__slide pc__slide--end" data-slide>
          <NuxtLink class="pc__end" :to="catalogHref">
            <span class="pc__end-label">{{ PROJECTS_COPY.catalog }}</span>
            <span class="pc__end-note">
              {{ remaining > 0 ? `ещё ${formatProjectsCount(remaining)}` : formatProjectsCount(total) }}
            </span>
            <span class="pc__end-arrow" aria-hidden="true">→</span>
          </NuxtLink>
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped>
.pc {
  --bg: #0f1110;
  --ink: #f1efe9;
  --muted: rgb(241 239 233 / 0.56);
  --rule: rgb(241 239 233 / 0.18);
  --gutter: clamp(1rem, 0.5rem + 2.4vw, 3.5rem);
  --slide: min(78vw, 1500px);

  padding-block: var(--doma-space-xl);
  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

@media (max-width: 767px) {
  .pc {
    --slide: 86vw;
  }
}

.pc__inner {
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding-inline: var(--gutter);
}

/* ===== Шапка ===== */
.pc__head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: var(--doma-space-sm);
}

.pc__title {
  display: grid;
  gap: 0.75rem;
  margin: 0;
  font-size: clamp(2.75rem, 1rem + 6.5vw, 10rem);
  font-weight: 200;
  line-height: 0.85;
  letter-spacing: -0.06em;
}

.pc__kicker {
  color: var(--muted);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.2em;
  line-height: 1;
  text-transform: uppercase;
}

.pc__controls {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.pc__counter {
  margin: 0 1rem 0 0;
  color: var(--muted);
  font-size: var(--doma-fs-md);
  font-variant-numeric: tabular-nums;
}

.pc__counter-now {
  color: var(--ink);
  font-size: var(--doma-fs-xl);
  font-weight: 300;
}

.pc__counter-sep {
  margin-inline: 0.3em;
}

.pc__nav {
  display: grid;
  place-items: center;
  inline-size: 3.25rem;
  block-size: 3.25rem;
  border: 1px solid var(--rule);
  border-radius: 50%;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 1.1rem;
  cursor: pointer;
  transition: background-color 0.3s, color 0.3s, border-color 0.3s;
}

.pc__nav:hover:not(:disabled) {
  border-color: var(--ink);
  background: var(--ink);
  color: var(--bg);
}

.pc__nav:disabled {
  opacity: 0.3;
  cursor: default;
}

.pc__filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1.75rem;
  margin-block: var(--doma-space-md) var(--doma-space-sm);
  padding-block-start: var(--doma-space-sm);
  border-block-start: 1px solid var(--rule);
}

.pc__filter {
  display: inline-flex;
  align-items: baseline;
  gap: 0.45rem;
  min-block-size: 2.75rem;
  padding: 0;
  border: 0;
  background: none;
  color: var(--muted);
  font: inherit;
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  cursor: pointer;
  transition: color 0.25s;
}

.pc__filter:hover,
.pc__filter[aria-pressed='true'] {
  color: var(--ink);
}

.pc__filter[aria-pressed='true']::before {
  content: '';
  align-self: center;
  inline-size: 0.45rem;
  block-size: 0.45rem;
  border-radius: 50%;
  background: #c9a46a;
}

.pc__filter-count {
  font-weight: 400;
  letter-spacing: 0;
  opacity: 0.6;
}

/* ===== Лента ===== */
.pc__track {
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scroll-snap-type: x mandatory;
  scroll-padding-inline: max(var(--gutter), calc((100vw - var(--doma-max-width)) / 2 + var(--gutter)));
  scrollbar-width: thin;
  scrollbar-color: var(--rule) transparent;
  padding-block-end: 1.25rem;
}

.pc__track:focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: -2px;
}

.pc__reel {
  display: flex;
  gap: clamp(0.75rem, 0.4rem + 1.2vw, 2rem);
  inline-size: max-content;
  margin: 0;
  padding: 0 max(var(--gutter), calc((100vw - var(--doma-max-width)) / 2 + var(--gutter)));
  list-style: none;
}

.pc__slide {
  flex: none;
  inline-size: var(--slide);
  scroll-snap-align: start;
}

.pc__frame {
  position: relative;
  display: grid;
}

.pc__shot {
  position: relative;
  aspect-ratio: 21 / 9;
  overflow: hidden;
  /* сцена освещена из глубины — дом на рендерах вырезан по контуру */
  background: radial-gradient(60% 90% at 55% 60%, #2b2e2a 0%, #171917 60%, #121312 100%);
}

@media (max-width: 1023px) {
  .pc__shot {
    aspect-ratio: 16 / 10;
  }
}

@media (max-width: 639px) {
  .pc__shot {
    aspect-ratio: 4 / 5;
  }
}

.pc__picture {
  position: absolute;
  inset-block: 0;
  inset-inline-start: -6%;
  inline-size: 112%;
  transform: translateX(calc(var(--shift, 0) * -5%));
  will-change: transform;
}

@media (max-width: 639px) {
  .pc__picture :deep(img) {
    object-fit: cover !important;
  }
}

.pc__caption {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  column-gap: 1.25rem;
  padding-block-start: 1rem;
}

.pc__num {
  grid-row: span 3;
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-sm);
  font-variant-numeric: tabular-nums;
}

.pc__name {
  margin: 0;
  font-size: var(--doma-fs-xl);
  font-weight: 300;
  line-height: 1;
  letter-spacing: -0.04em;
}

.pc__stretch {
  color: inherit;
  text-decoration: none;
}

.pc__stretch::after {
  content: '';
  position: absolute;
  inset: 0;
}

.pc__meta {
  margin: 0.5rem 0 0;
  color: var(--muted);
  font-size: var(--doma-fs-sm);
}

.pc__price {
  margin: 0.35rem 0 0;
  font-weight: 600;
}

.pc__stretch:focus-visible {
  outline: none;
}

.pc__frame:has(.pc__stretch:focus-visible) .pc__shot {
  outline: 2px solid var(--ink);
  outline-offset: 4px;
}

@media (hover: hover) {
  .pc__frame:hover .pc__name {
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 0.12em;
  }
}

/* Финальный кадр — переход в каталог */
.pc__slide--end {
  inline-size: min(36vw, 560px);
}

@media (max-width: 767px) {
  .pc__slide--end {
    inline-size: 70vw;
  }
}

.pc__end {
  display: grid;
  align-content: space-between;
  block-size: 100%;
  min-block-size: 16rem;
  padding: var(--doma-space-md);
  border: 1px solid var(--rule);
  color: inherit;
  text-decoration: none;
  transition: background-color 0.4s, color 0.4s;
}

.pc__end:hover {
  background: var(--ink);
  color: var(--bg);
}

.pc__end-label {
  font-size: var(--doma-fs-xl);
  font-weight: 300;
  line-height: 1;
  letter-spacing: -0.04em;
}

.pc__end-note {
  font-size: var(--doma-fs-sm);
  opacity: 0.7;
}

.pc__end-arrow {
  font-size: var(--doma-fs-2xl);
  font-weight: 200;
  line-height: 1;
}

.pc__end:focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: 4px;
}

/* ===== Пусто ===== */
.pc__empty {
  display: grid;
  justify-items: start;
  gap: 0.75rem;
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-lg) var(--gutter);
}

.pc__empty-title {
  margin: 0;
  font-size: var(--doma-fs-xl);
  font-weight: 300;
  letter-spacing: -0.03em;
}

.pc__empty-text {
  margin: 0;
  max-inline-size: 46ch;
  color: var(--muted);
}

.pc__empty-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.pc__btn {
  display: inline-flex;
  align-items: center;
  min-block-size: 3rem;
  padding-inline: 1.5rem;
  border: 1px solid var(--ink);
  border-radius: 999px;
  background: var(--ink);
  color: var(--bg);
  font: inherit;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
}

.pc__btn--ghost {
  background: transparent;
  color: var(--ink);
}

.pc__nav:focus-visible,
.pc__filter:focus-visible,
.pc__btn:focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: 3px;
}

@media (prefers-reduced-motion: reduce) {
  .pc__picture {
    transform: none;
  }

  .pc__nav,
  .pc__end,
  .pc__filter {
    transition: none;
  }
}
</style>
