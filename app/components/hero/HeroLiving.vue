<script setup lang="ts">
/**
 * Living Architecture — «Хорошо быть дома».
 *
 * Кремовый фон, тёмно-оливковая типографика, огромное «ДОМА» в тоне
 * светлого дерева. Перед ним — дом на небольшом участке в тёплом свете,
 * чуть правее центра; слева — заголовок и CTA.
 *
 * Скролл (закреплённая сцена 400svh, все переходы обратимы):
 *   1. «ДОМА» медленно уходит за пределы экрана, дом увеличивается;
 *   2. «Красивый снаружи. Продуманный внутри.»;
 *   3. окружение растворяется — остаётся сам дом;
 *   4. фото мягкой маской сменяется архитектурной моделью;
 *   5. модель раскрывается, под ней — конструкция;
 *   6. дом отходит в сторону, появляется блок технологий.
 *
 * Все состояния — рендеры одной камеры (lifestyle / realistic / clay / frame
 * совпадают по кадру), поэтому переходы бесшовные. Без WebGL.
 */
import { onBeforeUnmount, ref, useId, watch } from 'vue'
import { useHead } from '#imports'
import '@fontsource-variable/manrope'
import manropeCyrillic from '@fontsource-variable/manrope/files/manrope-cyrillic-wght-normal.woff2?url'
import {
  HERO_CONTENT,
  HERO_HOUSE,
  HERO_NAV,
  HERO_TECHNOLOGIES,
  LIVING_CONTENT,
  renderSources,
} from '~/data/hero'
import { useHeroMotion } from '~/composables/hero/useHeroMotion'

const root = ref<HTMLElement | null>(null)
const titleId = useId()
const menuId = useId()
const brand = HERO_CONTENT.brand
const t = LIVING_CONTENT
const house = HERO_HOUSE
const pad2 = (n: number) => String(n).padStart(2, '0')

const SIZES = '(max-width: 767px) 100vw, 75vw'
const life = renderSources(house.lifestyle.name)
const real = renderSources(house.stages.realistic.name)
const clay = renderSources(house.stages.clay.name)
const frame = renderSources(house.stages.frame.name)

/* Дом на кадре (доли), из альфа-канала realistic */
const B = house.bounds
const ORIGIN_X = (B.left + B.right) / 2
const ORIGIN_Y = (B.top + B.bottom) / 2
/** Линия раскрытия модели — стык фронтона и длинного фасада, доля ширины кадра. */
const SPLIT = 0.545

useHead({
  link: [
    { key: 'hero-lcp', rel: 'preload', as: 'image', type: 'image/avif', imagesrcset: life.avif, imagesizes: SIZES, fetchpriority: 'high' },
    { key: 'hero-font', rel: 'preload', as: 'font', type: 'font/woff2', href: manropeCyrillic, crossorigin: 'anonymous' },
  ],
})

/* Мобильное меню */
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

/** Смещение относительно предка без учёта transform. */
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

