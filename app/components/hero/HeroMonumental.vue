<script setup lang="ts">
/**
 * Monumental Architecture.
 *
 * Молочный фон, огромный вордмарк «ДОМА» на 92% ширины, дом-рендер без фона
 * перед типографикой: перекрывает нижнюю часть букв. Закреплённая сцена
 * ~300svh (position: sticky + ScrollTrigger scrub):
 *   1. «ДОМА» уходит вверх, дом увеличивается и встаёт в центр;
 *   2. появляется философия компании;
 *   3. фото → белая архитектурная модель → чертёж (смена рендеров одной камеры);
 *   4. каркас «вырастает» от земли;
 *   5. разнесённый вид: раскрываются конструктивные слои с выносками.
 *
 * Без 3D: все состояния — заранее отрендеренные кадры (public/images/hero).
 * Скролл не перехватывается: сцена — обычный sticky-блок, анимация лишь
 * следует за положением скролла.
 */
import { onBeforeUnmount, ref, useId, watch } from 'vue'
import { useHead } from '#imports'
import '@fontsource-variable/manrope'
import manropeCyrillic from '@fontsource-variable/manrope/files/manrope-cyrillic-wght-normal.woff2?url'
import {
  HERO_CONTENT,
  HERO_HOUSE,
  HERO_NAV,
  HERO_PHILOSOPHY,
  HERO_TECHNOLOGIES,
  renderSources,
} from '~/data/hero'
import { useHeroMotion } from '~/composables/hero/useHeroMotion'

const root = ref<HTMLElement | null>(null)
const titleId = useId()
const menuId = useId()
const c = HERO_CONTENT
const house = HERO_HOUSE
const parts = house.explodedParts
const steps = ['Дом', 'Модель', 'Чертёж', 'Каркас', 'Конструкция']
const pad2 = (n: number) => String(n).padStart(2, '0')

/** Ширина картинки ≈ ширина сцены (92vw) × доля холста; при скролле дом крупнее. */
const SIZES = '(max-width: 767px) 92vw, 90vw'
const base = renderSources(house.stages.realistic.name)
const layers = (['clay', 'wireframe', 'frame', 'exploded'] as const).map((key) => ({
  key,
  ...renderSources(house.stages[key].name),
}))

/* Геометрия дома на кадре — из альфа-канала рендеров. */
const B = house.bounds
const ORIGIN_X = (B.left + B.right) / 2
const ORIGIN_Y = (B.top + B.bottom) / 2
/** Содержимое house-exploded по горизонтали и центр по вертикали (доли кадра). */
const EXPLODED = { left: 0.194, right: 0.808, centerY: 0.504, height: 0.99 }
/** Колонка подписей разнесённого вида, % ширины кадра. */
const LABEL_X = 83

