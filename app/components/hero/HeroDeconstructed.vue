<script setup lang="ts">
/**
 * Deconstructed Architecture — непрерывная 3D-история, управляемая скроллом.
 *
 * Первый экран: графитовая «ДОМА», перед ней дом в ракурсе 3/4 в студийном
 * свете. Сцена 400svh (sticky + ScrollTrigger scrub, обратимо):
 *   0–20%    дом собран, надпись смещается вверх;
 *   20–40%   камера приближается и меняет угол, текст о подходе;
 *   40–60%   материалы → нейтральное архитектурное представление;
 *   60–85%   exploded view: кровля, стропила, стены, перекрытия, фундамент;
 *   85–100%  подписи, финальная позиция камеры, переход к технологиям.
 *
 * 3D (Three.js + GLB) грузится лениво, после интро. До загрузки, без WebGL,
 * при Save-Data и prefers-reduced-motion показывается статичный рендер.
 * Модель — ВРЕМЕННЫЙ ресурс (см. DECONSTRUCTED_MODEL).
 */
import { onBeforeUnmount, ref, useId, watch } from 'vue'
import { useHead } from '#imports'
import '@fontsource-variable/manrope'
import manropeCyrillic from '@fontsource-variable/manrope/files/manrope-cyrillic-wght-normal.woff2?url'
import {
  DECONSTRUCTED_CONTENT,
  DECONSTRUCTED_LAYERS,
  DECONSTRUCTED_MODEL,
  HERO_CONTENT,
  HERO_HOUSE,
  HERO_NAV,
  HERO_TECHNOLOGIES,
  renderSources,
} from '~/data/hero'
import { useHeroMotion } from '~/composables/hero/useHeroMotion'
import type { DeconstructedScene, DeconstructedState, SceneArea, SceneAreas } from '~/composables/hero/deconstructedScene'

const root = ref<HTMLElement | null>(null)
const titleId = useId()
const menuId = useId()
const brand = HERO_CONTENT.brand
const t = DECONSTRUCTED_CONTENT
const house = HERO_HOUSE
const pad2 = (n: number) => String(n).padStart(2, '0')
const showTemporaryBadge = import.meta.dev && DECONSTRUCTED_MODEL.temporary

const SIZES = '(max-width: 767px) 96vw, 70vw'
const poster = renderSources(house.stages.realistic.name)
const B = house.bounds

