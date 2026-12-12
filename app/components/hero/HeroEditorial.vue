<script setup lang="ts">
/**
 * Bold Editorial — архитектурный плакат, который оживает.
 *
 * Модульная сетка с тонкими линиями, «ДОМА» на всю ширину вьюпорта
 * (с обрезанием краёв и плотным кернингом), дом асимметрично поверх букв.
 *
 * Скролл (закреплённая сцена 400svh, обратимо):
 *   01  буквы уходят вверх с разной скоростью (типографический параллакс),
 *       дом встаёт в центр и увеличивается;
 *   02  фото → монохром → белая архитектурная модель,
 *       крупный заголовок «Продумано до деталей»;
 *   03  модель раскрывает конструкцию: каркас открывается колонками сетки,
 *       снизу встаёт строка технологий — начало следующей секции.
 *
 * Без WebGL: все состояния — рендеры одной камеры.
 */
import { onBeforeUnmount, ref, useId, watch } from 'vue'
import { useHead } from '#imports'
import '@fontsource-variable/manrope'
import manropeCyrillic from '@fontsource-variable/manrope/files/manrope-cyrillic-wght-normal.woff2?url'
import { EDITORIAL_CONTENT, HERO_CONTENT, HERO_HOUSE, HERO_NAV, HERO_TECHNOLOGIES, renderSources } from '~/data/hero'
import { useHeroMotion } from '~/composables/hero/useHeroMotion'

const root = ref<HTMLElement | null>(null)
const titleId = useId()
const menuId = useId()
const t = EDITORIAL_CONTENT
const brand = HERO_CONTENT.brand
const letters = [...brand]
const house = HERO_HOUSE
const pad2 = (n: number) => String(n).padStart(2, '0')

const SIZES = '(max-width: 767px) 100vw, 75vw'
const real = renderSources(house.stages.realistic.name)
const clay = renderSources(house.stages.clay.name)
const frame = renderSources(house.stages.frame.name)
/** Колонки, которыми раскрывается каркас (совпадают с модулем сетки). */
const STRIPS = 6

const B = house.bounds
const ORIGIN_X = (B.left + B.right) / 2
const ORIGIN_Y = (B.top + B.bottom) / 2

useHead({
  link: [
    { key: 'hero-lcp', rel: 'preload', as: 'image', type: 'image/avif', imagesrcset: real.avif, imagesizes: SIZES, fetchpriority: 'high' },
    { key: 'hero-font', rel: 'preload', as: 'font', type: 'font/woff2', href: manropeCyrillic, crossorigin: 'anonymous' },
  ],
})

const menuOpen = ref(false)
const onMenuKey = (e: KeyboardEvent) => {
  if (e.key === 'Escape') menuOpen.value = false
}
watch(menuOpen, (open) => {
  if (!import.meta.client) return
  if (open) document.addEventListener('keydown', onMenuKey)
  else document.removeEventListener('keydown', onMenuKey)
})
onBeforeUnmount(() => document.removeEventListener('keydown', onMenuKey))

function offsetIn(el: HTMLElement, ancestor: HTMLElement) {
  let x = 0
  let y = 0
  let node: HTMLElement | null = el
  while (node && node !== ancestor) {
    x += node.offsetLeft
    y += node.offsetTop
    node = node.offsetParent as HTMLElement | null
  }
  return { x, y }
}

