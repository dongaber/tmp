<script setup lang="ts">
/**
 * Living — дом как живое пространство.
 * Тёплая палитра, мягкие формы, фотография «дышит» светом: WebGL-шейдер
 * добавляет дрейфующие тени листвы и меняет цветовую температуру от утра
 * к вечеру по мере скролла. Это работа со светом поверх фото, а не
 * 3D-модель: 3D-геометрия дома не имитируется.
 *
 * LCP — обычный <img>, отрисованный сервером. Canvas проявляется поверх
 * только после первого кадра; без WebGL / при reduced-motion остаётся фото.
 */
import { ref, useId } from 'vue'
import { useHead } from '#imports'
import { HERO_ASSETS, HERO_CONTENT } from '~/data/hero'
import { useHeroMotion } from '~/composables/hero/useHeroMotion'
import { useDaylightCanvas, type DaylightState } from '~/composables/hero/useDaylightCanvas'

const root = ref<HTMLElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const titleId = useId()
const img = HERO_ASSETS.exterior
const inner = HERO_ASSETS.interior
const c = HERO_CONTENT

useHead({
  link: [{ rel: 'preload', as: 'image', href: img.src, fetchpriority: 'high', key: 'hero-lcp' }],
})

// Обычный объект: обновляется ScrollTrigger'ом и pointermove, читается в RAF-цикле.
const light: DaylightState = { progress: 0, pointerX: 0, pointerY: 0 }
const daytime = ref(0)
const { ready } = useDaylightCanvas({ canvas, imageSrc: img.src, state: light })

useHeroMotion(root, ({ q, gsap, reduce, compact, listen, root: el }) => {
  if (reduce) return

  gsap
    .timeline({ defaults: { ease: 'power3.out' } })
    .fromTo(q('[data-card]'), { y: 60, autoAlpha: 0, rotate: 2 }, { y: 0, autoAlpha: 1, rotate: 0, duration: 1.6 }, 0.3)
    .fromTo(q('[data-copy]'), { y: 28, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.2, stagger: 0.1 }, 0.1)
    .fromTo(q('[data-clock]'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }, 0.9)

  gsap
    .timeline({
      scrollTrigger: {
        trigger: el,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        onUpdate: (self) => {
          light.progress = self.progress
          daytime.value = self.progress
        },
      },
    })
    .to(q('[data-card]'), { yPercent: compact ? -10 : -28, ease: 'none' }, 0)
    .to(q('[data-panel]'), { y: compact ? -20 : -60, ease: 'none' }, 0)

  // Лёгкий отклик на указатель — только для мыши, не для тач-устройств.
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    listen(el, 'pointermove', (e) => {
      const ev = e as PointerEvent
      const r = el.getBoundingClientRect()
      light.pointerX = ((ev.clientX - r.left) / r.width) * 2 - 1
      light.pointerY = ((ev.clientY - r.top) / r.height) * 2 - 1
    }, { passive: true })
    listen(el, 'pointerleave', () => {
      light.pointerX = 0
      light.pointerY = 0
    })
  }

  return () => {
    light.progress = 0
    daytime.value = 0
  }
})
</script>

<template>
  <section ref="root" class="hl" :aria-labelledby="titleId">
    <div class="hl__media">
      <img
        class="hl__img"
        :src="img.src"
        :width="img.width"
        :height="img.height"
        :alt="img.alt"
        fetchpriority="high"
        decoding="async"
      >
      <canvas ref="canvas" class="hl__canvas" :class="{ 'is-ready': ready }" aria-hidden="true" />
      <div class="hl__veil" />
    </div>

    <div class="hl__layout">
      <div class="hl__panel" data-panel>
        <p class="hl__eyebrow" data-reveal data-copy>{{ c.eyebrow }} · {{ c.location }}</p>
        <h1 :id="titleId" class="hl__title" data-reveal data-copy>{{ c.title }}</h1>
        <p class="hl__lead" data-reveal data-copy>{{ c.lead }}</p>
        <div class="hl__actions" data-reveal data-copy>
          <a class="hl__btn hl__btn--primary" :href="c.primaryCta.href">{{ c.primaryCta.label }}</a>
          <a class="hl__btn" :href="c.secondaryCta.href">{{ c.secondaryCta.label }}</a>
        </div>
        <dl class="hl__facts" data-reveal data-copy>
          <div v-for="f in c.facts" :key="f.label" class="hl__fact">
            <dt>{{ f.label }}</dt>
            <dd>{{ f.value }}&#8239;{{ f.unit }}</dd>
          </div>
        </dl>
      </div>

      <figure class="hl__card" data-reveal data-card>
        <img
          :src="inner.src"
          :width="inner.width"
          :height="inner.height"
          :alt="inner.alt"
          loading="lazy"
          decoding="async"
        >
        <figcaption>Внутри — свет, тепло и тишина</figcaption>
      </figure>
    </div>

    <div class="hl__clock" data-reveal data-clock aria-hidden="true">
      <span>Утро</span>
      <span class="hl__clock-track"><span class="hl__clock-dot" :style="{ '--t': daytime }" /></span>
      <span>Вечер</span>
    </div>
  </section>
</template>

