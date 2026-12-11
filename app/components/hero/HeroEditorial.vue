<script setup lang="ts">
/**
 * Editorial — дом как история, рассказанная журналом.
 * Мастхед, выпуск, антиква с курсивом, колонки, буквица, подписи к
 * иллюстрациям. Интро: линейки прорисовываются, строки заголовка выходят
 * из маски, со снимков «съезжает» бумажная шторка. Скролл: колонки
 * движутся с разной скоростью, как слои журнального разворота.
 *
 * Шторка — отдельный слой поверх <img>: само изображение отрисовывается
 * сразу (LCP не откладывается), анимируется только перекрытие.
 */
import { ref, useId } from 'vue'
import { useHead } from '#imports'
import { HERO_ASSETS, HERO_CONTENT } from '~/data/hero'
import { useHeroMotion } from '~/composables/hero/useHeroMotion'

const root = ref<HTMLElement | null>(null)
const titleId = useId()
const img = HERO_ASSETS.exterior
const detail = HERO_ASSETS.detail
const c = HERO_CONTENT
const [lineA, lineB, lineC] = c.titleLines

useHead({
  link: [{ rel: 'preload', as: 'image', href: img.src, fetchpriority: 'high', key: 'hero-lcp' }],
})

useHeroMotion(root, ({ q, gsap, reduce, compact, root: el }) => {
  if (reduce) return

  gsap
    .timeline({ defaults: { ease: 'power4.out' } })
    .fromTo(q('[data-rule]'), { scaleX: 0 }, { scaleX: 1, duration: 1.2, stagger: 0.1, ease: 'power3.inOut' }, 0)
    .fromTo(q('[data-mast]'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8, stagger: 0.05 }, 0.2)
    .fromTo(q('[data-line]'), { yPercent: 105, autoAlpha: 1 }, { yPercent: 0, autoAlpha: 1, duration: 1.3, stagger: 0.12 }, 0.3)
    .fromTo(q('[data-curtain]'), { scaleX: 1 }, { scaleX: 0, duration: 1.4, stagger: 0.15, ease: 'expo.inOut' }, 0.5)
    .fromTo(q('[data-img]'), { scale: 1.12 }, { scale: 1, duration: 2, ease: 'power3.out' }, 0.5)
    .fromTo(q('[data-copy]'), { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.08 }, 0.9)

  if (compact) return

  gsap
    .timeline({ scrollTrigger: { trigger: el, start: 'top top', end: 'bottom top', scrub: true } })
    .to(q('[data-img]'), { yPercent: 8, ease: 'none' }, 0)
    .to(q('[data-col="side"]'), { y: -80, ease: 'none' }, 0)
    .to(q('[data-col="figure"]'), { y: -30, ease: 'none' }, 0)
})
</script>

<template>
  <section ref="root" class="he" :aria-labelledby="titleId">
    <div class="he__page">
      <header class="he__mast">
        <p class="he__logo" data-reveal data-mast>{{ c.brand }}</p>
        <p class="he__issue" data-reveal data-mast>Выпуск № 01 · Частные дома</p>
        <p class="he__place" data-reveal data-mast>{{ c.location }}</p>
      </header>
      <span class="he__rule he__rule--thick" data-rule aria-hidden="true" />

      <h1 :id="titleId" class="he__title">
        <span class="he__mask"><span class="he__line" data-reveal data-line>{{ lineA }}</span></span>
        <span class="he__mask"><span class="he__line" data-reveal data-line>{{ lineB }} <em>{{ lineC }}</em></span></span>
      </h1>
      <span class="he__rule" data-rule aria-hidden="true" />

      <div class="he__spread">
        <div class="he__side" data-col="side">
          <p class="he__kicker" data-reveal data-copy>{{ c.eyebrow }}</p>
          <p class="he__lead" data-reveal data-copy>{{ c.lead }}</p>
          <ul class="he__links" data-reveal data-copy>
            <li><a class="he__link he__link--primary" :href="c.primaryCta.href">{{ c.primaryCta.label }} →</a></li>
            <li><a class="he__link" :href="c.secondaryCta.href">{{ c.secondaryCta.label }}</a></li>
          </ul>

          <figure class="he__detail">
            <div class="he__frame he__frame--square">
              <img
                :src="detail.src"
                :width="detail.width"
                :height="detail.height"
                :alt="detail.alt"
                loading="lazy"
                decoding="async"
              >
              <span class="he__curtain" data-curtain aria-hidden="true" />
            </div>
            <figcaption data-reveal data-copy><span>Рис. 2</span> Материалы, которые стареют красиво</figcaption>
          </figure>
        </div>

        <figure class="he__figure" data-col="figure">
          <div class="he__frame he__frame--wide">
            <img
              data-img
              :src="img.src"
              :width="img.width"
              :height="img.height"
              :alt="img.alt"
              fetchpriority="high"
              decoding="async"
            >
            <span class="he__curtain" data-curtain aria-hidden="true" />
          </div>
          <figcaption data-reveal data-copy><span>Рис. 1</span> Дом, спроектированный под участок и образ жизни семьи</figcaption>
        </figure>

        <aside class="he__numbers" aria-label="Компания в цифрах">
          <p class="he__kicker" data-reveal data-copy>В цифрах</p>
          <dl>
            <div v-for="f in c.facts" :key="f.label" class="he__fact" data-reveal data-copy>
              <dt>{{ f.label }}</dt>
              <dd>{{ f.value }}<span>{{ f.unit }}</span></dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  </section>