useHeroMotion(root, ({ q, gsap, ScrollTrigger, reduce, compact, root: el }) => {
  if (reduce) return

  const one = (s: string) => q(s)[0]!
  const stage = one('[data-stage]')
  const header = one('[data-header]')
  const canvas = one('[data-canvas]')
  const letterEls = q('[data-letter]')
  const detail = one('[data-detail]')
  const techRow = one('[data-tech-row]')

  /* ---------- Интро ---------- */
  gsap
    .timeline({ defaults: { ease: 'expo.out' } })
    .fromTo(q('[data-rule-x]'), { scaleX: 0 }, { scaleX: 1, duration: 1.4, stagger: 0.08, ease: 'expo.inOut' }, 0)
    .fromTo(q('[data-rule-y]'), { scaleY: 0 }, { scaleY: 1, duration: 1.1, stagger: 0.05, ease: 'expo.inOut' }, 0.2)
    .fromTo(q('[data-glyph]'), { yPercent: 105 }, { yPercent: 0, duration: 1.3, stagger: 0.11, ease: 'expo.out' }, 0.35)
    .fromTo(q('[data-letter]'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01, stagger: 0.11 }, 0.35)
    .fromTo(
      one('[data-house]'),
      { clipPath: 'inset(100% 0% 0% 0%)', autoAlpha: 1 },
      { clipPath: 'inset(0% 0% 0% 0%)', autoAlpha: 1, duration: 1.6, ease: 'expo.inOut' },
      0.95,
    )
    .fromTo(q('[data-copy]'), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.07 }, 1.3)

  /* ---------- Геометрия ---------- */
  interface Metrics {
    exits: number[]
    x: number
    y: number
    s: number
  }
  let cached: Metrics | null = null
  const measure = (): Metrics => {
    const vw = stage.clientWidth
    const vh = stage.clientHeight
    const gap = compact ? 16 : 40
    const top = header.offsetTop + header.offsetHeight + gap
    // дом встаёт над заголовком «Продумано до деталей»
    const bottom = Math.min(detail.offsetTop - gap * 0.5, vh - techRow.offsetHeight - gap)
    const c = offsetIn(canvas, stage)
    const cW = canvas.offsetWidth
    const cH = canvas.offsetHeight
    const houseW = (B.right - B.left) * cW
    const houseH = (B.bottom - B.top) * cH
    const s = Math.min(compact ? 1.25 : 1.6, ((vw - gap * 2) * (compact ? 1.04 : 0.86)) / houseW, (bottom - top) / houseH)
    return {
      // чтобы буква полностью ушла за верхний край
      exits: letterEls.map((l) => -(offsetIn(l, stage).y + l.offsetHeight + 40)),
      x: vw / 2 - (c.x + ORIGIN_X * cW),
      y: (top + bottom) / 2 - (c.y + ORIGIN_Y * cH),
      s,
    }
  }
  const m = () => (cached ??= measure())
  const reset = () => {
    cached = null
  }
  ScrollTrigger.addEventListener('refreshInit', reset)

  /* ---------- Номер сцены ---------- */
  const edges = [0.36, 0.62]
  let scene = -1
  const setScene = (p: number) => {
    const next = edges.filter((e) => p >= e).length
    if (next === scene) return
    scene = next
    el.dataset.scene = String(next)
  }
  setScene(0)

  /* ---------- Скролл (0…100) ---------- */
  const speeds = [1, 1.5, 1.18, 1.75]
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.9,
      invalidateOnRefresh: true,
      onUpdate: (self) => setScene(self.progress),
    },
  })

  // 01. Типографический параллакс: у каждой буквы своя скорость
  letterEls.forEach((letter, i) => {
    const speed = speeds[i % speeds.length]!
    tl.to(letter, { y: () => m().exits[i]!, duration: 30 / speed, ease: 'power1.in' }, 0)
  })
  tl
    .to(q('[data-fade-out]'), { autoAlpha: 0, y: -12, duration: 8, stagger: 1 }, 0)
    .to(canvas, { x: () => m().x, y: () => m().y, scale: () => m().s, duration: 30, ease: 'power2.inOut' }, 0)
    // 02. Фото → монохром → белая модель
    .to(one('[data-layer="realistic"]'), { filter: 'grayscale(1) contrast(1.08)', duration: 8 }, 30)
    .fromTo(one('[data-layer="clay"]'), { clipPath: 'inset(0% 0% 0% 100%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 12, ease: 'power2.inOut' }, 38)
    .fromTo(q('[data-detail-word]'), { yPercent: 105 }, { yPercent: 0, duration: 10, stagger: 3, ease: 'power3.out' }, 40)
    .fromTo(detail, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }, 40)
    // 03. Конструкция: каркас открывается колонками сетки
    .set(one('[data-layer="realistic"]'), { autoAlpha: 0 }, 52)
    .fromTo(
      q('[data-strip]'),
      { clipPath: 'inset(100% 0% 0% 0%)' },
      { clipPath: 'inset(0% 0% 0% 0%)', duration: 12, stagger: 2, ease: 'power3.inOut' },
      62,
    )
    .to(one('[data-layer="clay"]'), { autoAlpha: 0, duration: 6 }, 78)
    .to(detail, { autoAlpha: 0.12, duration: 10 }, 72)
    // Строка технологий — продолжение сетки в следующей секции
    .fromTo(techRow, { autoAlpha: 0 }, { autoAlpha: 1, duration: 2 }, 80)
    .fromTo(q('[data-tech-rule]'), { scaleX: 0 }, { scaleX: 1, duration: 8, ease: 'expo.inOut' }, 80)
    .fromTo(q('[data-tech-cell]'), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 6, stagger: 2 }, 82)
    .to({}, { duration: 6 }, 94)

  return () => {
    ScrollTrigger.removeEventListener('refreshInit', reset)
    delete el.dataset.scene
  }
})
</script>

