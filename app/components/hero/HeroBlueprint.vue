<script setup lang="ts">
/**
 * Blueprint — «от чертежа к дому».
 * Инженерная бумага, моноширинные подписи, фасадный чертёж в рамке листа.
 * Интро: линии чертежа прорисовываются (stroke-dashoffset), подписи
 * проявляются. Скролл: под чертежом «проявляется» фотография построенного
 * дома — чертёж превращается в результат. Только SVG + CSS, без WebGL.
 */
import { ref, useId } from 'vue'
import { useHead } from '#imports'
import { HERO_ASSETS, HERO_CONTENT } from '~/data/hero'
import { useHeroMotion } from '~/composables/hero/useHeroMotion'

const root = ref<HTMLElement | null>(null)
const titleId = useId()
const img = HERO_ASSETS.exterior
const c = HERO_CONTENT

useHead({
  link: [{ rel: 'preload', as: 'image', href: img.src, fetchpriority: 'high', key: 'hero-lcp' }],
})

/*
 * Фасадный чертёж в системе координат фотографии (2400×1600).
 * ЗАГЛУШКА: геометрия повторяет силуэт временного exterior.svg. Для
 * финала нужен ортогональный фасад реального дома с фото (см. docs).
 */
const outline = [
  'M1180 1200V640H2160V1200',
  'M1080 600H1840V660H1080Z',
  'M1500 600V420H2060V640',
]
const openings = [
  'M1240 760H1540V1120H1240Z',
  'M1600 760H1760V1120H1600Z',
  'M1820 760H2100V940H1820Z',
  'M1560 480H2000V590H1560Z',
]
const dims = [
  { d: 'M1180 1290H2160M1180 1270V1310M2160 1270V1310', label: '9 800', x: 1670, y: 1270 },
  { d: 'M1500 350H2060M1500 330V370M2060 330V370', label: '5 600', x: 1780, y: 330 },
  { d: 'M2240 420V1200M2220 420H2260M2220 1200H2260', label: '7 800', x: 2270, y: 820 },
]
const axes = [
  { x: 1180, label: 'А' },
  { x: 1670, label: 'Б' },
  { x: 2160, label: 'В' },
]

