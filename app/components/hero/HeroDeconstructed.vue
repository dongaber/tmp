<script setup lang="ts">
/**
 * Deconstructed — дом как система элементов.
 * Сломанная сетка: общая фотография разрезана на фрагменты-«конструкции»,
 * строки заголовка разнесены по колонкам и наложены на коллаж через
 * «плиты» на бумажной подложке. Интро: фрагменты собираются из разлёта. Скролл:
 * конструкция снова расходится по слоям — каждый фрагмент со своей скоростью.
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

/**
 * Фрагменты в долях коллажа (пропорции коллажа = пропорции фото 3:2).
 * offset — статичный «сдвиг» конструкции (CSS translate), drift — разлёт
 * по скроллу (GSAP transform). Они не конфликтуют: это разные свойства.
 */
const tiles = [
  { x: 0, y: 0, w: 0.42, h: 0.58, offset: '-2% 3%', drift: { x: -40, y: -30, r: -3 }, from: { x: -120, y: -80 } },
  { x: 0.42, y: 0, w: 0.33, h: 0.38, offset: '1% -6%', drift: { x: 10, y: -90, r: 2 }, from: { x: 40, y: -160 } },
  { x: 0.75, y: 0, w: 0.25, h: 0.62, offset: '5% 2%', drift: { x: 70, y: -20, r: 4 }, from: { x: 160, y: -40 } },
  { x: 0.42, y: 0.38, w: 0.33, h: 0.62, offset: '0% 4%', drift: { x: 0, y: 40, r: 0 }, from: { x: 0, y: 140 } },
  { x: 0, y: 0.58, w: 0.42, h: 0.42, offset: '-5% 8%', drift: { x: -60, y: 70, r: -2 }, from: { x: -140, y: 120 } },
  { x: 0.75, y: 0.62, w: 0.25, h: 0.38, offset: '4% 10%', drift: { x: 50, y: 110, r: 5 }, from: { x: 120, y: 160 } },
]

const tileStyle = (t: (typeof tiles)[number]) => ({
  left: `${t.x * 100}%`,
  top: `${t.y * 100}%`,
  width: `${t.w * 100}%`,
  height: `${t.h * 100}%`,
  translate: t.offset,
})

const imgStyle = (t: (typeof tiles)[number]) => ({
  width: `${100 / t.w}%`,
  height: `${100 / t.h}%`,
  left: `${(-t.x / t.w) * 100}%`,
  top: `${(-t.y / t.h) * 100}%`,
})

const labels = ['01 — Фундамент', '02 — Каркас', '03 — Кровля', '04 — Отделка']

useHeroMotion(root, ({ q, gsap, reduce, compact, root: el }) => {
  if (reduce) return
  const k = compact ? 0.35 : 1
  const tileEls = q('[data-tile]')

  const intro = gsap.timeline({ defaults: { ease: 'expo.out' } })
  tileEls.forEach((tile, i) => {
    const t = tiles[i]!
    intro.fromTo(
      tile,
      { x: t.from.x * k, y: t.from.y * k, rotate: t.drift.r * 3, autoAlpha: 0 },
      { x: 0, y: 0, rotate: 0, autoAlpha: 1, duration: 1.6 },
      0.1 + i * 0.07,
    )
  })
  intro
    .fromTo(
      q('[data-line]'),
      { xPercent: (i: number) => (i % 2 ? 12 : -12), autoAlpha: 0 },
      { xPercent: 0, autoAlpha: 1, duration: 1.4, stagger: 0.1 },
      0.35,
    )
    .fromTo(q('[data-label]'), { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.06 }, 0.9)
    .fromTo(q('[data-copy]'), { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.08 }, 0.8)

  const scroll = gsap.timeline({
    scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: 0.4 },
  })
  tileEls.forEach((tile, i) => {
    const t = tiles[i]!
    scroll.to(tile, { x: t.drift.x * 2 * k, y: t.drift.y * 2 * k, rotate: t.drift.r * k, ease: 'none' }, 0)
  })
  scroll.to(q('[data-line]'), { xPercent: (i: number) => (i % 2 ? -8 : 8) * k, ease: 'none' }, 0)
})
</script>