</template>

<style scoped>
.he {
  position: relative;
  isolation: isolate;
  min-block-size: 100vh;
  min-block-size: 100svh;
  overflow: clip;
  background: var(--doma-paper-50);
  color: var(--doma-graphite-900);
  font-family: var(--doma-font-sans);
}

.he__page {
  display: grid;
  align-content: start;
  gap: var(--doma-space-sm);
  inline-size: 100%;
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-md) var(--doma-gutter) var(--doma-space-lg);
}

.he__mast {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: baseline;
  gap: var(--doma-space-sm);
  font-size: var(--doma-fs-xs);
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.he__mast p {
  margin: 0;
}

.he__logo {
  font-family: var(--doma-font-serif);
  font-size: var(--doma-fs-lg);
  font-weight: 600;
  letter-spacing: 0.3em;
}

.he__issue {
  justify-self: center;
}

@media (max-width: 559px) {
  .he__mast {
    grid-template-columns: 1fr auto;
  }

  .he__issue {
    display: none;
  }
}

.he__rule {
  display: block;
  block-size: 1px;
  background: currentColor;
  transform-origin: left center;
}

.he__rule--thick {
  block-size: 3px;
}

.he__title {
  margin: var(--doma-space-sm) 0 var(--doma-space-xs);
  font-family: var(--doma-font-serif);
  font-size: clamp(2.5rem, 1rem + 5.6vw, 11rem);
  font-weight: 400;
  line-height: 0.95;
  letter-spacing: -0.025em;
}

.he__title em {
  font-style: italic;
  color: var(--doma-clay-500);
}

.he__mask {
  display: block;
  overflow: clip;
  padding-block: 0.06em;
  margin-block: -0.06em;
}

.he__line {
  display: block;
}

.he__spread {
  display: grid;
  gap: var(--doma-space-md);
  padding-block-start: var(--doma-space-sm);
}

@media (min-width: 768px) {
  .he__spread {
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  }

  .he__numbers {
    grid-column: 1 / -1;
  }
}

@media (min-width: 1280px) {
  .he__spread {
    grid-template-columns: minmax(0, 3fr) minmax(0, 7fr) minmax(0, 2fr);
  }

  .he__numbers {
    grid-column: auto;
  }
}

.he__side {
  display: grid;
  align-content: start;
  gap: var(--doma-space-sm);
}

.he__kicker {
  margin: 0;
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--doma-clay-500);
}

.he__lead {
  margin: 0;
  font-family: var(--doma-font-serif);
  font-size: var(--doma-fs-md);
  line-height: 1.5;
  hyphens: auto;
}

.he__lead::first-letter {
  float: inline-start;
  margin: 0.06em 0.08em 0 0;
  font-size: 3.4em;
  line-height: 0.8;
  color: var(--doma-clay-500);
}

.he__links {
  display: grid;
  gap: var(--doma-space-2xs);
  margin: 0;
  padding: 0;
  list-style: none;
}

.he__link {
  display: inline-flex;
  align-items: center;
  min-block-size: 2.75rem;
  color: inherit;
  font-size: var(--doma-fs-sm);
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.35em;
  transition: text-decoration-color 0.25s, color 0.25s;
}

.he__link:hover,
.he__link:focus-visible {
  color: var(--doma-clay-500);
}

.he__link:focus-visible {
  outline: 2px solid var(--doma-clay-500);
  outline-offset: 4px;
}

.he__link--primary {
  font-size: var(--doma-fs-md);
}

.he__figure,
.he__detail {
  margin: 0;
}

.he__frame {
  position: relative;
  overflow: clip;
  background: var(--doma-paper-100);
}

.he__frame--wide {
  aspect-ratio: 3 / 2;
}

.he__frame--square {
  aspect-ratio: 1;
  max-inline-size: 16rem;
}

.he__frame img {
  display: block;
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;
}

.he__curtain {
  position: absolute;
  inset: 0;
  display: none;
  background: var(--doma-paper-50);
  transform-origin: right center;
}

.doma-motion .he__curtain {
  display: block;
}

@media (prefers-reduced-motion: reduce) {
  .doma-motion .he__curtain {
    display: none;
  }
}

.he__figure figcaption,
.he__detail figcaption {
  margin-block-start: var(--doma-space-2xs);
  font-family: var(--doma-font-serif);
  font-size: var(--doma-fs-sm);
  font-style: italic;
}

figcaption span {
  margin-inline-end: 0.5em;
  font-family: var(--doma-font-sans);
  font-size: var(--doma-fs-xs);
  font-style: normal;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

@media (max-width: 767px) {
  .he__detail {
    display: none;
  }
}

.he__numbers dl {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr));
  gap: var(--doma-space-sm);
  margin: var(--doma-space-xs) 0 0;
}

@media (min-width: 1280px) {
  .he__numbers dl {
    grid-template-columns: 1fr;
  }
}

.he__fact {
  display: flex;
  flex-direction: column-reverse;
  padding-block-start: var(--doma-space-2xs);
  border-block-start: 1px solid currentColor;
}

.he__fact dt {
  font-size: var(--doma-fs-xs);
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.he__fact dd {
  margin: 0;
  font-family: var(--doma-font-serif);
  font-size: var(--doma-fs-xl);
  line-height: 1.05;
}

.he__fact dd span {
  margin-inline-start: 0.15em;
  font-size: 0.45em;
}
</style>