useHeroMotion(root, ({ q, gsap, ScrollTrigger, reduce, compact, listen, root: el }) => {
  if (reduce) return

  const one = (s: string) => q(s)[0]!
  const stage = one('[data-stage]')
  const header = one('[data-header]')
  const canvas = one('[data-canvas]')
  const houseEl = one('[data-house]')
  const wordWrap = one('[data-wordmark-wrap]')
  const intro = one('[data-intro]')
  const statement = one('[data-statement]')
  const tech = one('[data-tech]')
  const clayHalves = q('[data-clay-half]')

  /* ---------- Интро: мягко, без резких переходов ---------- */
  gsap
    .timeline({ defaults: { ease: 'power3.out' } })
    .fromTo(q('[data-nav]'), { autoAlpha: 0, y: -8 }, { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.06 }, 0)
    .fromTo(one('[data-wordmark]'), { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 2.4, ease: 'power2.out' }, 0.1)
    // дом проявляется снизу вверх через мягкую (растушёванную) маску
    .fromTo(houseEl, { '--mask': 0, autoAlpha: 1 }, { '--mask': 1, autoAlpha: 1, duration: 2.2, ease: 'power2.inOut' }, 0.5)
    .fromTo(houseEl, { y: 24 }, { y: 0, duration: 2.6, ease: 'power3.out' }, 0.5)
    .fromTo(q('[data-line] > span'), { yPercent: 110 }, { yPercent: 0, duration: 1.4, stagger: 0.12, ease: 'expo.out' }, 1.1)
    .fromTo(q('[data-line]'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 1.1)
    .fromTo(q('[data-fade]'), { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.1 }, 1.5)

  /* ---------- Геометрия ---------- */
  interface Metrics {
    wordmarkY: number
    x1: number
    y1: number
    s1: number
    x2: number
    y2: number
    s2: number
  }
  let cached: Metrics | null = null
  const measure = (): Metrics => {
    const vw = stage.clientWidth
    const vh = stage.clientHeight
    const gutter = compact ? 16 : 48
    const gap = compact ? 20 : 40
    const top = header.offsetTop + header.offsetHeight + gap / 2

    const cPos = offsetIn(canvas, stage)
    const cW = canvas.offsetWidth
    const cH = canvas.offsetHeight
    const originX = cPos.x + ORIGIN_X * cW
    const originY = cPos.y + ORIGIN_Y * cH
    const houseW = (B.right - B.left) * cW
    const houseH = (B.bottom - B.top) * cH

    const st = offsetIn(statement, stage)
    const te = offsetIn(tech, stage)
    const fit = (l: number, r: number, tp: number, b: number, max: number) => {
      const s = Math.min(max, (r - l) / houseW, (b - tp) / houseH)
      return { s, x: (l + r) / 2 - originX, y: (tp + b) / 2 - originY }
    }

    // Фаза «Красивый снаружи»: дом крупнее, справа от текста (на мобильном — над ним)
    const p1 = compact
      ? fit(gutter, vw - gutter, top, st.y - gap, 1.25)
      : fit(st.x + statement.offsetWidth + gap, vw - gutter, top, vh - gap, 1.3)
    // Финал: конструкция слева, технологии справа (на мобильном — сверху и снизу)
    const p2 = compact
      ? fit(gutter, vw - gutter, top, te.y - gap, 1.1)
      : fit(gutter, te.x - gap, top, vh - gap, 1.1)

    const wPos = offsetIn(wordWrap, stage)
    return {
      // полностью за верхний край экрана
      wordmarkY: -(wPos.y + wordWrap.offsetHeight + 24),
      x1: p1.x,
      y1: p1.y,
      s1: p1.s,
      x2: p2.x,
      y2: p2.y,
      s2: p2.s,
    }
  }
  const m = () => (cached ??= measure())
  const reset = () => {
    cached = null
  }
  ScrollTrigger.addEventListener('refreshInit', reset)

  /* ---------- Скролл (0…100) ---------- */
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 1.2,
      invalidateOnRefresh: true,
    },
  })

  tl
    // 1. Надпись медленно уходит, дом крупнее
    .to(intro, { autoAlpha: 0, y: -20, duration: 9, ease: 'power1.in' }, 0)
    .to(one('[data-scroll]'), { autoAlpha: 0, duration: 5 }, 0)
    .to(wordWrap, { y: () => m().wordmarkY, duration: 34, ease: 'power1.in' }, 0)
    // гаснет по пути, чтобы не проходить сквозь навигацию
    .to(wordWrap, { autoAlpha: 0, duration: 12, ease: 'power1.in' }, 16)
    .to(canvas, { x: () => m().x1, y: () => m().y1, scale: () => m().s1, duration: 26, ease: 'power2.inOut' }, 0)
    // 2. Утверждение
    .fromTo(q('[data-statement-line] > span'), { yPercent: 110 }, { yPercent: 0, duration: 8, stagger: 3, ease: 'power3.out' }, 16)
    .fromTo(statement, { autoAlpha: 0 }, { autoAlpha: 1, duration: 2 }, 16)
    // 3. Окружение растворяется — остаётся дом и мягкая тень
    .to(one('[data-layer="lifestyle"]'), { autoAlpha: 0, duration: 14, ease: 'power1.inOut' }, 22)
    .fromTo(one('[data-shadow]'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 12 }, 26)
    // 4. Фото → архитектурная модель: растушёванная маска слева направо
    .fromTo(one('[data-clay]'), { '--wipe': 0 }, { '--wipe': 1, duration: 14, ease: 'power1.inOut' }, 44)
    .set(one('[data-layer="realistic"]'), { autoAlpha: 0 }, 58)
    .set(one('[data-layer="frame"]'), { autoAlpha: 1 }, 58)
    // 5. Модель раскрывается: половины расходятся, под ними конструкция
    .to(statement, { autoAlpha: 0, y: -16, duration: 8 }, 56)
    .to(clayHalves[0]!, { xPercent: -7, duration: 14, ease: 'power2.inOut' }, 60)
    .to(clayHalves[1]!, { xPercent: 7, duration: 14, ease: 'power2.inOut' }, 60)
    .to(clayHalves, { autoAlpha: 0, duration: 8, ease: 'power1.in' }, 68)
    .to(one('[data-shadow]'), { autoAlpha: 0.5, duration: 8 }, 66)
    // 6. Дом отходит, появляется блок технологий
    .to(canvas, { x: () => m().x2, y: () => m().y2, scale: () => m().s2, duration: 18, ease: 'power2.inOut' }, 76)
    .fromTo(tech, { autoAlpha: 0 }, { autoAlpha: 1, duration: 3 }, 82)
    .fromTo(q('[data-tech-item]'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 7, stagger: 2.5, ease: 'power2.out' }, 82)
    .fromTo(q('[data-tech-rule]'), { scaleX: 0 }, { scaleX: 1, duration: 7, stagger: 2.5, ease: 'power2.inOut' }, 82)
    .to({}, { duration: 6 }, 94)

  /* ---------- Курсор: дом и надпись едва заметно смещаются ---------- */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const inner = one('[data-house-inner]')
    const word = one('[data-wordmark]')
    const hx = gsap.quickTo(inner, 'x', { duration: 1.6, ease: 'power3.out' })
    const hy = gsap.quickTo(inner, 'y', { duration: 1.6, ease: 'power3.out' })
    const wx = gsap.quickTo(word, 'x', { duration: 2.2, ease: 'power3.out' })
    let raf = 0
    let nx = 0
    let ny = 0
    const apply = () => {
      raf = 0
      hx(nx * 10)
      hy(ny * 6)
      wx(-nx * 18)
    }
    listen(stage, 'pointermove', (e) => {
      const ev = e as PointerEvent
      nx = (ev.clientX / stage.clientWidth) * 2 - 1
      ny = (ev.clientY / stage.clientHeight) * 2 - 1
      if (!raf) raf = requestAnimationFrame(apply)
    }, { passive: true })
    listen(stage, 'pointerleave', () => {
      nx = 0
      ny = 0
      apply()
    })
  }

  return () => {
    ScrollTrigger.removeEventListener('refreshInit', reset)
  }
})
</script>