<template>
  <section ref="root" class="he" :aria-labelledby="titleId">
    <div class="he__stage" data-stage>
      <!-- Модульная сетка: вертикальные направляющие -->
      <div class="he__grid" aria-hidden="true">
        <span v-for="i in 5" :key="i" class="he__guide" data-rule-y />
      </div>

      <header class="he__header" data-header>
        <a class="he__cell he__logo" href="/" data-reveal data-copy>{{ brand }}</a>
        <nav class="he__nav" aria-label="Основная навигация">
          <ul :id="menuId" class="he__menu" data-menu :class="{ 'is-open': menuOpen }">
            <li v-for="(item, ni) in HERO_NAV" :key="item.href" class="he__cell">
              <a class="he__link" :href="item.href" @click="menuOpen = false"><span data-menu-item :style="{ '--i': ni }">{{ item.label }}</span></a>
            </li>
          </ul>
        </nav>
        <button
          type="button"
          class="he__cell he__burger"
          :aria-expanded="menuOpen"
          :aria-controls="menuId"
          data-reveal
          data-copy
          @click="menuOpen = !menuOpen"
        >
          {{ menuOpen ? 'Закрыть' : 'Меню' }}
        </button>
        <span class="he__rule he__rule--x" data-rule-x aria-hidden="true" />
      </header>

      <div class="he__meta" data-fade-out>
        <p class="he__caption" data-reveal data-copy>{{ t.caption }}</p>
        <p class="he__scene" data-reveal data-copy aria-hidden="true">
          <span class="he__scene-now">
            <span v-for="(s, i) in t.scenes" :key="s" :class="`he__n he__n-${i}`">{{ pad2(i + 1) }}</span>
          </span>
          / {{ pad2(t.scenes.length) }}
        </p>
      </div>

      <div class="he__poster">
        <p class="he__word" aria-hidden="true">
          <span v-for="(l, i) in letters" :key="i" class="he__letter" data-letter data-reveal>
            <span class="he__glyph" data-glyph>{{ l }}</span>
          </span>
        </p>

        <div class="he__canvas" data-canvas>
          <div class="he__house" data-house data-reveal>
            <picture class="he__layer" data-layer="realistic">
              <source type="image/avif" :srcset="real.avif" :sizes="SIZES">
              <source type="image/webp" :srcset="real.webp" :sizes="SIZES">
              <img :src="real.fallback" :width="house.width" :height="house.height" :alt="house.stages.realistic.alt" fetchpriority="high" decoding="async">
            </picture>
            <picture class="he__layer he__layer--stage" data-layer="clay" aria-hidden="true">
              <source type="image/avif" :srcset="clay.avif" :sizes="SIZES">
              <source type="image/webp" :srcset="clay.webp" :sizes="SIZES">
              <img :src="clay.fallback" :width="house.width" :height="house.height" alt="" loading="lazy" fetchpriority="low" decoding="async">
            </picture>
            <picture
              v-for="i in STRIPS"
              :key="i"
              class="he__layer he__layer--stage he__strip"
              data-strip
              :style="{ '--i': i - 1, '--n': STRIPS }"
              aria-hidden="true"
            >
              <source type="image/avif" :srcset="frame.avif" :sizes="SIZES">
              <source type="image/webp" :srcset="frame.webp" :sizes="SIZES">
              <img :src="frame.fallback" :width="house.width" :height="house.height" alt="" loading="lazy" fetchpriority="low" decoding="async">
            </picture>
          </div>
        </div>
      </div>

      <p class="he__detail" data-detail aria-hidden="true">
        <span v-for="w in t.detailTitle" :key="w" class="he__mask"><span data-detail-word>{{ w }}</span></span>
      </p>

      <div class="he__bottom" data-fade-out>
        <span class="he__rule he__rule--x" data-rule-x aria-hidden="true" />
        <h1 :id="titleId" class="he__statement" data-reveal data-copy>{{ t.statement }}</h1>
        <a class="he__cta" :href="t.cta.href" data-reveal data-copy>{{ t.cta.label }}<span aria-hidden="true">↗</span></a>
      </div>

      <ol class="he__tech" data-tech-row aria-label="Технологии строительства">
        <span class="he__rule he__rule--x" data-tech-rule aria-hidden="true" />
        <li v-for="(item, i) in HERO_TECHNOLOGIES" :key="item" class="he__tech-cell" data-tech-cell>
          <span class="he__tech-num">{{ pad2(i + 1) }}</span>
          <span>{{ item }}</span>
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped>
/* ===== Основа ===== */
.he {
  --bg: #f5f4f0;
  --ink: #1c211d;
  --olive: #5f6b3c;
  --muted: rgb(28 33 29 / 0.6);
  --line: rgb(28 33 29 / 0.2);
  --gutter: clamp(1rem, 0.4rem + 2.4vw, 3rem);
  /* дом на плакате: ширина, левый край, верх (доли / vw) */
  --hw: 0.6;
  --hx: 0.36;
  --hy: 0.42;

  position: relative;
  isolation: isolate;
  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
  overflow: clip;
}