<template>
  <section ref="root" class="hd" :aria-labelledby="titleId">
    <div class="hd__layout">
      <p class="hd__eyebrow" data-reveal data-copy>
        <span>{{ c.brand }}</span>
        <span>{{ c.eyebrow }}</span>
        <span>{{ c.location }}</span>
      </p>

      <div class="hd__collage" role="img" :aria-label="img.alt">
        <div v-for="(t, i) in tiles" :key="i" class="hd__tile" data-reveal data-tile :style="tileStyle(t)">
          <img
            :src="img.src"
            :width="img.width"
            :height="img.height"
            alt=""
            :style="imgStyle(t)"
            :fetchpriority="i === 0 ? 'high' : 'auto'"
            decoding="async"
          >
        </div>
        <span v-for="(l, i) in labels" :key="l" class="hd__label" :class="`hd__label--${i + 1}`" data-reveal data-label aria-hidden="true">{{ l }}</span>
      </div>

      <h1 :id="titleId" class="hd__title">
        <span v-for="(line, i) in c.titleLines" :key="line" class="hd__line" :class="`hd__line--${i + 1}`" data-reveal data-line>{{ line }}</span>
      </h1>

      <div class="hd__copy">
        <p class="hd__lead" data-reveal data-copy>{{ c.lead }}</p>
        <div class="hd__actions" data-reveal data-copy>
          <a class="hd__btn hd__btn--primary" :href="c.primaryCta.href">{{ c.primaryCta.label }}</a>
          <a class="hd__btn" :href="c.secondaryCta.href">{{ c.secondaryCta.label }}</a>
        </div>
      </div>

      <dl class="hd__facts">
        <div v-for="(f, i) in c.facts" :key="f.label" class="hd__fact" data-reveal data-copy>
          <dt><span aria-hidden="true">{{ String(i + 1).padStart(2, '0') }} / </span>{{ f.label }}</dt>
          <dd>{{ f.value }}<small>{{ f.unit }}</small></dd>
        </div>
      </dl>
    </div>
  </section>
</template>

<style scoped>
.hd {
  position: relative;
  isolation: isolate;
  min-block-size: 100vh;
  min-block-size: 100svh;
  overflow: clip;
  background: var(--doma-paper-100);
  color: var(--doma-graphite-950);
  font-family: var(--doma-font-sans);
}

.hd__layout {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  column-gap: var(--doma-space-sm);
  row-gap: var(--doma-space-md);
  align-content: center;
  min-block-size: inherit;
  inline-size: 100%;
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-lg) var(--doma-gutter);
}