<template>
  <section ref="root" class="hl" :aria-labelledby="titleId">
    <div class="hl__stage" data-stage>
      <header class="hl__header" data-header>
        <a class="hl__logo" href="/" data-reveal data-nav>{{ brand }}</a>
        <nav class="hl__nav" aria-label="Основная навигация">
          <ul :id="menuId" class="hl__menu" data-menu :class="{ 'is-open': menuOpen }">
            <li v-for="(item, ni) in HERO_NAV" :key="item.href" data-reveal data-nav>
              <a class="hl__link" :href="item.href" @click="menuOpen = false"><span data-menu-item :style="{ '--i': ni }">{{ item.label }}</span></a>
            </li>
          </ul>
        </nav>
        <button
          type="button"
          class="hl__burger"
          :aria-expanded="menuOpen"
          :aria-controls="menuId"
          data-reveal
          data-nav
          @click="menuOpen = !menuOpen"
        >
          {{ menuOpen ? 'Закрыть' : 'Меню' }}
        </button>
      </header>

      <div class="hl__scene">
        <div class="hl__wordmark-wrap" data-wordmark-wrap>
          <svg class="hl__wordmark" data-wordmark data-reveal viewBox="30 -735 2948 855" aria-hidden="true" focusable="false">
            <text x="0" y="0" textLength="2998" lengthAdjust="spacing">{{ brand }}</text>
          </svg>
        </div>

        <div class="hl__canvas" data-canvas>
          <div class="hl__house" data-house data-reveal>
            <div class="hl__house-inner" data-house-inner>
              <span class="hl__shadow" data-shadow aria-hidden="true"><span /><span /></span>

              <picture class="hl__layer hl__layer--stage" data-layer="frame" aria-hidden="true">
                <source type="image/avif" :srcset="frame.avif" :sizes="SIZES">
                <source type="image/webp" :srcset="frame.webp" :sizes="SIZES">
                <img :src="frame.fallback" :width="house.width" :height="house.height" alt="" loading="lazy" fetchpriority="low" decoding="async">
              </picture>

              <picture class="hl__layer" data-layer="realistic" aria-hidden="true">
                <source type="image/avif" :srcset="real.avif" :sizes="SIZES">
                <source type="image/webp" :srcset="real.webp" :sizes="SIZES">
                <img :src="real.fallback" :width="house.width" :height="house.height" alt="" decoding="async">
              </picture>

              <div class="hl__clay hl__layer--stage" data-clay aria-hidden="true">
                <picture
                  v-for="side in ['left', 'right']"
                  :key="side"
                  class="hl__layer hl__clay-half"
                  :class="`hl__clay-half--${side}`"
                  data-clay-half
                  :style="{ '--split': SPLIT }"
                >
                  <source type="image/avif" :srcset="clay.avif" :sizes="SIZES">
                  <source type="image/webp" :srcset="clay.webp" :sizes="SIZES">
                  <img :src="clay.fallback" :width="house.width" :height="house.height" alt="" loading="lazy" fetchpriority="low" decoding="async">
                </picture>
              </div>

              <picture class="hl__layer" data-layer="lifestyle">
                <source type="image/avif" :srcset="life.avif" :sizes="SIZES">
                <source type="image/webp" :srcset="life.webp" :sizes="SIZES">
                <img
                  :src="life.fallback"
                  :width="house.width"
                  :height="house.height"
                  :alt="house.lifestyle.alt"
                  fetchpriority="high"
                  decoding="async"
                >
              </picture>
            </div>
          </div>
        </div>
      </div>

      <div class="hl__intro" data-intro>
        <h1 :id="titleId" class="hl__title">
          <span class="hl__mask" data-line data-reveal><span>{{ t.title }}</span></span>
        </h1>
        <p class="hl__lead" data-reveal data-fade>{{ t.lead }}</p>
        <div class="hl__actions" data-reveal data-fade>
          <a class="hl__cta" :href="t.primaryCta.href">{{ t.primaryCta.label }}</a>
          <a class="hl__more" :href="t.secondaryCta.href">{{ t.secondaryCta.label }}</a>
        </div>
      </div>

      <div class="hl__scroll" data-scroll aria-hidden="true">
        <span data-reveal data-fade>Листайте</span>
      </div>

      <p class="hl__statement" data-statement>
        <span v-for="line in t.statement" :key="line" class="hl__mask" data-statement-line><span>{{ line }}</span></span>
      </p>

      <aside class="hl__tech" data-tech :aria-label="t.technologies.kicker">
        <p class="hl__kicker" data-tech-item>{{ t.technologies.kicker }}</p>
        <ol class="hl__tech-list">
          <li v-for="(item, i) in HERO_TECHNOLOGIES" :key="item" class="hl__tech-item" data-tech-item>
            <span class="hl__tech-rule" data-tech-rule aria-hidden="true" />
            <span class="hl__tech-num">{{ pad2(i + 1) }}</span>
            <span class="hl__tech-name">{{ item }}</span>
          </li>
        </ol>
        <a class="hl__more" :href="t.technologies.link.href" data-tech-item>{{ t.technologies.link.label }} <span aria-hidden="true">↓</span></a>
      </aside>
    </div>
  </section>
