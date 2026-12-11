<script setup lang="ts">
/**
 * /hero-preview — изолированный стенд сравнения пяти концепций Hero.
 *
 * - Выбранный вариант хранится в ?variant=… (SSR сразу рендерит нужный).
 * - Смена варианта = смена :key, поэтому предыдущий компонент полностью
 *   размонтируется: его GSAP-контекст (timelines + ScrollTrigger),
 *   WebGL-контекст и слушатели событий освобождаются в onBeforeUnmount.
 * - Каждый вариант — отдельный async-чанк: код и стили неактивных
 *   концепций не загружаются.
 * - Переключатель монтируется только в dev или при
 *   NUXT_PUBLIC_HERO_SWITCHER=true; в production по умолчанию скрыт.
 */
import { computed, defineAsyncComponent, watch, type Component } from 'vue'
import { useHead, useRoute, useRouter, useRuntimeConfig } from '#imports'
import '~/assets/css/hero-tokens.css'
import {
  DEFAULT_HERO_VARIANT,
  HERO_VARIANTS,
  isHeroVariant,
  type HeroVariantId,
} from '~/data/hero'
import { HERO_MOTION_BOOT_SCRIPT } from '~/composables/hero/useHeroMotion'

const heroes: Record<HeroVariantId, Component> = {
  monumental: defineAsyncComponent(() => import('~/components/hero/HeroMonumental.vue')),
  blueprint: defineAsyncComponent(() => import('~/components/hero/HeroBlueprint.vue')),
  living: defineAsyncComponent(() => import('~/components/hero/HeroLiving.vue')),
  deconstructed: defineAsyncComponent(() => import('~/components/hero/HeroDeconstructed.vue')),
  editorial: defineAsyncComponent(() => import('~/components/hero/HeroEditorial.vue')),
}

const HeroVariantSwitcher = defineAsyncComponent(() => import('~/components/hero/HeroVariantSwitcher.vue'))

const route = useRoute()
const router = useRouter()
const config = useRuntimeConfig()

const showSwitcher = import.meta.dev || config.public.heroSwitcher === true

const variant = computed<HeroVariantId>({
  get: () => {
    const q = route.query.variant
    return isHeroVariant(q) ? q : DEFAULT_HERO_VARIANT
  },
  set: (value) => {
    router.replace({ query: { ...route.query, variant: value } })
  },
})

const activeHero = computed(() => heroes[variant.value])
const activeLabel = computed(() => HERO_VARIANTS.find((v) => v.id === variant.value)?.label ?? '')

// Каждая концепция сравнивается с первого экрана.
watch(variant, () => {
  if (import.meta.client) window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
}, { flush: 'pre' })

useHead({
  title: () => `Hero · ${activeLabel.value} — ДОМА`,
  htmlAttrs: { lang: 'ru' },
  bodyAttrs: { class: 'hero-preview-body' },
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
  script: [{ key: 'doma-motion-boot', innerHTML: HERO_MOTION_BOOT_SCRIPT, tagPosition: 'head' }],
})
</script>

<template>
  <div class="hero-preview">
    <main>
      <component :is="activeHero" :key="variant" />

      <!-- Заглушки следующих секций: дают проверить скролл-сценарии и якоря CTA. -->
      <section id="technologies" class="hero-preview__next hero-preview__next--alt" aria-labelledby="hp-tech-title">
        <div class="hero-preview__next-inner">
          <p class="hero-preview__kicker">Следующая секция · заглушка стенда</p>
          <h2 id="hp-tech-title" class="hero-preview__h2">Технологии</h2>
          <p>Цель якоря «Технологии» и финальной сцены Living.</p>
        </div>
      </section>
      <section id="projects" class="hero-preview__next" aria-labelledby="hp-next-title">
        <div class="hero-preview__next-inner">
          <p class="hero-preview__kicker">Следующая секция · заглушка стенда</p>
          <h2 id="hp-next-title" class="hero-preview__h2">Проекты</h2>
          <p>
            Секция нужна только для проверки скролл-анимаций Hero и якорных ссылок.
            В лендинге здесь будут реальные секции.
          </p>
        </div>
      </section>
      <section id="contact" class="hero-preview__next hero-preview__next--alt" aria-labelledby="hp-contact-title">
        <div class="hero-preview__next-inner">
          <h2 id="hp-contact-title" class="hero-preview__h2">Обсудить проект</h2>
          <p>Цель якоря «Обсудить проект».</p>
        </div>
      </section>
    </main>

    <HeroVariantSwitcher v-if="showSwitcher" v-model="variant" />
  </div>
</template>

<style>
/* Базовые правила стенда. Скоуп — только эта страница. */
body.hero-preview-body {
  margin: 0;
  background: var(--doma-graphite-950);
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

.hero-preview {
  /* Страховка от горизонтального скролла: clip не создаёт scroll-контейнер и не ломает sticky. */
  overflow-x: clip;
}

.hero-preview *,
.hero-preview *::before,
.hero-preview *::after {
  box-sizing: border-box;
}

.hero-preview img,
.hero-preview canvas,
.hero-preview svg {
  display: block;
}

.hero-preview__next {
  display: grid;
  min-block-size: 80vh;
  min-block-size: 80svh;
  background: var(--doma-paper-50);
  color: var(--doma-graphite-900);
  font-family: var(--doma-font-sans);
  font-size: var(--doma-fs-md);
  line-height: 1.6;
}

.hero-preview__next--alt {
  background: var(--doma-paper-100);
}

.hero-preview__next-inner {
  inline-size: 100%;
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-xl) var(--doma-gutter);
}

.hero-preview__kicker {
  font-family: var(--doma-font-mono);
  font-size: var(--doma-fs-xs);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  opacity: 0.6;
}

.hero-preview__h2 {
  margin: 0 0 var(--doma-space-sm);
  font-size: var(--doma-fs-xl);
  line-height: 1.05;
}
</style>