useHeroMotion(root, ({ q, gsap, reduce, compact }) => {
  if (reduce) return

  const intro = gsap.timeline({ defaults: { ease: 'power2.inOut' } })
  intro
    .fromTo(q('[data-grid]'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8 }, 0)
    .fromTo(q('[data-stroke]'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.6, stagger: 0.12 }, 0.2)
    .fromTo(q('[data-dim]'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.9, stagger: 0.1 }, 1.1)
    .fromTo(q('[data-note]'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4, stagger: 0.05 }, 1.4)
    .fromTo(
      q('[data-copy]'),
      { autoAlpha: 0, x: -16 },
      { autoAlpha: 1, x: 0, duration: 0.8, stagger: 0.07, ease: 'power3.out' },
      0.3,
    )

  // Скролл: фото проявляется снизу вверх, чертёж остаётся тонким слоем поверх.
  gsap
    .timeline({
      scrollTrigger: {
        // Десктоп: фото полностью проявляется за 60% высоты экрана, пока лист ещё виден.
        // Мобильный: лист ниже первого экрана — привязываемся к нему самому.
        trigger: compact ? q('[data-sheet]')[0] : root.value,
        start: compact ? 'top 85%' : 'top top',
        end: compact ? 'bottom 45%' : () => `+=${window.innerHeight * 0.6}`,
        invalidateOnRefresh: true,
        scrub: 0.6,
      },
    })
    .fromTo(q('[data-photo]'), { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none' }, 0)
    .to(q('[data-drawing]'), { opacity: 0.35, ease: 'none' }, 0)
    .to(q('[data-stamp-state]'), { '--state': 1, ease: 'none' }, 0)
})
</script>

<template>
  <section ref="root" class="hb" :aria-labelledby="titleId">
    <div class="hb__grid" data-reveal data-grid aria-hidden="true" />

    <div class="hb__layout">
      <div class="hb__copy">
        <p class="hb__meta" data-reveal data-copy>
          <span>Лист 01</span><span>Фасад 1–3</span><span>М 1:100</span>
        </p>
        <h1 :id="titleId" class="hb__title" data-reveal data-copy>{{ c.title }}</h1>
        <p class="hb__lead" data-reveal data-copy>{{ c.lead }}</p>
        <div class="hb__actions" data-reveal data-copy>
          <a class="hb__btn hb__btn--primary" :href="c.primaryCta.href">{{ c.primaryCta.label }}</a>
          <a class="hb__btn" :href="c.secondaryCta.href">{{ c.secondaryCta.label }}</a>
        </div>
      </div>

      <figure class="hb__sheet" data-sheet>
        <div class="hb__frame">
          <img
            class="hb__photo"
            data-photo
            :src="img.src"
            :width="img.width"
            :height="img.height"
            :alt="img.alt"
            fetchpriority="high"
            decoding="async"
          >
          <svg
            class="hb__drawing"
            data-drawing
            viewBox="0 0 2400 1600"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
            focusable="false"
          >
            <path class="hb__ground" data-stroke pathLength="1" d="M0 1200H2400" />
            <path v-for="d in outline" :key="d" class="hb__line" data-stroke pathLength="1" :d="d" />
            <path v-for="d in openings" :key="d" class="hb__line hb__line--thin" data-stroke pathLength="1" :d="d" />
            <g class="hb__dims">
              <path v-for="dim in dims" :key="dim.d" data-dim pathLength="1" :d="dim.d" />
              <text v-for="dim in dims" :key="dim.label + dim.x" data-reveal data-note :x="dim.x" :y="dim.y">{{ dim.label }}</text>
            </g>
            <g class="hb__axes">
              <g v-for="a in axes" :key="a.label" data-reveal data-note>
                <path :d="`M${a.x} 1200V1400`" />
                <circle :cx="a.x" cy="1450" r="46" />
                <text :x="a.x" y="1466">{{ a.label }}</text>
              </g>
            </g>
          </svg>
        </div>

        <figcaption class="hb__stamp">
          <dl class="hb__facts">
            <div v-for="f in c.facts" :key="f.label" class="hb__fact" data-reveal data-copy>
              <dt>{{ f.label }}</dt>
              <dd>{{ f.value }}&#8239;{{ f.unit }}</dd>
            </div>
          </dl>
          <p class="hb__stamp-title" data-stamp-state>
            <span class="hb__stamp-a">Проект</span>
            <span class="hb__stamp-b" aria-hidden="true">Построено</span>
          </p>
        </figcaption>
      </figure>
    </div>
  </section>
</template>

<style scoped>
.hb {
  --ink: var(--doma-ink-700);
  --paper: var(--doma-ink-100);

  position: relative;
  isolation: isolate;
  min-block-size: 100vh;
  min-block-size: 100svh;
  overflow: clip;
  background: var(--paper);
  color: var(--ink);
  font-family: var(--doma-font-sans);
}

.hb__grid {
  position: absolute;
  inset: 0;
  z-index: -1;
  background-image:
    linear-gradient(rgb(31 61 138 / 0.14) 1px, transparent 1px),
    linear-gradient(90deg, rgb(31 61 138 / 0.14) 1px, transparent 1px),
    linear-gradient(rgb(31 61 138 / 0.06) 1px, transparent 1px),
    linear-gradient(90deg, rgb(31 61 138 / 0.06) 1px, transparent 1px);
  background-size:
    calc(var(--doma-gutter) * 4) calc(var(--doma-gutter) * 4),
    calc(var(--doma-gutter) * 4) calc(var(--doma-gutter) * 4),
    var(--doma-gutter) var(--doma-gutter),
    var(--doma-gutter) var(--doma-gutter);
}

.hb__layout {
  display: grid;
  gap: var(--doma-space-lg);
  align-items: center;
  min-block-size: inherit;
  inline-size: 100%;
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-xl) var(--doma-gutter) var(--doma-space-lg);
}

@media (min-width: 1024px) {
  .hb__layout {
    grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
  }
}

.hb__copy {
  display: grid;
  gap: var(--doma-space-md);
  max-inline-size: 40rem;
}

.hb__meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--doma-space-xs);
  margin: 0;
  font-family: var(--doma-font-mono);
  font-size: var(--doma-fs-xs);
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.hb__meta span {
  padding: 0.35em 0.7em;
  border: 1px solid currentColor;
}

.hb__title {
  margin: 0;
  font-size: var(--doma-fs-xl);
  font-weight: 500;
  line-height: 1.02;
  letter-spacing: -0.02em;
  text-wrap: balance;
}

.hb__lead {
  margin: 0;
  font-size: var(--doma-fs-md);
  line-height: 1.55;
  color: rgb(31 61 138 / 0.82);
}

.hb__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--doma-space-xs);
}