</template>

<style scoped>
/* ===== Основа ===== */
.hl {
  --bg: #f2efe8;
  --ink: #30382d;
  --muted: rgb(48 56 45 / 0.62);
  --rule: rgb(48 56 45 / 0.18);
  --wood: #ddd2bf;
  --gutter: clamp(1rem, 0.4rem + 2.6vw, 3.75rem);
  /* кадр с домом: доля ширины сцены, центр по X, верх (в cqi сцены) */
  --cw: 0.72;
  --cx: 0.6;
  --ct: 9;
  --ratio: 1.9;

  position: relative;
  isolation: isolate;
  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
  overflow: clip;
}

@media (max-width: 767px) {
  .hl {
    --cw: 1;
    --cx: 0.5;
    --ct: 7;
    --ratio: 1.62;
  }
}

.hl__stage {
  position: relative;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  min-block-size: 100vh;
  min-block-size: 100svh;
  inline-size: 100%;
}

/* ===== Навигация ===== */
.hl__header {
  position: relative;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 2rem;
  padding: clamp(1.25rem, 0.9rem + 1.2vw, 2.25rem) var(--gutter);
}

.hl__logo {
  margin-inline-end: auto;
  color: inherit;
  font-size: clamp(1.125rem, 1rem + 0.5vw, 1.5rem);
  font-weight: 800;
  letter-spacing: -0.035em;
  text-decoration: none;
}

