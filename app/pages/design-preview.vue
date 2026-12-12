<script setup lang="ts">
/**
 * /design-preview — сравнение сочетаний Hero × «Проекты» (2 × 6 = 12).
 *
 * - Комбинация в URL: ?hero=monumental&projects=gallery; SSR сразу рендерит её,
 *   любую комбинацию можно открыть по прямой ссылке.
 * - Смена варианта = смена :key: прежний компонент размонтируется вместе
 *   с анимациями и обработчиками.
 * - Каждый вариант — отдельный async-чанк.
 * - Панель монтируется только в dev или при NUXT_PUBLIC_DESIGN_PREVIEW_PANEL=true.
 *   В dev доступен ?data=sparse|empty — проверка узких и пустых подборок.
 */
import { computed, defineAsyncComponent, watch, type Component } from 'vue'
import { useHead, useRoute, useRouter, useRuntimeConfig } from '#imports'
import '~/assets/css/hero-tokens.css'
import { HERO_MOTION_BOOT_SCRIPT } from '~/composables/hero/useHeroMotion'
import { HOUSE_PROJECTS } from '~/data/projects'
import {
  PREVIEW_HEROES,
  PREVIEW_PROJECTS,
  isPreviewDataset,
  isPreviewHero,
  isPreviewProjects,
  type PreviewDatasetId,
  type PreviewHeroId,
  type PreviewProjectsId,
} from '~/data/design-preview'

const heroes: Record<PreviewHeroId, Component> = {
  monumental: defineAsyncComponent(() => import('~/components/hero/HeroMonumental.vue')),
  living: defineAsyncComponent(() => import('~/components/hero/HeroLiving.vue')),
}

const sections: Record<PreviewProjectsId, Component> = {
  gallery: defineAsyncComponent(() => import('~/components/projects/ProjectsGallery.vue')),
  editorial: defineAsyncComponent(() => import('~/components/projects/ProjectsEditorial.vue')),
  living: defineAsyncComponent(() => import('~/components/projects/ProjectsLiving.vue')),
  showroom: defineAsyncComponent(() => import('~/components/projects/ProjectsShowroom.vue')),
  cinematic: defineAsyncComponent(() => import('~/components/projects/ProjectsCinematic.vue')),
  featured: defineAsyncComponent(() => import('~/components/projects/ProjectsFeatured.vue')),
}

const DesignPreviewPanel = defineAsyncComponent(() => import('~/components/preview/DesignPreviewPanel.vue'))

const route = useRoute()
const router = useRouter()
const config = useRuntimeConfig()

const showPanel = import.meta.dev || config.public.designPreviewPanel === true
const allowDataset = import.meta.dev

function queryModel<T extends string>(key: string, guard: (v: unknown) => v is T, fallback: T) {
  return computed<T>({
    get: () => (guard(route.query[key]) ? (route.query[key] as T) : fallback),
    set: (value) => {
      router.replace({ query: { ...route.query, [key]: value === fallback && key === 'data' ? undefined : value } })
    },
  })
}

const hero = queryModel<PreviewHeroId>('hero', isPreviewHero, 'monumental')
const projects = queryModel<PreviewProjectsId>('projects', isPreviewProjects, 'gallery')
const dataset = queryModel<PreviewDatasetId>('data', isPreviewDataset, 'full')

const projectData = computed(() => {
  if (!allowDataset || dataset.value === 'full') return undefined
  return dataset.value === 'empty' ? [] : HOUSE_PROJECTS.slice(0, 2)
})

// Новый Hero сравнивается с первого экрана.
watch(hero, () => {
  if (import.meta.client) window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
}, { flush: 'pre' })

const label = (list: readonly { id: string; label: string }[], id: string) => list.find((v) => v.id === id)?.label ?? ''

useHead({
  title: () => `${label(PREVIEW_HEROES, hero.value)} + ${label(PREVIEW_PROJECTS, projects.value)} — ДОМА`,
  htmlAttrs: { lang: 'ru' },
  bodyAttrs: { class: 'design-preview-body' },
  meta: [{ name: 'robots', content: 'noindex, nofollow' }],
  script: [{ key: 'doma-motion-boot', innerHTML: HERO_MOTION_BOOT_SCRIPT, tagPosition: 'head' }],
})
</script>

<template>
  <div class="design-preview">
    <main>
      <component :is="heroes[hero]" :key="`hero-${hero}`" />

      <section id="technologies" class="design-preview__stub" aria-labelledby="dp-tech-title">
        <div class="design-preview__stub-inner">
          <p class="design-preview__kicker">Заглушка стенда</p>
          <h2 id="dp-tech-title" class="design-preview__h2">Технологии</h2>
        </div>
      </section>

      <component
        :is="sections[projects]"
        id="projects"
        :key="`projects-${projects}-${dataset}`"
        :projects="projectData"
      />

      <section id="about" class="design-preview__stub" aria-labelledby="dp-about-title">
        <div class="design-preview__stub-inner">
          <p class="design-preview__kicker">Заглушка стенда</p>
          <h2 id="dp-about-title" class="design-preview__h2">О компании</h2>
        </div>
      </section>
      <section id="contact" class="design-preview__stub design-preview__stub--alt" aria-labelledby="dp-contact-title">
        <div class="design-preview__stub-inner">
          <p class="design-preview__kicker">Заглушка стенда</p>
          <h2 id="dp-contact-title" class="design-preview__h2">Обсудить проект</h2>
        </div>
      </section>
    </main>

    <DesignPreviewPanel
      v-if="showPanel"
      v-model:hero="hero"
      v-model:projects="projects"
      v-model:dataset="dataset"
      :show-dataset="allowDataset"
    />
  </div>
</template>

<style>
body.design-preview-body {
  margin: 0;
  background: var(--doma-paper-50);
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

.design-preview {
  overflow-x: clip;
}

.design-preview *,
.design-preview *::before,
.design-preview *::after {
  box-sizing: border-box;
}

.design-preview img,
.design-preview svg,
.design-preview canvas {
  display: block;
}

.design-preview__stub {
  background: var(--doma-paper-100);
  color: var(--doma-graphite-900);
  font-family: var(--doma-font-sans);
}

.design-preview__stub--alt {
  background: var(--doma-paper-50);
  min-block-size: 50svh;
}

.design-preview__stub-inner {
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-lg) var(--doma-gutter);
}

.design-preview__kicker {
  margin: 0 0 0.5rem;
  font-family: var(--doma-font-mono);
  font-size: var(--doma-fs-xs);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  opacity: 0.55;
}

.design-preview__h2 {
  margin: 0;
  font-size: var(--doma-fs-xl);
  line-height: 1.05;
}
</style>