useHead({
  link: [
    {
      key: 'hero-lcp',
      rel: 'preload',
      as: 'image',
      type: 'image/avif',
      imagesrcset: base.avif,
      imagesizes: SIZES,
      fetchpriority: 'high',
    },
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

useHeroMotion(root, ({ q, gsap, ScrollTrigger, reduce, compact, root: el }) => {
  if (reduce) return

  const one = (s: string) => q(s)[0]!
  const stage = one('[data-stage]')
  const header = one('[data-header]')
  const footer = one('[data-footer]')
  const scene = one('[data-scene]')
  const canvas = one('[data-canvas]')
  const realistic = one('[data-layer="realistic"]')
  const clay = one('[data-layer="clay"]')
  const wire = one('[data-layer="wireframe"]')
  const frame = one('[data-layer="frame"]')
  const exploded = one('[data-layer="exploded"]')
  const partEls = q('[data-part]')

  /* ---------- Интро ---------- */
  gsap
    .timeline({ defaults: { ease: 'expo.out' } })
    .fromTo(q('[data-nav]'), { autoAlpha: 0, y: -12 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.06 }, 0)
    .fromTo(
      one('[data-wordmark]'),
      { clipPath: 'inset(100% 0% 0% 0%)', autoAlpha: 1 },
      { clipPath: 'inset(0% 0% 0% 0%)', autoAlpha: 1, duration: 1.6, ease: 'expo.inOut' },
      0.15,
    )
    .fromTo(one('[data-house]'), { autoAlpha: 0, y: 48 }, { autoAlpha: 1, y: 0, duration: 1.6, ease: 'power3.out' }, 0.75)
    .fromTo(q('[data-line]'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.1 }, 1.2)
    .fromTo(one('[data-scroll-hint]'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }, 1.6)

  /* ---------- Геометрия сцены (без учёта transform: offset*) ---------- */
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
    const stageH = stage.clientHeight
    const vw = stage.clientWidth
    const gutter = compact ? 16 : 40
    const gap = compact ? 16 : 28
    const top = header.offsetTop + header.offsetHeight + gap
    const bottom = footer.offsetTop - gap
    const cW = canvas.offsetWidth
    const cH = canvas.offsetHeight
    const cLeft = scene.offsetLeft + canvas.offsetLeft
    const cTop = scene.offsetTop + canvas.offsetTop
    const originX = cLeft + ORIGIN_X * cW
    const originY = cTop + ORIGIN_Y * cH
    const centerX = vw / 2
    const centerY = (top + bottom) / 2

    // Фаза 1: дом крупнее и в центре свободной области.
    const houseW = (B.right - B.left) * cW
    const houseH = (B.bottom - B.top) * cH
    const s1 = Math.min(compact ? 1.4 : 1.22, (bottom - top) / houseH, (vw - gutter * 2) / houseW)

    // Фаза 5: разнесённый вид + колонка подписей, вписанные в ту же область.
    const labelW = Math.max(0, ...partEls.map((p) => p.offsetWidth))
    const groupL = EXPLODED.left * cW
    const groupR = Math.max(EXPLODED.right * cW, (LABEL_X / 100) * cW + labelW)
    const s2 = Math.min(s1, (bottom - top) / (EXPLODED.height * cH), (vw - gutter * 2) / (groupR - groupL))
    const groupCenter = (groupL + groupR) / 2 / cW

    return {
      wordmarkY: -stageH * (compact ? 0.1 : 0.17),
      x1: centerX - originX,
      y1: centerY - originY,
      s1,
      x2: centerX - originX - (groupCenter - ORIGIN_X) * cW * s2,
      y2: centerY - originY - (EXPLODED.centerY - ORIGIN_Y) * cH * s2,
      s2,
    }
  }
  const m = () => (cached ??= measure())
  const resetMetrics = () => {
    cached = null
  }
  ScrollTrigger.addEventListener('refreshInit', resetMetrics)

  /* ---------- Индикатор этапа ---------- */
  const thresholds = [0.28, 0.46, 0.58, 0.74]
  let step = -1
  const setStep = (p: number) => {
    const next = thresholds.filter((t) => p >= t).length
    if (next === step) return
    step = next
    el.dataset.step = String(next)
  }
  setStep(0)

  /* ---------- Скролл-сцена: позиции — в «единицах» таймлайна (0…100) ---------- */
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.8,
      invalidateOnRefresh: true,
      onUpdate: (self) => setStep(self.progress),
    },
  })

  tl
    // 1. Надпись вверх, дом крупнее и в центр
    .to(one('[data-intro]'), { autoAlpha: 0, y: -24, duration: 8 }, 0)
    .to(one('[data-scroll]'), { autoAlpha: 0, duration: 6 }, 0)
    .to(one('[data-wordmark-wrap]'), { y: () => m().wordmarkY, duration: 30, ease: 'power1.inOut' }, 0)
    // гаснет раньше, чем доходит до шапки: «уходит под лист» и остаётся фактурой фона
    .to(one('[data-wordmark-wrap]'), { autoAlpha: 0.12, duration: 22 }, 4)
    .to(canvas, { x: () => m().x1, y: () => m().y1, scale: () => m().s1, duration: 22, ease: 'power2.inOut' }, 0)
    .fromTo(one('[data-steps]'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 6 }, 10)
    // 2. Философия
    .fromTo(one('[data-philosophy]'), { autoAlpha: 0, y: 32 }, { autoAlpha: 1, y: 0, duration: 10 }, 14)
    // 3. Фото → белая модель: «сканирующая» линия и шторка слева направо
    .fromTo(one('[data-scan]'), { autoAlpha: 0, xPercent: 0 }, { autoAlpha: 1, duration: 2 }, 28)
    .to(one('[data-scan]'), { xPercent: 100, duration: 16, ease: 'power1.inOut' }, 28)
    .fromTo(clay, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 16, ease: 'power1.inOut' }, 28)
    .to(one('[data-scan]'), { autoAlpha: 0, duration: 2 }, 42)
    .set(realistic, { autoAlpha: 0 }, 44)
    // 3b. Модель → чертёж
    .fromTo(wire, { autoAlpha: 0 }, { autoAlpha: 1, duration: 10 }, 46)
    .to(clay, { autoAlpha: 0, duration: 10 }, 50)
    .to(one('[data-shadow]'), { autoAlpha: 0, duration: 10 }, 46)
    // 4. Каркас вырастает от земли
    .to(one('[data-philosophy]'), { autoAlpha: 0, y: -24, duration: 8 }, 58)
    .fromTo(frame, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 12, ease: 'power1.inOut' }, 58)
    .to(wire, { autoAlpha: 0, duration: 6 }, 66)
    // 5. Разнесённый вид и выноски
    .to(canvas, { x: () => m().x2, y: () => m().y2, scale: () => m().s2, duration: 18, ease: 'power2.inOut' }, 72)
    .to(frame, { autoAlpha: 0, duration: 8 }, 76)
    .fromTo(exploded, { autoAlpha: 0, scale: 0.94, y: 24 }, { autoAlpha: 1, scale: 1, y: 0, duration: 12, ease: 'power2.out' }, 74)
    .fromTo(q('[data-part-line]'), { scaleX: 0 }, { scaleX: 1, duration: 4, stagger: 1.2 }, 86)
    .fromTo(partEls, { autoAlpha: 0 }, { autoAlpha: 1, duration: 4, stagger: 1.2 }, 86.5)
    .fromTo(one('[data-legend]'), { autoAlpha: 0 }, { autoAlpha: compact ? 1 : 0, duration: 6 }, 86)
    // Небольшая пауза на финальном кадре перед выходом из сцены
    .to({}, { duration: 4 }, 96)

  return () => {
    ScrollTrigger.removeEventListener('refreshInit', resetMetrics)
    delete el.dataset.step
  }
})
</script>

