<script setup lang="ts">
/**
 * Monumental — масса, вес, бетон.
 * Полноэкранная фотография, гигантский вордмарк «ДОМА» по всей ширине,
 * жёсткая модульная сетка. Интро: буквы вырастают из «фундамента»,
 * фото оседает от масштаба 1.15. Скролл: медленный параллакс массы.
 */
import { ref, useId } from 'vue'
import { useHead } from '#imports'
import { HERO_ASSETS, HERO_CONTENT } from '~/data/hero'
import { useHeroMotion } from '~/composables/hero/useHeroMotion'

const root = ref<HTMLElement | null>(null)
const titleId = useId()
const img = HERO_ASSETS.exterior
const c = HERO_CONTENT
const letters = Array.from(c.brand)

useHead({
  link: [{ rel: 'preload', as: 'image', href: img.src, fetchpriority: 'high', key: 'hero-lcp' }],
})

useHeroMotion(root, ({ q, gsap, reduce, compact }) => {
  if (reduce) return

  const intro = gsap.timeline({ defaults: { ease: 'expo.out' } })
  intro
    .fromTo(q('[data-img]'), { scale: 1.15 }, { scale: 1, duration: 2.4, ease: 'power3.out' }, 0)
    .fromTo(
      q('[data-letter]'),
      { yPercent: 105, autoAlpha: 1 },
      { yPercent: 0, autoAlpha: 1, duration: 1.4, stagger: 0.09 },
      0.15,
    )
    .fromTo(
      q('[data-line]'),
      { yPercent: 110, autoAlpha: 1 },
      { yPercent: 0, autoAlpha: 1, duration: 1.1, stagger: 0.08 },
      0.45,
    )
    .fromTo(
      q('[data-fade]'),
      { y: 24, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 1, stagger: 0.06 },
      0.8,
    )
    .fromTo(q('[data-rule]'), { scaleX: 0 }, { scaleX: 1, duration: 1.4, ease: 'expo.inOut' }, 0.6)

  // Скролл: только scrub-трансформации, без pin — естественный скролл сохраняется.
  const scroll = gsap.timeline({
    scrollTrigger: { trigger: root.value, start: 'top top', end: 'bottom top', scrub: true },
  })
  scroll
    .to(q('[data-img]'), { yPercent: compact ? 8 : 14, ease: 'none' }, 0)
    .to(q('[data-wordmark]'), { yPercent: compact ? -6 : -14, ease: 'none' }, 0)
    .to(q('[data-content]'), { autoAlpha: 0, y: -40, ease: 'none' }, 0)
})
</script>

<template>
  <section ref="root" class="hm" :aria-labelledby="titleId">
    <div class="hm__media">
      <img
        class="hm__img"
        data-img
        :src="img.src"
        :width="img.width"
        :height="img.height"
        :alt="img.alt"
        fetchpriority="high"
        decoding="async"
      >
      <div class="hm__shade" />
    </div>

    <div class="hm__frame" data-content>
      <div class="hm__top">
        <p class="hm__eyebrow" data-reveal data-fade>{{ c.eyebrow }}</p>
        <p class="hm__location" data-reveal data-fade>{{ c.location }}</p>
      </div>
      <span class="hm__rule" data-rule aria-hidden="true" />

      <div class="hm__body">
        <h1 :id="titleId" class="hm__title">
          <span v-for="line in c.titleLines" :key="line" class="hm__mask">
            <span class="hm__line" data-reveal data-line>{{ line }}</span>
          </span>
        </h1>

        <div class="hm__aside">
          <p class="hm__lead" data-reveal data-fade>{{ c.lead }}</p>
          <div class="hm__actions" data-reveal data-fade>
            <a class="hm__btn hm__btn--primary" :href="c.primaryCta.href">{{ c.primaryCta.label }}</a>
            <a class="hm__btn" :href="c.secondaryCta.href">{{ c.secondaryCta.label }}</a>
          </div>
        </div>
      </div>

      <dl class="hm__facts">
        <div v-for="f in c.facts" :key="f.label" class="hm__fact" data-reveal data-fade>
          <dt class="hm__fact-label">{{ f.label }}</dt>
          <dd class="hm__fact-value">{{ f.value }}<span>{{ f.unit }}</span></dd>
        </div>
      </dl>
    </div>

    <p class="hm__wordmark" data-wordmark aria-hidden="true">
      <span v-for="(l, i) in letters" :key="i" class="hm__mask">
        <span class="hm__letter" data-reveal data-letter>{{ l }}</span>
      </span>
    </p>
  </section>