.hl__menu {
  margin: 0;
  padding: 0;
  list-style: none;
}

.hl__link {
  display: inline-flex;
  align-items: center;
  min-block-size: 2.75rem;
  color: inherit;
  font-size: var(--doma-fs-sm);
  font-weight: 500;
  text-decoration: none;
  opacity: 0.78;
  transition: opacity 0.4s;
}

.hl__link:hover,
.hl__link:focus-visible {
  opacity: 1;
}

.hl__burger {
  min-block-size: 2.75rem;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  font-size: var(--doma-fs-sm);
  font-weight: 600;
  cursor: pointer;
}

.hl__menu {
  position: absolute;
  inset-inline: 0;
  inset-block-start: 100%;
  display: grid;
  padding: 0.5rem var(--gutter) 1.5rem;
  background: var(--bg);
}

.hl__menu .hl__link {
  font-size: var(--doma-fs-lg);
}

@media (min-width: 900px) {
  .hl__menu {
    position: static;
    display: flex;
    gap: clamp(1.5rem, 0.5rem + 2vw, 3rem);
    padding: 0;
    background: none;
  }

  .hl__menu .hl__link {
    font-size: var(--doma-fs-sm);
  }

  .hl__burger {
    display: none;
  }
}

.hl__link:focus-visible,
.hl__burger:focus-visible,
.hl__logo:focus-visible,
.hl__cta:focus-visible,
.hl__more:focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: 4px;
}

/* ===== Сцена ===== */
.hl__scene {
  container-type: inline-size;
  position: relative;
  z-index: 1;
  align-self: center;
  justify-self: center;
  inline-size: min(94vw, calc((100svh - 12rem) * var(--ratio)));
  aspect-ratio: var(--ratio);
}



.hl__wordmark-wrap {
  position: absolute;
  inset-inline: 0;
  inset-block-start: 0;
}

.hl__wordmark {
  display: block;
  inline-size: 100%;
  block-size: auto;
  overflow: visible;
  fill: var(--wood);
  font-family: inherit;
  font-size: 1000px;
  font-weight: 800;
}