useHead({
  link: [
    { key: 'hero-lcp', rel: 'preload', as: 'image', type: 'image/avif', imagesrcset: poster.avif, imagesizes: SIZES, fetchpriority: 'high' },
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

function webglAvailable() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

const smooth = (a: number, b: number, v: number) => {
  const x = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return x * x * (3 - 2 * x)
}

useHeroMotion(root, ({ q, gsap, ScrollTrigger, reduce, compact, listen, root: el }) => {
  if (reduce) return

  const one = (s: string) => q(s)[0]!
  const stage = one('[data-stage]')
  const header = one('[data-header]')
  const posterEl = one('[data-poster]')
  const canvasWrap = one('[data-canvas]')
  const approach = one('[data-approach]')
  const tech = one('[data-tech]')
  const legend = one('[data-legend]')
  const progressEl = one('[data-progress]')
  const percent = one('[data-percent]')
  const labels = q('[data-label]')

  /* ---------- Интро ---------- */
  gsap
    .timeline({ defaults: { ease: 'expo.out' } })
    .fromTo(q('[data-nav]'), { autoAlpha: 0, y: -10 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.05 }, 0)
    .fromTo(
      one('[data-wordmark]'),
      { clipPath: 'inset(0% 0% 100% 0%)', autoAlpha: 1, y: 30 },
      { clipPath: 'inset(0% 0% 0% 0%)', autoAlpha: 1, y: 0, duration: 1.8, ease: 'expo.inOut' },
      0.1,
    )
    .fromTo(posterEl, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 1.6, ease: 'power3.out' }, 0.7)
    .fromTo(q('[data-copy]'), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.08 }, 1.1)

  // Без WebGL и при Save-Data сцена остаётся статичным первым экраном
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true
  let tl: gsap.core.Timeline | null = null
  const goStatic = () => {
    if (tl) {
      tl.scrollTrigger?.kill()
      tl.progress(0).kill()
      tl = null
    }
    el.classList.add('is-static')
    ScrollTrigger.refresh()
  }
  if (saveData || !webglAvailable()) {
    goStatic()
    return () => el.classList.remove('is-static')
  }

  /* ---------- Геометрия: области кадра для камеры ---------- */
  const measureAreas = (): SceneAreas => {
    const vw = stage.clientWidth
    const gutter = compact ? 16 : 48
    const gap = compact ? 16 : 32
    const top = header.offsetTop + header.offsetHeight + gap
    const progressTop = offsetIn(progressEl, stage).y
    // 1. Собранный дом — ровно там, где дом на статичном рендере
    const pp = offsetIn(posterEl, stage)
    const pw = posterEl.offsetWidth
    const ph = posterEl.offsetHeight
    const assembled: SceneArea = {
      left: pp.x + B.left * pw,
      right: pp.x + B.right * pw,
      top: pp.y + B.top * ph,
      bottom: pp.y + B.bottom * ph,
    }
    // 2. Крупный план: справа от текста подхода (на мобильном — над ним)
    const ap = offsetIn(approach, stage)
    const close: SceneArea = compact
      ? { left: gutter / 2, right: vw - gutter / 2, top, bottom: ap.y - gap }
      : { left: ap.x + approach.offsetWidth + gap, right: vw - gutter, top, bottom: progressTop - gap / 2 }
    // 3. Exploded view: место под подписи справа и блок технологий слева
    const labelW = Math.max(0, ...labels.map((l) => l.offsetWidth))
    const tp = offsetIn(tech, stage)
    const exploded: SceneArea = compact
      ? { left: gutter, right: vw - gutter - labelW - 24, top, bottom: offsetIn(legend, stage).y - gap }
      : { left: tp.x + tech.offsetWidth + gap * 1.5, right: vw - gutter - labelW - 72, top, bottom: progressTop - gap / 2 }
    return { assembled, close, exploded }
  }

  /* ---------- 3D: ленивая загрузка после интро ---------- */
  const state: DeconstructedState = { progress: 0, pointerX: 0, pointerY: 0 }
  let scene: DeconstructedScene | null = null
  let cancelled = false
  let idleId = 0
  el.dataset.loading = '1'
  // Каждый раз новый <canvas>: контекст прежнего уничтожен (forceContextLoss) и повторно не используется
  let canvas: HTMLCanvasElement | null = null
  const load = () => {
    canvas = document.createElement('canvas')
    canvas.style.cssText = 'display:block;inline-size:100%;block-size:100%'
    canvasWrap.append(canvas)
    import('~/composables/hero/deconstructedScene')
      .then(({ createDeconstructedScene }) =>
        createDeconstructedScene({
          canvas: canvas!,
          url: DECONSTRUCTED_MODEL.src,
          state,
          layers: DECONSTRUCTED_LAYERS,
          labels,
          lite: compact,
          isCancelled: () => cancelled,
        }),
      )
      .then((created) => {
        if (!created) return
        if (cancelled) return created.dispose()
        scene = created
        scene.setAreas(measureAreas())
        delete el.dataset.loading
        // Рендер-постер сменяется живой сценой
        // 3D может загрузиться раньше, чем стартует интро постера: снимаем его твины
        gsap.killTweensOf(posterEl)
        gsap.to(canvasWrap, { autoAlpha: 1, duration: 1.2, ease: 'power2.inOut' })
        gsap.to(posterEl, { autoAlpha: 0, y: 0, duration: 1.2, ease: 'power2.inOut' })
      })
      .catch(() => {
        if (!cancelled) goStatic()
      })
  }
  const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback
  idleId = ric ? ric(load, { timeout: 2000 }) : window.setTimeout(load, 1200)

  const onRefresh = () => scene?.setAreas(measureAreas())
  ScrollTrigger.addEventListener('refresh', onRefresh)

  /* ---------- Прогресс и этап ---------- */
  const stageEdges = [0.2, 0.4, 0.6, 0.85]
  let stageIndex = -1
  const story = { p: 0 }
  const apply = () => {
    const p = story.p
    state.progress = p
    scene?.invalidate()
    progressEl.style.setProperty('--p', String(p))
    percent.textContent = String(Math.round(p * 100)).padStart(3, '0')
    const next = stageEdges.filter((e) => p >= e).length
    if (next !== stageIndex) {
      stageIndex = next
      el.dataset.stage = String(next)
    }
    const labelAlpha = smooth(0.85, 0.93, p)
    if (scene) gsap.set(labels, { autoAlpha: labelAlpha })
    gsap.set(legend, { autoAlpha: compact ? labelAlpha : 0 })
  }

  /* ---------- Скролл (0…100 = 0…100%) ---------- */
  tl = gsap.timeline({
    defaults: { ease: 'none' },
    onUpdate: apply,
    scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 1, invalidateOnRefresh: true },
  })
  tl
    .to(story, { p: 1, duration: 100 }, 0)
    // 0–20: надпись смещается вверх, затем уходит в фон
    .to(one('[data-wordmark-wrap]'), { yPercent: compact ? -30 : -38, duration: 22, ease: 'power1.inOut' }, 0)
    // гаснет до того, как дойдёт до навигации, и остаётся фактурой фона
    .to(one('[data-wordmark-wrap]'), { autoAlpha: 0.1, duration: 12, ease: 'power1.inOut' }, 8)
    .to(one('[data-intro]'), { autoAlpha: 0, y: -16, duration: 6 }, 14)
    // 20–40: подход
    .fromTo(approach, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 8, ease: 'power2.out' }, 22)
    .to(approach, { autoAlpha: 0, y: -16, duration: 6 }, 54)
    // 85–100: технологии
    .fromTo(tech, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 6, ease: 'power2.out' }, 88)
    .to({}, { duration: 4 }, 96)
  apply()

  /* ---------- Курсор: камера и лёгкий параллакс надписи ---------- */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const wx = gsap.quickTo(one('[data-wordmark]'), 'x', { duration: 1.6, ease: 'power3.out' })
    listen(stage, 'pointermove', (e) => {
      const ev = e as PointerEvent
      state.pointerX = (ev.clientX / stage.clientWidth) * 2 - 1
      state.pointerY = (ev.clientY / stage.clientHeight) * 2 - 1
      wx(-state.pointerX * 14)
      scene?.invalidate()
    }, { passive: true })
    listen(stage, 'pointerleave', () => {
      state.pointerX = 0
      state.pointerY = 0
      wx(0)
      scene?.invalidate()
    })
  }

  return () => {
    cancelled = true
    if (idleId) {
      const cic = (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback
      if (cic) cic(idleId)
      else window.clearTimeout(idleId)
    }
    scene?.dispose()
    scene = null
    canvas?.remove()
    canvas = null
    ScrollTrigger.removeEventListener('refresh', onRefresh)
    el.classList.remove('is-static')
    delete el.dataset.stage
    delete el.dataset.loading
  }
})
</script>