<template>
  <section ref="root" class="hm" :aria-labelledby="titleId">
    <div class="hm__stage" data-stage>
      <header class="hm__header" data-header>
        <a class="hm__logo" href="/" data-reveal data-nav>{{ c.brand }}</a>

        <nav class="hm__nav" aria-label="Основная навигация">
          <ul :id="menuId" class="hm__menu" data-menu :class="{ 'is-open': menuOpen }">
            <li v-for="(item, ni) in HERO_NAV" :key="item.href" data-reveal data-nav>
              <a class="hm__link" :href="item.href" @click="menuOpen = false"><span data-menu-item :style="{ '--i': ni }">{{ item.label }}</span></a>
            </li>
            <li class="hm__menu-cta">
              <div data-menu-item :style="{ '--i': HERO_NAV.length }">
                <a class="hm__cta" :href="c.primaryCta.href" @click="menuOpen = false">{{ c.primaryCta.label }}</a>
              </div>
            </li>
          </ul>
        </nav>

        <a class="hm__cta hm__cta--header" :href="c.primaryCta.href" data-reveal data-nav>{{ c.primaryCta.label }}</a>
        <button
          type="button"
          class="hm__burger"
          :aria-expanded="menuOpen"
          :aria-controls="menuId"
          data-reveal
          data-nav
          @click="menuOpen = !menuOpen"
        >
          {{ menuOpen ? 'Закрыть' : 'Меню' }}
        </button>
      </header>

      <div class="hm__scene" data-scene>
        <div class="hm__wordmark-wrap" data-wordmark-wrap>
          <svg
            class="hm__wordmark"
            data-wordmark
            data-reveal
            viewBox="30 -735 2948 855"
            aria-hidden="true"
            focusable="false"
          >
            <!-- textLength фиксирует ширину до загрузки шрифта: без сдвигов вёрстки -->
            <text x="0" y="0" textLength="2998" lengthAdjust="spacing">{{ c.brand }}</text>
          </svg>
        </div>

        <div class="hm__canvas" data-canvas>
          <div class="hm__house" data-house data-reveal>
            <span class="hm__shadow" data-shadow aria-hidden="true"><span /><span /></span>

            <picture class="hm__layer hm__layer--realistic" data-layer="realistic">
              <source type="image/avif" :srcset="base.avif" :sizes="SIZES">
              <source type="image/webp" :srcset="base.webp" :sizes="SIZES">
              <img
                :src="base.fallback"
                :width="house.width"
                :height="house.height"
                :alt="house.stages.realistic.alt"
                fetchpriority="high"
                decoding="async"
              >
            </picture>

            <picture
              v-for="l in layers"
              :key="l.key"
              class="hm__layer hm__layer--stage"
              :class="`hm__layer--${l.key}`"
              :data-layer="l.key"
              aria-hidden="true"
            >
              <source type="image/avif" :srcset="l.avif" :sizes="SIZES">
              <source type="image/webp" :srcset="l.webp" :sizes="SIZES">
              <img :src="l.fallback" :width="house.width" :height="house.height" alt="" loading="lazy" fetchpriority="low" decoding="async">
            </picture>

            <span class="hm__scan" data-scan aria-hidden="true"><span /></span>

            <ol class="hm__parts" aria-label="Конструкция дома">
              <li
                v-for="(p, i) in parts"
                :key="p.label"
                class="hm__part"
                data-part
                :style="{ '--y': p.y, '--edge': p.edge, '--label-x': LABEL_X }"
              >
                <span class="hm__part-line" data-part-line aria-hidden="true" />
                <span class="hm__part-num" aria-hidden="true">{{ pad2(i + 1) }}</span>
                <span class="hm__part-name">{{ p.label }}</span>
              </li>
            </ol>
          </div>
        </div>
      </div>

      <div class="hm__footer" data-footer>
        <div class="hm__intro" data-intro>
          <h1 :id="titleId" class="hm__title" data-reveal data-line>{{ c.title }}</h1>
          <p class="hm__tech" data-reveal data-line>
            <template v-for="(t, i) in HERO_TECHNOLOGIES" :key="t">
              <span v-if="i" aria-hidden="true"> · </span>{{ t }}
            </template>
          </p>
        </div>

        <div class="hm__philosophy" data-philosophy>
          <p class="hm__kicker">{{ HERO_PHILOSOPHY.kicker }}</p>
          <p class="hm__philosophy-text">{{ HERO_PHILOSOPHY.text }}</p>
        </div>

        <ol class="hm__legend" data-legend aria-hidden="true">
          <li v-for="(p, i) in parts" :key="p.label"><span>{{ pad2(i + 1) }}</span> {{ p.label }}</li>
        </ol>

        <div class="hm__side">
          <div class="hm__scroll" data-scroll aria-hidden="true">
            <div class="hm__scroll-hint" data-scroll-hint data-reveal>
              <span>Листайте</span>
              <span class="hm__scroll-track"><span /></span>
            </div>
          </div>
          <ol class="hm__steps" data-steps aria-hidden="true">
            <li v-for="(s, i) in steps" :key="s" class="hm__step" :class="`hm__step--${i}`">
              <span>{{ pad2(i + 1) }}</span> {{ s }}
            </li>
          </ol>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* ===== Основа ===== */