.hl__canvas {
  position: absolute;
  inset-inline-start: calc((var(--cx) - var(--cw) / 2) * 100%);
  inset-block-start: calc(var(--ct) * 1cqi);
  inline-size: calc(var(--cw) * 100%);
  aspect-ratio: 1672 / 941;
  transform-origin: 51.05% 49.2%;
  will-change: transform;
}

.hl__house,
.hl__house-inner {
  container-type: inline-size;
  position: absolute;
  inset: 0;
}

.hl__layer,
.hl__layer img {
  position: absolute;
  inset: 0;
  inline-size: 100%;
  block-size: 100%;
}

.hl__layer img {
  object-fit: contain;
}

.hl__clay {
  position: absolute;
  inset: 0;
}

.hl__clay-half--left {
  clip-path: inset(0 calc((1 - var(--split)) * 100%) 0 0);
}

.hl__clay-half--right {
  clip-path: inset(0 0 0 calc(var(--split) * 100%));
}

/* Мягкая тень дома без окружения */
.hl__shadow {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.hl__shadow span {
  position: absolute;
  border-radius: 50%;
  background: #4a3f2c;
}

.hl__shadow span:first-child {
  inset-inline-start: 4%;
  inset-block-start: 74%;
  inline-size: 92%;
  block-size: 9%;
  opacity: 0.14;
  filter: blur(1.8cqi);
}

.hl__shadow span:last-child {
  inset-inline-start: 10%;
  inset-block-start: 78.4%;
  inline-size: 82%;
  block-size: 2.6%;
  opacity: 0.26;
  filter: blur(0.6cqi);
}

/* ===== Тексты ===== */
.hl__mask {
  display: block;
  overflow: clip;
  padding-block-end: 0.08em;
}

.hl__mask > span {
  display: block;
}

.hl__intro {
  position: absolute;
  z-index: 3;
  inset-inline-start: var(--gutter);
  inset-block-end: clamp(1.5rem, 1rem + 3svh, 4rem);
  display: grid;
  gap: clamp(0.75rem, 0.5rem + 0.6vw, 1.25rem);
  max-inline-size: min(24rem, 30vw);
}

.hl__title {
  margin: 0;
  font-size: clamp(2.25rem, 1.4rem + 2.6vw, 4.5rem);
  font-weight: 600;
  line-height: 1;
  letter-spacing: -0.045em;
  text-wrap: balance;
}

.hl__lead {
  margin: 0;
  color: var(--muted);
  font-size: clamp(1rem, 0.9rem + 0.35vw, 1.25rem);
  line-height: 1.45;
  text-wrap: pretty;
}

.hl__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem 1.75rem;
  margin-block-start: 0.5rem;
}

.hl__cta {
  display: inline-flex;
  align-items: center;
  min-block-size: 3.125rem;
  padding-inline: 1.625rem;
  border-radius: 999px;
  background: var(--ink);
  color: var(--bg);
  font-size: var(--doma-fs-sm);
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
  transition: background-color 0.5s var(--doma-ease-out);
}

.hl__cta:hover,
.hl__cta:focus-visible {
  background: #1f251d;
}

.hl__more {
  display: inline-flex;
  align-items: center;
  gap: 0.4em;
  min-block-size: 2.75rem;
  color: inherit;
  font-size: var(--doma-fs-sm);
  font-weight: 600;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.35em;
  text-decoration-color: var(--rule);
  transition: text-decoration-color 0.4s;
}

.hl__more:hover,
.hl__more:focus-visible {
  text-decoration-color: currentColor;
}

@media (max-width: 767px) {
  /* на узком экране текст в потоке: сцена центрируется в оставшемся месте */
  .hl__intro {
    position: relative;
    inset: auto;
    max-inline-size: none;
    padding: 0 var(--gutter) clamp(1.5rem, 1rem + 3svh, 2.5rem);
  }
}