<template>
  <section ref="root" class="hd" :aria-labelledby="titleId">
    <div class="hd__stage" data-stage>
      <header class="hd__header" data-header>
        <a class="hd__logo" href="/" data-reveal data-nav>{{ brand }}</a>
        <nav class="hd__nav" aria-label="Основная навигация">
          <ul :id="menuId" class="hd__menu" data-menu :class="{ 'is-open': menuOpen }">
            <li v-for="(item, ni) in HERO_NAV" :key="item.href" data-reveal data-nav>
              <a class="hd__link" :href="item.href" @click="menuOpen = false"><span data-menu-item :style="{ '--i': ni }">{{ item.label }}</span></a>
            </li>
          </ul>
        </nav>
        <button
          type="button"
          class="hd__burger"
          :aria-expanded="menuOpen"
          :aria-controls="menuId"
          data-reveal
          data-nav
          @click="menuOpen = !menuOpen"
        >
          {{ menuOpen ? 'Закрыть' : 'Меню' }}
        </button>
      </header>

      <div class="hd__scene">
        <div class="hd__wordmark-wrap" data-wordmark-wrap>
          <svg class="hd__wordmark" data-wordmark data-reveal viewBox="30 -735 2948 855" aria-hidden="true" focusable="false">
            <text x="0" y="0" textLength="2998" lengthAdjust="spacing">{{ brand }}</text>
          </svg>
        </div>

        <!-- Статичный рендер: LCP, fallback и «постер» до загрузки 3D -->
        <picture class="hd__poster" data-poster data-reveal>
          <source type="image/avif" :srcset="poster.avif" :sizes="SIZES">
          <source type="image/webp" :srcset="poster.webp" :sizes="SIZES">
          <img
            :src="poster.fallback"
            :width="house.width"
            :height="house.height"
            :alt="house.stages.realistic.alt"
            fetchpriority="high"
            decoding="async"
          >
        </picture>
      </div>

      <div class="hd__canvas" data-canvas aria-hidden="true" />

      <ol class="hd__labels" aria-label="Конструктивные элементы">
        <li v-for="(l, i) in DECONSTRUCTED_LAYERS" :key="l.label" class="hd__label" data-label>
          <span class="hd__label-inner">
            <span class="hd__label-line" data-label-line aria-hidden="true" />
            <span class="hd__num">{{ pad2(i + 1) }}</span>
            <span class="hd__label-name">{{ l.label }}</span>
          </span>
        </li>
      </ol>

      <div class="hd__intro" data-intro>
        <h1 :id="titleId" class="hd__title" data-reveal data-copy>{{ t.title }}</h1>
        <a class="hd__cta" :href="t.cta.href" data-reveal data-copy>{{ t.cta.label }}<span aria-hidden="true">→</span></a>
      </div>

      <div class="hd__approach" data-approach>
        <p class="hd__kicker">{{ t.approach.kicker }}</p>
        <p class="hd__approach-text">{{ t.approach.text }}</p>
      </div>

      <aside class="hd__tech" data-tech :aria-label="t.technologies.kicker">
        <p class="hd__kicker">{{ t.technologies.kicker }}</p>
        <ul class="hd__tech-list">
          <li v-for="item in HERO_TECHNOLOGIES" :key="item">{{ item }}</li>
        </ul>
        <a class="hd__more" :href="t.technologies.link.href">{{ t.technologies.link.label }} <span aria-hidden="true">↓</span></a>
      </aside>

      <ol class="hd__legend" data-legend aria-hidden="true">
        <li v-for="(l, i) in DECONSTRUCTED_LAYERS" :key="l.label"><span class="hd__num">{{ pad2(i + 1) }}</span> {{ l.label }}</li>
      </ol>

      <div class="hd__progress" data-progress data-reveal data-copy aria-hidden="true">
        <div class="hd__progress-head">
          <span class="hd__stage-names">
            <span v-for="(s, i) in t.stages" :key="s" :class="`hd__stage-name hd__stage-${i}`">{{ s }}</span>
            <span class="hd__stage-name hd__stage-loading">Загрузка 3D</span>
          </span>
          <span class="hd__percent"><span data-percent>000</span>%</span>
        </div>
        <span class="hd__track">
          <span v-for="s in t.stages" :key="s" class="hd__tick" />
          <span class="hd__fill" />
        </span>
      </div>

      <p v-if="showTemporaryBadge" class="hd__temp">Временная модель · house-web.glb</p>
    </div>
  </section>