<style scoped>
.hl {
  position: relative;
  isolation: isolate;
  min-block-size: 100vh;
  min-block-size: 100svh;
  overflow: clip;
  background: #2b241d;
  color: #fbf6ee;
  font-family: var(--doma-font-sans);
}

.hl__media {
  position: absolute;
  inset: 0;
  z-index: -1;
}

.hl__img,
.hl__canvas {
  position: absolute;
  inset: 0;
  inline-size: 100%;
  block-size: 100%;
}

.hl__img {
  object-fit: cover;
  object-position: 50% 50%;
}

.hl__canvas {
  display: block;
  opacity: 0;
  transition: opacity 1.4s var(--doma-ease-out);
}

.hl__canvas.is-ready {
  opacity: 1;
}

.hl__veil {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(120% 90% at 0% 100%, rgb(43 36 29 / 0.85) 0%, rgb(43 36 29 / 0.35) 45%, transparent 70%),
    linear-gradient(180deg, rgb(43 36 29 / 0.35), transparent 30%);
}

.hl__layout {
  display: grid;
  align-items: end;
  gap: var(--doma-space-lg);
  min-block-size: inherit;
  inline-size: 100%;
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-xl) var(--doma-gutter) calc(var(--doma-space-xl) + 2rem);
}

@media (min-width: 1024px) {
  .hl__layout {
    grid-template-columns: minmax(0, 7fr) minmax(0, 4fr);
  }
}

.hl__panel {
  display: grid;
  gap: var(--doma-space-md);
  max-inline-size: 46rem;
}

.hl__eyebrow {
  margin: 0;
  font-size: var(--doma-fs-sm);
  color: #f0d9bf;
}

.hl__title {
  margin: 0;
  font-family: var(--doma-font-serif);
  font-size: var(--doma-fs-2xl);
  font-weight: 400;
  line-height: 1;
  letter-spacing: -0.015em;
  text-wrap: balance;
}

.hl__lead {
  margin: 0;
  max-inline-size: 34rem;
  font-size: var(--doma-fs-md);
  line-height: 1.6;
  color: rgb(251 246 238 / 0.85);
}

.hl__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--doma-space-xs);
}

.hl__btn {
  display: inline-flex;
  align-items: center;
  min-block-size: 3rem;
  padding-inline: var(--doma-space-md);
  border-radius: 999px;
  background: rgb(251 246 238 / 0.14);
  backdrop-filter: blur(10px);
  color: inherit;
  font-size: var(--doma-fs-sm);
  font-weight: 500;
  text-decoration: none;
  transition: background-color 0.3s, color 0.3s;
}

.hl__btn:hover,
.hl__btn:focus-visible {
  background: rgb(251 246 238 / 0.3);
}

.hl__btn:focus-visible {
  outline: 2px solid #f0d9bf;
  outline-offset: 3px;
}

.hl__btn--primary {
  background: #f3e3cc;
  color: #2b241d;
}

.hl__btn--primary:hover,
.hl__btn--primary:focus-visible {
  background: #fbf6ee;
}

.hl__facts {
  display: flex;
  flex-wrap: wrap;
  gap: var(--doma-space-md);
  margin: 0;
}

.hl__fact {
  display: flex;
  flex-direction: column-reverse;
  gap: 0.1em;
}

.hl__fact dd {
  margin: 0;
  font-family: var(--doma-font-serif);
  font-size: var(--doma-fs-lg);
}

.hl__fact dt {
  font-size: var(--doma-fs-xs);
  color: rgb(251 246 238 / 0.7);
}

.hl__card {
  justify-self: end;
  inline-size: min(100%, 24rem);
  margin: 0;
  padding: var(--doma-space-xs);
  border-radius: 1.5rem;
  background: rgb(251 246 238 / 0.12);
  backdrop-filter: blur(14px);
}

.hl__card img {
  display: block;
  inline-size: 100%;
  block-size: auto;
  aspect-ratio: 4 / 5;
  object-fit: cover;
  border-radius: 1rem;
}

.hl__card figcaption {
  padding: var(--doma-space-xs) var(--doma-space-2xs) var(--doma-space-2xs);
  font-family: var(--doma-font-serif);
  font-size: var(--doma-fs-md);
  font-style: italic;
}

@media (max-width: 1023px) {
  .hl__card {
    display: none;
  }
}

.hl__clock {
  position: absolute;
  inset-inline: var(--doma-gutter);
  inset-block-end: var(--doma-space-md);
  display: flex;
  align-items: center;
  gap: var(--doma-space-xs);
  max-inline-size: 22rem;
  font-size: var(--doma-fs-xs);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgb(251 246 238 / 0.75);
}

.hl__clock-track {
  position: relative;
  flex: 1;
  block-size: 1px;
  background: rgb(251 246 238 / 0.4);
}

.hl__clock-dot {
  position: absolute;
  inset-block-start: 50%;
  inset-inline-start: calc(var(--t, 0) * 100%);
  inline-size: 0.6rem;
  block-size: 0.6rem;
  border-radius: 50%;
  background: #f3c98b;
  box-shadow: 0 0 12px #f3c98b;
  translate: -50% -50%;
}
</style>