.hm {
  --bg: #f5f3ee;
  --ink: #242824;
  --muted: rgb(36 40 36 / 0.58);
  --rule: rgb(36 40 36 / 0.16);
  /* доля ширины сцены, которую занимает кадр с домом */
  --cw: 0.86;
  --gutter: clamp(1rem, 0.5rem + 2.2vw, 3.5rem);

  position: relative;
  isolation: isolate;
  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
  font-feature-settings: 'ss01';
  overflow: clip;
}

@media (max-width: 767px) {
  .hm {
    --cw: 1;
  }
}

.hm__stage {
  position: relative;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  min-block-size: 100vh;
  min-block-size: 100svh;
  inline-size: 100%;
}

/* ===== Навигация ===== */
.hm__header {
  position: relative;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: clamp(1rem, 0.5rem + 2vw, 3rem);
  padding: clamp(1rem, 0.7rem + 1vw, 2rem) var(--gutter);
  /* сплошной фон: уходящий вверх вордмарк скрывается под шапкой, навигация всегда читаема */
  background: var(--bg);
}

.hm__logo {
  margin-inline-end: auto;
  color: inherit;
  font-size: clamp(1.125rem, 1rem + 0.5vw, 1.625rem);
  font-weight: 800;
  letter-spacing: -0.035em;
  text-decoration: none;
}