</template>

<style scoped>
/* ===== Основа ===== */
.hd {
  --bg: #f3f3ef;
  --ink: #2b2d2b;
  --muted: rgb(43 45 43 / 0.58);
  --rule: rgb(43 45 43 / 0.16);
  --gutter: clamp(1rem, 0.4rem + 2.6vw, 3.5rem);
  /* постер: доля ширины сцены и верх (cqi) — крыша заходит на нижнюю часть букв */
  --pw: 0.74;
  --pt: 7;
  --ratio: 2.05;

  position: relative;
  isolation: isolate;
  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
  overflow: clip;
}

@media (max-width: 767px) {
  .hd {
    --pw: 1;
    --pt: 6;
    --ratio: 1.66;
  }
}

.hd__stage {
  position: relative;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  min-block-size: 100vh;
  min-block-size: 100svh;
  inline-size: 100%;
}

/* ===== Навигация поверх сцены ===== */
.hd__header {
  position: relative;
  z-index: 6;
  display: flex;
  align-items: center;
  gap: 2rem;
  padding: clamp(1.25rem, 0.9rem + 1.1vw, 2rem) var(--gutter);
}

.hd__logo {
  margin-inline-end: auto;
  color: inherit;
  font-size: clamp(1.125rem, 1rem + 0.5vw, 1.5rem);
  font-weight: 800;
  letter-spacing: -0.035em;
  text-decoration: none;
}

.hd__menu {
  margin: 0;
  padding: 0;
  list-style: none;
}

.hd__link {
  display: inline-flex;
  align-items: center;
  min-block-size: 2.75rem;
  color: inherit;
  font-size: var(--doma-fs-sm);
  font-weight: 500;
  text-decoration: none;
  opacity: 0.75;
  transition: opacity 0.3s;
}

.hd__link:hover,
.hd__link:focus-visible {
  opacity: 1;
}