.hb__btn {
  display: inline-flex;
  align-items: center;
  min-block-size: 3rem;
  padding-inline: var(--doma-space-md);
  border: 1px solid var(--ink);
  color: var(--ink);
  font-family: var(--doma-font-mono);
  font-size: var(--doma-fs-sm);
  text-decoration: none;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  transition: background-color 0.25s, color 0.25s;
}

.hb__btn:hover,
.hb__btn:focus-visible,
.hb__btn--primary {
  background: var(--ink);
  color: var(--paper);
}

.hb__btn--primary:hover,
.hb__btn--primary:focus-visible {
  background: var(--doma-ink-500);
}

.hb__btn:focus-visible {
  outline: 2px solid var(--doma-clay-500);
  outline-offset: 3px;
}

.hb__sheet {
  margin: 0;
  border: 1px solid var(--ink);
  background: rgb(232 237 247 / 0.85);
  padding: var(--doma-space-xs);
}

.hb__frame {
  position: relative;
  aspect-ratio: 3 / 2;
  overflow: clip;
  border: 1px solid rgb(31 61 138 / 0.4);
}

.hb__photo,
.hb__drawing {
  position: absolute;
  inset: 0;
  inline-size: 100%;
  block-size: 100%;
}

.hb__photo {
  object-fit: cover;
}

/* В режиме анимации фото изначально скрыто чертежом и проявляется по скроллу. */
.doma-motion .hb__photo {
  clip-path: inset(100% 0% 0% 0%);
}

/* Линии чертежа до старта интро тоже скрыты — без вспышки до гидрации. */
.doma-motion .hb__drawing [data-stroke],
.doma-motion .hb__drawing [data-dim] {
  stroke-dashoffset: 1;
}

@media (prefers-reduced-motion: reduce) {
  .doma-motion .hb__photo {
    clip-path: none;
  }

  .doma-motion .hb__drawing [data-stroke],
  .doma-motion .hb__drawing [data-dim] {
    stroke-dashoffset: 0;
  }
}

.hb__drawing {
  fill: none;
  stroke: var(--ink);
  mix-blend-mode: multiply;
}

.hb__drawing path {
  stroke-dasharray: 1;
  stroke-dashoffset: 0;
  vector-effect: non-scaling-stroke;
}

.hb__line {
  stroke-width: 2;
}

.hb__line--thin {
  stroke-width: 1.25;
}

.hb__ground {
  stroke-width: 2.5;
}

.hb__dims path,
.hb__axes path {
  stroke-width: 1;
  stroke-dasharray: none;
}

.hb__dims path {
  stroke-dasharray: 1;
}

.hb__axes circle {
  stroke-width: 2;
  fill: var(--paper);
}

.hb__drawing text {
  fill: var(--ink);
  stroke: none;
  font-family: var(--doma-font-mono);
  font-size: 44px;
  text-anchor: middle;
}

@media (max-width: 639px) {
  .hb__dims text,
  .hb__axes {
    display: none;
  }
}

.hb__stamp {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: var(--doma-space-xs);
  align-items: stretch;
  margin-block-start: var(--doma-space-xs);
  font-family: var(--doma-font-mono);
  font-size: var(--doma-fs-xs);
}

.hb__facts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 8.5rem), 1fr));
  margin: 0;
  border: 1px solid rgb(31 61 138 / 0.4);
}

.hb__fact {
  display: grid;
  gap: 0.25em;
  padding: var(--doma-space-2xs) var(--doma-space-xs);
  border-inline-end: 1px solid rgb(31 61 138 / 0.25);
}

.hb__fact dt {
  text-transform: uppercase;
  letter-spacing: 0.06em;
  opacity: 0.7;
}

.hb__fact dd {
  margin: 0;
  font-size: var(--doma-fs-md);
  font-variant-numeric: tabular-nums;
}

.hb__stamp-title {
  --state: 0;

  position: relative;
  display: grid;
  place-items: center;
  margin: 0;
  min-inline-size: 7.5rem;
  padding-inline: var(--doma-space-xs);
  border: 1px solid var(--ink);
  text-transform: uppercase;
  letter-spacing: 0.12em;
  overflow: clip;
}

.hb__stamp-a,
.hb__stamp-b {
  grid-area: 1 / 1;
}

.hb__stamp-a {
  translate: 0 calc(var(--state) * -140%);
}

/* «Проект» → «Построено»: прокрутка как у счётчика-одометра. */
.hb__stamp-b {
  translate: 0 calc((1 - var(--state)) * 140%);
  color: var(--doma-clay-500);
}

@media (max-width: 479px) {
  .hb__stamp {
    grid-template-columns: 1fr;
  }
}
</style>