.hm__menu {
  margin: 0;
  padding: 0;
  list-style: none;
}

.hm__link {
  position: relative;
  display: inline-flex;
  align-items: center;
  min-block-size: 2.75rem;
  color: inherit;
  font-size: var(--doma-fs-sm);
  font-weight: 500;
  text-decoration: none;
}

.hm__link::after {
  content: '';
  position: absolute;
  inset-inline: 0;
  inset-block-end: 0.6rem;
  block-size: 1px;
  background: currentColor;
  transform: scaleX(0);
  transform-origin: right;
  transition: transform 0.4s var(--doma-ease-out);
}

.hm__link:hover::after,
.hm__link:focus-visible::after {
  transform: scaleX(1);
  transform-origin: left;
}

.hm__cta {
  display: inline-flex;
  align-items: center;
  min-block-size: 2.875rem;
  padding-inline: 1.375rem;
  background: var(--ink);
  color: var(--bg);
  font-size: var(--doma-fs-sm);
  font-weight: 600;
  letter-spacing: -0.005em;
  text-decoration: none;
  white-space: nowrap;
  transition: background-color 0.3s;
}

.hm__cta:hover,
.hm__cta:focus-visible {
  background: #000;
}

.hm__burger {
  min-block-size: 2.75rem;
  padding-inline: 0.25rem;
  border: 0;
  border-block-end: 1px solid currentColor;
  background: none;
  color: inherit;
  font-family: inherit;
  font-size: var(--doma-fs-sm);
  font-weight: 600;
  line-height: 1;
  cursor: pointer;
}

.hm__link:focus-visible,
.hm__cta:focus-visible,
.hm__burger:focus-visible,
.hm__logo:focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: 4px;
}

.hm__menu-cta {
  display: none;
}

/* Мобильное меню — панель под шапкой */
.hm__menu {
  position: absolute;
  inset-inline: 0;
  inset-block-start: 100%;
  z-index: 6;
  display: grid;
  gap: 0.25rem;
  padding: 0.5rem var(--gutter) 1.5rem;
  border-block-end: 1px solid var(--rule);
  background: var(--bg);
}

.hm__menu .hm__link {
  font-size: var(--doma-fs-lg);
  font-weight: 600;
}

.hm__menu .hm__menu-cta {
  display: block;
  margin-block-start: 0.75rem;
}

@media (max-width: 559px) {
  .hm__cta--header {
    display: none;
  }
}

@media (min-width: 900px) {
  .hm__menu {
    position: static;
    display: flex;
    gap: clamp(1.25rem, 0.5rem + 1.6vw, 2.75rem);
    padding: 0;
    border: 0;
    background: none;
  }

  .hm__menu .hm__link {
    font-size: var(--doma-fs-sm);
    font-weight: 500;
  }

  .hm__menu .hm__menu-cta,
  .hm__burger {
    display: none;
  }
}