.hd__eyebrow {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: var(--doma-space-xs) var(--doma-space-md);
  margin: 0;
  font-family: var(--doma-font-mono);
  font-size: var(--doma-fs-xs);
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.hd__eyebrow span:first-child {
  font-weight: 700;
}

.hd__collage {
  position: relative;
  grid-column: 1 / -1;
  grid-row: 2;
  aspect-ratio: 3 / 2;
}

.hd__tile {
  position: absolute;
  overflow: clip;
  outline: 3px solid var(--doma-paper-100);
  outline-offset: -1px;
  will-change: transform;
}

.hd__tile img {
  position: absolute;
  max-inline-size: none;
  object-fit: cover;
}

.hd__label {
  position: absolute;
  padding: 0.3em 0.6em;
  background: var(--doma-graphite-950);
  color: var(--doma-paper-50);
  font-family: var(--doma-font-mono);
  font-size: var(--doma-fs-xs);
  white-space: nowrap;
}

.hd__label--1 { left: 1.5%; bottom: 3%; }
.hd__label--2 { left: 44%; top: -3%; }
.hd__label--3 { right: -1%; top: 58%; }
.hd__label--4 { left: 46%; bottom: -4%; background: var(--doma-clay-500); }

@media (max-width: 639px) {
  .hd__label--1,
  .hd__label--3 {
    display: none;
  }
}

.hd__title {
  grid-column: 1 / -1;
  grid-row: 2;
  align-self: center;
  z-index: 1;
  display: grid;
  gap: 0.06em;
  margin: 0;
  font-size: var(--doma-fs-2xl);
  font-weight: 800;
  line-height: 0.95;
  letter-spacing: -0.035em;
  text-transform: uppercase;
  color: var(--doma-graphite-950);
  pointer-events: none;
}

/* Строки — отдельные «плиты» поверх коллажа: полный контраст на любом фото. */
.hd__line {
  display: block;
  inline-size: fit-content;
  padding: 0.04em 0.12em 0;
  background: var(--doma-paper-100);
}

.hd__line--1 { margin-inline-start: -0.12em; }
.hd__line--2 { margin-inline-start: 22%; }
.hd__line--3 { justify-self: end; }

@media (min-width: 1024px) {
  .hd__collage {
    grid-column: 4 / -1;
    grid-row: 2 / 5;
    justify-self: end;
    /* коллаж не выше ~68% экрана: Hero помещается в первый экран на ноутбуках */
    inline-size: min(100%, calc(68svh * 1.5));
  }

  .hd__title {
    grid-column: 1 / 11;
    font-size: clamp(3rem, 0.8rem + 6.4vw, 12rem);
  }

  .hd__line--1 { margin-inline-start: 0; }
  .hd__line--2 { margin-inline-start: 28%; }
  .hd__line--3 { justify-self: start; margin-inline-start: 8%; }
}

.hd__copy {
  grid-column: 1 / -1;
  display: grid;
  gap: var(--doma-space-sm);
  align-content: start;
}

.hd__lead {
  margin: 0;
  font-size: var(--doma-fs-md);
  line-height: 1.5;
  max-inline-size: 32rem;
}

.hd__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--doma-space-xs);
}

.hd__btn {
  display: inline-flex;
  align-items: center;
  min-block-size: 3rem;
  padding-inline: var(--doma-space-md);
  border: 2px solid var(--doma-graphite-950);
  color: inherit;
  font-weight: 700;
  font-size: var(--doma-fs-sm);
  text-decoration: none;
  text-transform: uppercase;
  transition: translate 0.2s, box-shadow 0.2s;
}

.hd__btn:hover,
.hd__btn:focus-visible {
  translate: -3px -3px;
  box-shadow: 3px 3px 0 var(--doma-graphite-950);
}

.hd__btn:focus-visible {
  outline: 2px solid var(--doma-clay-500);
  outline-offset: 4px;
}

.hd__btn--primary {
  background: var(--doma-graphite-950);
  color: var(--doma-paper-50);
}

.hd__facts {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr));
  gap: var(--doma-space-sm);
  margin: 0;
}

.hd__fact {
  display: flex;
  flex-direction: column-reverse;
  border-block-start: 2px solid currentColor;
  padding-block-start: var(--doma-space-2xs);
}

.hd__fact dt {
  font-family: var(--doma-font-mono);
  font-size: var(--doma-fs-xs);
  text-transform: uppercase;
}

.hd__fact dd {
  margin: 0;
  font-size: var(--doma-fs-xl);
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.03em;
}

.hd__fact small {
  font-size: 0.4em;
  margin-inline-start: 0.1em;
}

@media (min-width: 1024px) {
  .hd__copy {
    grid-column: 1 / 4;
    grid-row: 3;
    align-self: end;
  }

  .hd__facts {
    grid-column: 1 / 4;
    grid-row: 4;
    align-self: end;
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .hd__fact {
    justify-content: flex-end; /* в column-reverse — выравнивание значений по верху */
  }

  .hd__fact dd {
    font-size: var(--doma-fs-lg);
  }
}
</style>