.hl__scroll {
  position: absolute;
  z-index: 3;
  inset-inline-end: var(--gutter);
  inset-block-end: clamp(1.5rem, 1rem + 3svh, 4rem);
  color: var(--muted);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

@media (max-width: 767px) {
  .hl__scroll {
    display: none;
  }
}

.hl__statement,
.hl__tech {
  display: none;
}

.hl__statement {
  position: absolute;
  z-index: 3;
  inset-inline-start: var(--gutter);
  inset-block-end: clamp(2rem, 1rem + 8svh, 7rem);
  max-inline-size: min(28rem, 32vw);
  margin: 0;
  font-size: clamp(1.75rem, 1.1rem + 2.2vw, 3.75rem);
  font-weight: 600;
  line-height: 1.02;
  letter-spacing: -0.04em;
}

.hl__statement .hl__mask:last-child {
  color: var(--muted);
}

.hl__tech {
  position: absolute;
  z-index: 3;
  inset-inline-end: var(--gutter);
  inset-block-start: 50%;
  inline-size: min(26rem, 32vw);
  translate: 0 -50%;
}

.hl__kicker {
  margin: 0 0 1.25rem;
  color: var(--muted);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.hl__tech-list {
  margin: 0 0 1.25rem;
  padding: 0;
  list-style: none;
}

.hl__tech-item {
  position: relative;
  display: flex;
  align-items: baseline;
  gap: 1rem;
  padding-block: 1rem;
  font-size: clamp(1.125rem, 0.9rem + 0.8vw, 1.75rem);
  font-weight: 600;
  letter-spacing: -0.025em;
}

.hl__tech-rule {
  position: absolute;
  inset-inline: 0;
  inset-block-start: 0;
  block-size: 1px;
  background: var(--rule);
  transform-origin: left center;
}

.hl__tech-num {
  color: var(--muted);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 767px) {
  .hl__statement {
    inset-inline-end: var(--gutter);
    max-inline-size: none;
  }

  .hl__tech {
    inset-block: auto clamp(1.25rem, 1rem + 2svh, 2.5rem);
    inset-inline-start: var(--gutter);
    inline-size: auto;
    translate: none;
  }

  .hl__tech-item {
    padding-block: 0.65rem;
  }
}

/* ===== Без анимации (reduced motion / без JS): первый экран с фото участка ===== */
.hl__layer--stage,
.hl__shadow {
  display: none;
}

/* ===== Режим сцены ===== */
@media (prefers-reduced-motion: no-preference) {
  .doma-motion .hl {
    block-size: 400vh;
    block-size: 400svh;
  }

  .doma-motion .hl__stage {
    position: sticky;
    inset-block-start: 0;
    block-size: 100vh;
    block-size: 100svh;
  }

  .doma-motion .hl__layer--stage,
  .doma-motion .hl__shadow,
  .doma-motion .hl__statement,
  .doma-motion .hl__tech {
    display: block;
  }

  /* Мягкие маски: --mask (появление снизу), --wipe (смена фото на модель) */
  .doma-motion .hl__house {
    --mask: 0;
    -webkit-mask-image: linear-gradient(to top, #000 calc(var(--mask) * 140% - 40%), transparent calc(var(--mask) * 140%));
    mask-image: linear-gradient(to top, #000 calc(var(--mask) * 140% - 40%), transparent calc(var(--mask) * 140%));
  }

  .doma-motion .hl__clay {
    --wipe: 0;
    -webkit-mask-image: linear-gradient(to right, #000 calc(var(--wipe) * 130% - 30%), transparent calc(var(--wipe) * 130%));
    mask-image: linear-gradient(to right, #000 calc(var(--wipe) * 130% - 30%), transparent calc(var(--wipe) * 130%));
  }

  /* Исходные состояния — совпадают с началом таймлайна */
  .doma-motion [data-layer='frame'],
  .doma-motion .hl__shadow,
  .doma-motion .hl__statement,
  .doma-motion .hl__tech { opacity: 0; }
}
</style>