/* ===== Сцена: вордмарк + дом ===== */
.hm__scene {
  container-type: inline-size;
  position: relative;
  z-index: 1;
  align-self: center;
  justify-self: center;
  /* 92% ширины экрана, но не выше доступной высоты (широкие низкие экраны) */
  inline-size: min(92vw, calc((100svh - 15rem) * 2.304));
  aspect-ratio: 2.304;
}

@media (max-width: 767px) {
  .hm__scene {
    inline-size: min(92vw, calc((100svh - 14rem) * 2.066));
    aspect-ratio: 2.066;
  }
}

.hm__wordmark-wrap {
  position: absolute;
  inset-inline: 0;
  inset-block-start: 0;
}

.hm__wordmark {
  display: block;
  inline-size: 100%;
  block-size: auto;
  overflow: visible;
  fill: var(--ink);
  font-family: inherit;
  font-size: 1000px;
  font-weight: 800;
}

.hm__canvas {
  position: absolute;
  inset-inline-start: calc((1 - var(--cw)) * 50%);
  /* верх кадра подобран так, чтобы конёк крыши заходил на середину букв */
  inset-block-start: calc((11 - 9.9 * var(--cw)) * 1cqi);
  inline-size: calc(var(--cw) * 100%);
  aspect-ratio: 1672 / 941;
  transform-origin: 51.05% 49.2%;
  will-change: transform;
}

.hm__house {
  container-type: inline-size;
  position: absolute;
  inset: 0;
}

.hm__layer,
.hm__layer img {
  position: absolute;
  inset: 0;
  inline-size: 100%;
  block-size: 100%;
}

.hm__layer img {
  object-fit: contain;
}