.hd__burger {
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

.hd__menu {
  position: absolute;
  inset-inline: 0;
  inset-block-start: 100%;
  display: grid;
  padding: 0.5rem var(--gutter) 1.5rem;
  background: var(--bg);
}

@media (min-width: 900px) {
  .hd__menu {
    position: static;
    display: flex;
    gap: clamp(1.5rem, 0.5rem + 2vw, 3rem);
    padding: 0;
    background: none;
  }

  .hd__burger {
    display: none;
  }
}

.hd__link:focus-visible,
.hd__burger:focus-visible,
.hd__logo:focus-visible,
.hd__cta:focus-visible,
.hd__more:focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: 4px;
}

/* ===== Сцена ===== */
.hd__scene {
  container-type: inline-size;
  position: relative;
  z-index: 1;
  align-self: center;
  justify-self: center;
  inline-size: min(94vw, calc((100svh - 13rem) * var(--ratio)));
  aspect-ratio: var(--ratio);
}

.hd__wordmark-wrap {
  position: absolute;
  inset-inline: 0;
  inset-block-start: 0;
}

.hd__wordmark {
  display: block;
  inline-size: 100%;
  block-size: auto;
  overflow: visible;
  fill: var(--ink);
  font-family: inherit;
  font-size: 1000px;
  font-weight: 800;
}

.hd__poster {
  position: absolute;
  inset-inline-start: calc((1 - var(--pw)) * 50%);
  inset-block-start: calc(var(--pt) * 1cqi);
  inline-size: calc(var(--pw) * 100%);
  aspect-ratio: 1672 / 941;
}

.hd__poster img {
  display: block;
  inline-size: 100%;
  block-size: 100%;
  object-fit: contain;
}

.hd__canvas {
  position: absolute;
  inset: 0;
  z-index: 2;
  inline-size: 100%;
  block-size: 100%;
  pointer-events: none;
}

/* ===== Подписи конструкции ===== */
.hd__labels,
.hd__legend,
.hd__tech-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.hd__labels {
  position: absolute;
  inset: 0;
  z-index: 3;
  pointer-events: none;
}

.hd__label {
  position: absolute;
  inset-block-start: 0;
  inset-inline-start: 0;
  white-space: nowrap;
}

.hd__label-inner {
  position: relative;
  display: inline-flex;
  align-items: baseline;
  gap: 0.6rem;
  font-size: clamp(0.8125rem, 0.75rem + 0.2vw, 1rem);
  font-weight: 600;
  letter-spacing: -0.01em;
  translate: 0 -50%;
}

.hd__label-line {
  position: absolute;
  inset-block-start: 55%;
  inset-inline-end: calc(100% + 10px);
  block-size: 1px;
  background: var(--ink);
  transform-origin: right center;
}

.hd__label-line::before {
  content: '';
  position: absolute;
  inset-inline-start: -3px;
  inset-block-start: -2.5px;
  inline-size: 6px;
  block-size: 6px;
  border-radius: 50%;
  background: var(--ink);
}