</template>

<style scoped>
.hm {
  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-rows: 1fr auto;
  min-block-size: 100vh;
  min-block-size: 100svh;
  overflow: clip;
  background: var(--doma-graphite-950);
  color: var(--doma-paper-50);
  font-family: var(--doma-font-sans);
}

.hm__media {
  position: absolute;
  inset: 0;
  z-index: -1;
  overflow: clip;
}

.hm__img {
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
  object-position: 70% 50%;
  transform-origin: 60% 60%;
  will-change: transform;
}

.hm__shade {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(180deg, rgb(14 15 15 / 0.72) 0%, rgb(14 15 15 / 0.2) 38%, rgb(14 15 15 / 0.45) 68%, rgb(14 15 15 / 0.95) 100%),
    linear-gradient(90deg, rgb(14 15 15 / 0.6) 0%, transparent 60%);
}

.hm__frame {
  display: grid;
  grid-template-rows: auto auto 1fr auto;
  gap: var(--doma-space-md);
  inline-size: 100%;
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-lg) var(--doma-gutter) var(--doma-space-md);
}

.hm__top {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--doma-space-xs);
  font-size: var(--doma-fs-xs);
  letter-spacing: 0.18em;
  text-transform: uppercase;
}

.hm__eyebrow,
.hm__location {
  margin: 0;
}

.hm__rule {
  display: block;
  block-size: 1px;
  background: rgb(245 243 238 / 0.35);
  transform-origin: left center;
}

.hm__body {
  display: grid;
  align-content: end;
  gap: var(--doma-space-lg);
}

@media (min-width: 1024px) {
  .hm__body {
    grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
    align-items: end;
  }
}

.hm__title {
  margin: 0;
  font-size: var(--doma-fs-2xl);
  font-weight: 800;
  line-height: 0.92;
  letter-spacing: -0.03em;
  text-transform: uppercase;
  text-wrap: balance;
}

.hm__mask {
  display: block;
  overflow: clip;
  /* запас под выносные элементы, чтобы маска не срезала глифы */
  padding-block: 0.04em;
  margin-block: -0.04em;
}

.hm__line {
  display: block;
}

.hm__aside {
  display: grid;
  gap: var(--doma-space-md);
  max-inline-size: 36rem;
}

.hm__lead {
  margin: 0;
  font-size: var(--doma-fs-md);
  line-height: 1.5;
  color: rgb(245 243 238 / 0.82);
}

.hm__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--doma-space-xs);
}

.hm__btn {
  display: inline-flex;
  align-items: center;
  min-block-size: 3rem;
  padding-inline: var(--doma-space-md);
  border: 1px solid rgb(245 243 238 / 0.5);
  color: inherit;
  font-size: var(--doma-fs-sm);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-decoration: none;
  text-transform: uppercase;
  transition: background-color 0.3s, color 0.3s, border-color 0.3s;
}

.hm__btn:hover,
.hm__btn:focus-visible {
  background: var(--doma-paper-50);
  color: var(--doma-graphite-950);
}

.hm__btn:focus-visible {
  outline: 2px solid var(--doma-clay-300);
  outline-offset: 3px;
}

.hm__btn--primary {
  background: var(--doma-clay-500);
  border-color: var(--doma-clay-500);
}

.hm__facts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr));
  margin: 0;
  border-block-start: 1px solid rgb(245 243 238 / 0.25);
}

.hm__fact {
  display: flex;
  flex-direction: column-reverse;
  gap: var(--doma-space-2xs);
  padding: var(--doma-space-sm) var(--doma-space-sm) 0 0;
}

.hm__fact-label {
  font-size: var(--doma-fs-xs);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgb(245 243 238 / 0.65);
}

.hm__fact-value {
  margin: 0;
  font-size: var(--doma-fs-xl);
  font-weight: 700;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.hm__fact-value span {
  margin-inline-start: 0.15em;
  font-size: 0.45em;
  font-weight: 500;
}

.hm__wordmark {
  display: flex;
  justify-content: space-between;
  margin: 0;
  padding-inline: var(--doma-gutter);
  font-size: clamp(5rem, 27vw, 38rem);
  font-weight: 900;
  line-height: 0.76;
  letter-spacing: -0.04em;
  color: var(--doma-paper-50);
  /* нижняя часть букв уходит «в фундамент» */
  margin-block-end: -0.06em;
  user-select: none;
  pointer-events: none;
}

.hm__letter {
  display: block;
}
</style>