/* Мягкая контактная тень: размытые плоские пятна, без градиентов */
.hm__shadow {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.hm__shadow span {
  position: absolute;
  border-radius: 50%;
  background: var(--ink);
}

.hm__shadow span:first-child {
  inset-inline-start: 6%;
  inset-block-start: 75.5%;
  inline-size: 90%;
  block-size: 8%;
  opacity: 0.16;
  filter: blur(1.4cqi);
}

.hm__shadow span:last-child {
  inset-inline-start: 11%;
  inset-block-start: 78.6%;
  inline-size: 81%;
  block-size: 2.4%;
  opacity: 0.32;
  filter: blur(0.45cqi);
}

.hm__scan {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.hm__scan span {
  position: absolute;
  inset-block: 8%;
  inset-inline-start: 0;
  inline-size: 1px;
  background: var(--ink);
}

/* Выноски разнесённого вида */
.hm__parts {
  margin: 0;
  padding: 0;
  list-style: none;
}

.hm__part {
  position: absolute;
  inset-block-start: calc(var(--y) * 1%);
  inset-inline-start: calc(var(--label-x) * 1%);
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  max-inline-size: 15rem;
  font-size: clamp(0.6875rem, 0.6rem + 0.25vw, 0.875rem);
  line-height: 1.2;
  translate: 0 -50%;
}

.hm__part-line {
  position: absolute;
  inset-block-start: 50%;
  inset-inline-end: calc(100% + 0.5rem);
  inline-size: calc((var(--label-x) - var(--edge)) * 1cqi - 0.5rem);
  block-size: 1px;
  background: var(--ink);
  transform-origin: left center;
}

.hm__part-num {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.hm__part-name {
  font-weight: 500;
}

@media (max-width: 767px) {
  .hm__part-name {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}

/* ===== Нижняя часть ===== */
.hm__footer {
  position: relative;
  z-index: 4;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-areas:
    'intro side'
    'philo philo';
  align-items: end;
  gap: var(--doma-space-sm) var(--doma-space-md);
  padding: 0 var(--gutter) clamp(1.25rem, 0.8rem + 1.6vw, 3rem);
}

.hm__intro {
  grid-area: intro;
  display: grid;
  gap: 0.75rem;
}

.hm__title {
  max-inline-size: 15ch;
  margin: 0;
  font-size: clamp(1.5rem, 1.05rem + 1.7vw, 3.5rem);
  font-weight: 650;
  line-height: 1.02;
  letter-spacing: -0.035em;
  text-wrap: balance;
}

.hm__tech {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-sm);
  font-weight: 500;
}

.hm__philosophy {
  grid-area: philo;
  display: grid;
  gap: 0.75rem;
  max-inline-size: 40rem;
  padding-block-start: var(--doma-space-md);
}

.hm__kicker {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.hm__philosophy-text {
  margin: 0;
  font-size: clamp(1.0625rem, 0.9rem + 0.7vw, 1.875rem);
  font-weight: 500;
  line-height: 1.3;
  letter-spacing: -0.02em;
  text-wrap: pretty;
}

.hm__side {
  grid-area: side;
  display: grid;
  justify-items: end;
}

.hm__scroll,
.hm__steps {
  grid-area: 1 / 1;
}

.hm__scroll-hint {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  writing-mode: horizontal-tb;
}

.hm__scroll-track {
  position: relative;
  inline-size: 1px;
  block-size: 3.5rem;
  overflow: clip;
  background: var(--rule);
}

.hm__scroll-track span {
  position: absolute;
  inset-inline: 0;
  inset-block-start: 0;
  block-size: 35%;
  background: var(--ink);
  animation: hm-scroll 2.2s var(--doma-ease-in-out) infinite;
}

@keyframes hm-scroll {
  0% { translate: 0 -100%; }
  100% { translate: 0 300%; }
}

.hm__steps,
.hm__legend {
  display: none;
  margin: 0;
  padding: 0;
  list-style: none;
}

.hm__legend {
  grid-area: intro;
  gap: 0.2rem;
  font-size: var(--doma-fs-xs);
  font-weight: 500;
}

.hm__legend span,
.hm__steps span {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.hm__steps {
  gap: 0.35rem;
  justify-items: end;
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.hm__step {
  opacity: 0.28;
  transition: opacity 0.4s;
}

.hm__step span {
  margin-inline-end: 0.4em;
}

/* Состояние сцены без анимации (reduced motion / без JS): дом-фото и статичный текст */
.hm__layer--stage,
.hm__scan,
.hm__parts {
  display: none;
}

/* ===== Режим сцены: только при no-preference и включённом JS ===== */
@media (prefers-reduced-motion: no-preference) {
  .doma-motion .hm {
    block-size: 300vh;
    block-size: 300svh;
  }

  .doma-motion .hm__stage {
    position: sticky;
    inset-block-start: 0;
    block-size: 100vh;
    block-size: 100svh;
  }

  .doma-motion .hm__footer {
    grid-template-areas: 'intro side';
  }

  .doma-motion .hm__philosophy {
    grid-area: intro;
    padding: 0;
  }

  .doma-motion .hm__layer--stage,
  .doma-motion .hm__scan,
  .doma-motion .hm__parts {
    display: block;
  }

  .doma-motion .hm__steps {
    display: grid;
  }

  @media (max-width: 767px) {
    .doma-motion .hm__legend {
      display: grid;
    }

    /* узкий экран: тексты сцены на всю ширину, роль индикатора этапов берёт легенда */
    .doma-motion .hm__philosophy,
    .doma-motion .hm__legend {
      grid-area: 1 / 1 / 2 / -1;
    }

    .doma-motion .hm__steps {
      display: none;
    }
  }

  /* Исходные состояния до гидрации — совпадают с началом таймлайна */
  .doma-motion .hm__layer--clay { clip-path: inset(0% 100% 0% 0%); }
  .doma-motion .hm__layer--wireframe,
  .doma-motion .hm__layer--exploded,
  .doma-motion .hm__scan,
  .doma-motion .hm__part,
  .doma-motion .hm__philosophy,
  .doma-motion .hm__steps,
  .doma-motion .hm__legend { opacity: 0; }
  .doma-motion .hm__layer--frame { clip-path: inset(100% 0% 0% 0%); }

  .hm[data-step='0'] .hm__step--0,
  .hm[data-step='1'] .hm__step--1,
  .hm[data-step='2'] .hm__step--2,
  .hm[data-step='3'] .hm__step--3,
  .hm[data-step='4'] .hm__step--4 {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .hm__scroll-track span {
    animation: none;
    block-size: 100%;
  }
}
</style>