@media (max-width: 767px) {
  .he {
    --hw: 0.96;
    --hx: 0.02;
    --hy: 0.62;
  }
}

.he__stage {
  position: relative;
  display: grid;
  /* minmax(0): слово шире вьюпорта не должно растягивать сетку */
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto auto minmax(0, 1fr) auto;
  min-block-size: 100vh;
  min-block-size: 100svh;
}

/* ===== Сетка и линии ===== */
.he__grid {
  position: absolute;
  inset: 0 var(--gutter);
  z-index: 0;
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  pointer-events: none;
}

.he__guide {
  border-inline-start: 1px solid var(--line);
  transform-origin: top;
}

.he__guide:first-child {
  grid-column: 2;
}

@media (max-width: 767px) {
  .he__grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .he__guide:not(:first-child) {
    display: none;
  }
}

.he__rule {
  position: absolute;
  inset-inline: 0;
  block-size: 1px;
  background: var(--ink);
  transform-origin: left;
}

/* ===== Навигация в ячейках ===== */
.he__header {
  position: relative;
  z-index: 5;
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  margin-inline: var(--gutter);
  background: var(--bg);
}

.he__header > .he__rule {
  inset-block-end: 0;
}

.he__cell {
  display: flex;
  align-items: center;
  min-block-size: clamp(3rem, 2.6rem + 1.4vw, 4.25rem);
  padding-inline: 0.875rem;
  border-inline-start: 1px solid var(--line);
}

.he__logo {
  padding-inline-start: 0;
  border: 0;
  color: inherit;
  font-size: clamp(1.125rem, 1rem + 0.5vw, 1.5rem);
  font-weight: 800;
  letter-spacing: -0.05em;
  text-decoration: none;
}

.he__nav {
  display: contents;
}

.he__menu {
  margin: 0;
  padding: 0;
  list-style: none;
}

.he__link {
  color: inherit;
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-decoration: none;
  text-transform: uppercase;
}