.hd__num {
  color: var(--muted);
  font-size: 0.75em;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 767px) {
  .hd__label-name {
    position: absolute;
    inline-size: 1px;
    block-size: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
}

/* ===== Тексты ===== */
.hd__intro {
  position: absolute;
  z-index: 4;
  inset-inline-start: var(--gutter);
  inset-block-end: clamp(1.5rem, 1rem + 3svh, 3.5rem);
  display: grid;
  justify-items: start;
  gap: 1.25rem;
  max-inline-size: 22rem;
}

.hd__title {
  margin: 0;
  font-size: clamp(1.375rem, 1rem + 1.2vw, 2.375rem);
  font-weight: 600;
  line-height: 1.05;
  letter-spacing: -0.035em;
  text-wrap: balance;
}

.hd__cta {
  display: inline-flex;
  align-items: center;
  gap: 1.25rem;
  min-block-size: 3rem;
  padding-inline: 1.5rem;
  background: var(--ink);
  color: var(--bg);
  font-size: var(--doma-fs-sm);
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
  transition: background-color 0.3s;
}

.hd__cta:hover,
.hd__cta:focus-visible {
  background: #000;
}

.hd__kicker {
  margin: 0 0 1rem;
  color: var(--muted);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.hd__approach,
.hd__tech,
.hd__legend,
.hd__progress,
.hd__labels,
.hd__canvas {
  display: none;
}

.hd__approach {
  position: absolute;
  z-index: 4;
  inset-inline-start: var(--gutter);
  inset-block-start: 50%;
  max-inline-size: min(25rem, 30vw);
  translate: 0 -50%;
}

.hd__approach-text {
  margin: 0;
  font-size: clamp(1.25rem, 0.9rem + 1.1vw, 2.125rem);
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: -0.03em;
  text-wrap: pretty;
}

.hd__tech {
  position: absolute;
  z-index: 4;
  inset-inline-start: var(--gutter);
  inset-block-start: 50%;
  inline-size: min(17rem, 24vw);
  translate: 0 -50%;
}

.hd__tech-list {
  display: grid;
  margin-block-end: 1.25rem;
  border-block-start: 1px solid var(--rule);
}

.hd__tech-list li {
  padding-block: 0.75rem;
  border-block-end: 1px solid var(--rule);
  font-size: clamp(1rem, 0.85rem + 0.4vw, 1.25rem);
  font-weight: 600;
  letter-spacing: -0.02em;
}

.hd__more {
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
}

.hd__legend {
  position: absolute;
  z-index: 4;
  inset-inline: var(--gutter);
  inset-block-end: 5.5rem;
  gap: 0.25rem;
  font-size: var(--doma-fs-sm);
  font-weight: 600;
}

/* Индикатор прогресса сцены */
.hd__progress {
  position: absolute;
  z-index: 4;
  inset-inline-end: var(--gutter);
  inset-block-end: clamp(1.5rem, 1rem + 3svh, 3.5rem);
  inline-size: min(18rem, 40vw);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
}

.hd__progress-head {
  display: flex;
  justify-content: space-between;
  margin-block-end: 0.6rem;
}

.hd__stage-names {
  display: grid;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.hd__stage-name {
  grid-area: 1 / 1;
  visibility: hidden;
}

.hd__percent {
  font-variant-numeric: tabular-nums;
}

.hd__track {
  position: relative;
  display: grid;
  grid-template-columns: 20fr 20fr 20fr 25fr 15fr;
  block-size: 2px;
  background: var(--rule);
}

.hd__tick {
  border-inline-end: 2px solid var(--bg);
}

.hd__fill {
  position: absolute;
  inset: 0;
  background: var(--ink);
  transform: scaleX(var(--p, 0));
  transform-origin: left center;
}

.hd__temp {
  position: absolute;
  z-index: 7;
  inset-inline-start: 50%;
  inset-block-start: 5.5rem;
  margin: 0;
  padding: 0.35rem 0.75rem;
  border: 1px dashed var(--ink);
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  translate: -50% 0;
}

@media (max-width: 767px) {
  .hd__intro {
    inset-inline-end: var(--gutter);
    inset-block-end: 4.5rem;
    max-inline-size: none;
  }

  .hd__approach {
    inset-block: auto 5rem;
    inset-inline-end: var(--gutter);
    max-inline-size: none;
    translate: none;
  }

  .hd__progress {
    inset-inline-start: var(--gutter);
    inline-size: auto;
  }
}

/* ===== Режим сцены (no-preference + JS + WebGL) ===== */
@media (prefers-reduced-motion: no-preference) {
  .doma-motion .hd:not(.is-static) {
    block-size: 400vh;
    block-size: 400svh;
  }

  .doma-motion .hd:not(.is-static) .hd__stage {
    position: sticky;
    inset-block-start: 0;
    block-size: 100vh;
    block-size: 100svh;
  }

  .doma-motion .hd:not(.is-static) :is(.hd__approach, .hd__progress, .hd__labels, .hd__canvas, .hd__tech) {
    display: block;
  }

  @media (max-width: 767px) {
    .doma-motion .hd:not(.is-static) .hd__tech {
      display: none;
    }

    .doma-motion .hd:not(.is-static) .hd__legend {
      display: grid;
    }
  }

  .doma-motion .hd__canvas,
  .doma-motion .hd__approach,
  .doma-motion .hd__tech,
  .doma-motion .hd__label,
  .doma-motion .hd__legend { opacity: 0; }

  /* Текущий этап */
  .hd[data-stage='0'] .hd__stage-0,
  .hd[data-stage='1'] .hd__stage-1,
  .hd[data-stage='2'] .hd__stage-2,
  .hd[data-stage='3'] .hd__stage-3,
  .hd[data-stage='4'] .hd__stage-4 {
    visibility: visible;
  }

  .hd[data-loading] .hd__stage-name {
    visibility: hidden;
  }

  .hd[data-loading] .hd__stage-loading {
    visibility: visible;
  }
}
</style>