.he__link:hover,
.he__link:focus-visible {
  color: var(--olive);
}

.he__burger {
  grid-column: -2;
  justify-content: flex-end;
  padding-inline-end: 0;
  border-block: 0;
  border-inline-end: 0;
  background: none;
  color: inherit;
  font: inherit;
  font-size: var(--doma-fs-xs);
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
}

.he__menu {
  position: absolute;
  inset-inline: 0;
  inset-block-start: 100%;
  display: grid;
  border-block-end: 1px solid var(--ink);
  background: var(--bg);
}

.he__menu .he__cell {
  border-inline-start: 0;
  border-block-start: 1px solid var(--line);
  padding-inline: 0;
}

@media (min-width: 900px) {
  .he__menu {
    position: static;
    display: contents;
    border: 0;
  }

  .he__menu .he__cell {
    border-block-start: 0;
    border-inline-start: 1px solid var(--line);
    padding-inline: 0.875rem;
  }

  .he__menu li:first-child {
    grid-column: 3;
  }

  .he__burger {
    display: none;
  }
}

.he__link:focus-visible,
.he__logo:focus-visible,
.he__burger:focus-visible,
.he__cta:focus-visible {
  outline: 2px solid var(--olive);
  outline-offset: 3px;
}

/* ===== Подпись и номер сцены ===== */
.he__meta {
  position: relative;
  z-index: 3;
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 1rem;
  padding: 0.875rem var(--gutter) 0;
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.he__caption,
.he__scene {
  margin: 0;
}

.he__scene {
  font-variant-numeric: tabular-nums;
}

.he__scene-now {
  display: inline-grid;
  color: var(--olive);
}

.he__n {
  grid-area: 1 / 1;
  visibility: hidden;
}

.he__n-0 {
  visibility: visible;
}

/* ===== Плакат: буквы и дом ===== */
.he__poster {
  position: relative;
  z-index: 1;
  align-self: center;
}

.he__word {
  display: flex;
  justify-content: center;
  margin: 0;
  /* «ДОМА» шире вьюпорта на пару процентов: края букв обрезаются */
  font-size: 37.5vw;
  font-weight: 800;
  line-height: 0.74;
  letter-spacing: -0.075em;
  white-space: nowrap;
}

.he__letter {
  display: block;
  overflow: clip;
  padding-block: 0.02em 0.04em;
}

.he__glyph {
  display: block;
}

.he__canvas {
  position: absolute;
  z-index: 2;
  inset-inline-start: calc(var(--hx) * 100vw);
  inset-block-start: calc(var(--hy) * 100%);
  inline-size: calc(var(--hw) * 100vw);
  aspect-ratio: 1672 / 941;
  transform-origin: 51.05% 49.2%;
  will-change: transform;
}

.he__house,
.he__layer,
.he__layer img {
  position: absolute;
  inset: 0;
  inline-size: 100%;
  block-size: 100%;
}

.he__layer img {
  object-fit: contain;
}

.he__strip {
  clip-path: inset(0);
  -webkit-mask-image: linear-gradient(
    to right,
    transparent calc(var(--i) / var(--n) * 100%),
    #000 calc(var(--i) / var(--n) * 100%),
    #000 calc((var(--i) + 1) / var(--n) * 100%),
    transparent calc((var(--i) + 1) / var(--n) * 100%)
  );
  mask-image: linear-gradient(
    to right,
    transparent calc(var(--i) / var(--n) * 100%),
    #000 calc(var(--i) / var(--n) * 100%),
    #000 calc((var(--i) + 1) / var(--n) * 100%),
    transparent calc((var(--i) + 1) / var(--n) * 100%)
  );
}

/* ===== Нижняя строка ===== */
.he__bottom {
  position: relative;
  z-index: 3;
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  align-items: end;
  gap: 1rem;
  margin-inline: var(--gutter);
  padding-block: 1rem clamp(1rem, 0.6rem + 1.6vw, 2.25rem);
}

.he__bottom > .he__rule {
  inset-block-start: 0;
}

.he__statement {
  grid-column: 1 / span 3;
  margin: 0;
  font-size: clamp(1.5rem, 0.9rem + 2vw, 3.25rem);
  font-weight: 700;
  line-height: 0.98;
  letter-spacing: -0.045em;
  text-wrap: balance;
}

.he__cta {
  grid-column: 6;
  display: flex;
  justify-content: space-between;
  align-items: center;
  min-block-size: 3rem;
  padding-inline: 1rem;
  background: var(--olive);
  color: var(--bg);
  font-size: var(--doma-fs-sm);
  font-weight: 700;
  text-decoration: none;
  white-space: nowrap;
  transition: background-color 0.3s;
}

.he__cta:hover,
.he__cta:focus-visible {
  background: var(--ink);
}

@media (max-width: 767px) {
  .he__bottom {
    grid-template-columns: 1fr;
  }

  .he__statement,
  .he__cta {
    grid-column: 1;
  }
}

/* ===== Сцена 02: заголовок ===== */
.he__detail,
.he__tech {
  display: none;
}

.he__detail {
  position: absolute;
  z-index: 3;
  inset-inline: var(--gutter);
  inset-block-end: clamp(1.5rem, 1rem + 3svh, 3rem);
  margin: 0;
  font-size: clamp(2.75rem, 1rem + 6vw, 7.5rem);
  font-weight: 800;
  line-height: 0.84;
  letter-spacing: -0.06em;
}

.he__mask {
  display: block;
  overflow: clip;
  padding-block-end: 0.06em;
}

.he__mask span {
  display: block;
}

.he__mask:last-child {
  padding-inline-start: 16.6667%; /* одна колонка из шести */
  color: var(--olive);
}

/* ===== Сцена 03: строка технологий ===== */
.he__tech {
  position: absolute;
  z-index: 4;
  inset-inline: var(--gutter);
  inset-block-end: 0;
  margin: 0;
  padding: 0;
  list-style: none;
  background: var(--bg);
}

.he__tech-cell {
  display: grid;
  gap: 0.5rem;
  padding: 1rem 0.875rem clamp(1.25rem, 0.8rem + 1.4vw, 2.25rem);
  border-inline-start: 1px solid var(--line);
  font-size: clamp(1rem, 0.8rem + 0.6vw, 1.5rem);
  font-weight: 700;
  letter-spacing: -0.03em;
}

.he__tech-cell:first-of-type {
  padding-inline-start: 0;
  border: 0;
}

.he__tech-num {
  color: var(--olive);
  font-size: var(--doma-fs-xs);
  letter-spacing: 0.06em;
}

.he__tech > .he__rule {
  inset-block-start: 0;
}

/* ===== Без анимации: статичный плакат ===== */
.he__layer--stage {
  display: none;
}

/* ===== Режим сцены ===== */
@media (prefers-reduced-motion: no-preference) {
  .doma-motion .he {
    block-size: 400vh;
    block-size: 400svh;
  }

  .doma-motion .he__stage {
    position: sticky;
    inset-block-start: 0;
    block-size: 100vh;
    block-size: 100svh;
  }

  .doma-motion .he__layer--stage,
  .doma-motion .he__detail {
    display: block;
  }

  /* технологии на тех же направляющих: колонки 1–2, 3–4, 5–6 */
  .doma-motion .he__tech {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
  }

  @media (max-width: 767px) {
    .doma-motion .he__tech {
      grid-template-columns: 1fr;
    }

    .doma-motion .he__tech-cell {
      padding-block: 0.6rem;
      padding-inline-start: 0;
      border-inline-start: 0;
      border-block-start: 1px solid var(--line);
    }
  }

  .doma-motion .he__detail,
  .doma-motion .he__tech { opacity: 0; }
  .doma-motion [data-layer='clay'] { clip-path: inset(0% 0% 0% 100%); }
  .doma-motion .he__strip { clip-path: inset(100% 0% 0% 0%); }

  .he[data-scene] .he__n-0 { visibility: hidden; }
  .he[data-scene='0'] .he__n-0,
  .he[data-scene='1'] .he__n-1,
  .he[data-scene='2'] .he__n-2 { visibility: visible; }
}
</style>
