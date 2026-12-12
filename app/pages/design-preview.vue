<script setup lang="ts">
/**
 * /design-preview — сравнение сочетаний Hero × «Проекты» × «Преимущества» ×
 * «Карта готовых домов» (2 × 6 × 5 × 5 = 300).
 *
 * - Комбинация в URL: ?hero=monumental&projects=gallery&advantages=bento&completedHouses=atlas;
 *   SSR сразу рендерит её, любую комбинацию можно открыть по прямой ссылке.
 * - Смена варианта = смена :key: прежний компонент размонтируется вместе
 *   с анимациями и обработчиками.
 * - Каждый вариант — отдельный async-чанк.
 * - Панель монтируется только в dev или при NUXT_PUBLIC_DESIGN_PREVIEW_PANEL=true.
 *   ?panel=off скрывает панель целиком (Shift+P — показать/скрыть).
 *   В dev доступны ?data=sparse|empty — узкие и пустые подборки проектов —
 *   и ?legal=demo — демо-сноски к финансовым условиям,
 *   ?houses=empty|error|slow — состояния «Карты готовых домов»,
 *   ?map=schematic — схема вместо Яндекс Карт.
 * - «Карта готовых домов» на стенде работает на явно помеченном демо-наборе
 *   (сервер отдаёт его только в dev или при включённой панели стенда).
 */
import { computed, defineAsyncComponent, onBeforeUnmount, onMounted, watch, type Component } from 'vue'
import { useHead, useRoute, useRouter, useRuntimeConfig } from '#imports'
import '~/assets/css/hero-tokens.css'
import { HERO_MOTION_BOOT_SCRIPT } from '~/composables/hero/useHeroMotion'
import { HOUSE_PROJECTS } from '~/data/projects'
import { ADVANTAGES } from '~/data/advantages'
import {
  PREVIEW_ADVANTAGES,
  PREVIEW_COMPLETED_HOUSES,
  PREVIEW_HEROES,
  PREVIEW_PROJECTS,
  isPreviewAdvantages,
  isPreviewCompletedHouses,
  isPreviewDataset,
  isPreviewHousesState,
  isPreviewMapProvider,
  isPreviewHero,
  isPreviewLegal,
  isPreviewProjects,
  type PreviewAdvantagesId,
  type PreviewCompletedHousesId,
  type PreviewDatasetId,
  type PreviewHousesStateId,
  type PreviewMapProviderId,
  type PreviewHeroId,
  type PreviewLegalId,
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

const advantageSections: Record<PreviewAdvantagesId, Component> = {
  bento: defineAsyncComponent(() => import('~/components/advantages/AdvantagesBento.vue')),
  monumental: defineAsyncComponent(() => import('~/components/advantages/AdvantagesMonumental.vue')),
  living: defineAsyncComponent(() => import('~/components/advantages/AdvantagesLiving.vue')),
  architectural: defineAsyncComponent(() => import('~/components/advantages/AdvantagesArchitectural.vue')),
  confidence: defineAsyncComponent(() => import('~/components/advantages/AdvantagesConfidence.vue')),
}

const completedHousesSections: Record<PreviewCompletedHousesId, Component> = {
  architectural: defineAsyncComponent(() => import('~/components/completed-houses/CompletedHousesMapSplit.vue')),
  immersive: defineAsyncComponent(() => import('~/components/completed-houses/CompletedHousesImmersive.vue')),
  living: defineAsyncComponent(() => import('~/components/completed-houses/CompletedHousesLiving.vue')),
  atlas: defineAsyncComponent(() => import('~/components/completed-houses/CompletedHousesAtlas.vue')),
  collection: defineAsyncComponent(() => import('~/components/completed-houses/CompletedHousesCollection.vue')),
}

const DesignPreviewPanel = defineAsyncComponent(() => import('~/components/preview/DesignPreviewPanel.vue'))

const route = useRoute()
const router = useRouter()
const config = useRuntimeConfig()

const showPanel = import.meta.dev || config.public.designPreviewPanel === true
const allowDataset = import.meta.dev

const OPTIONAL_KEYS = ['data', 'legal', 'panel', 'houses', 'map']

function queryModel<T extends string>(key: string, guard: (v: unknown) => v is T, fallback: T) {
  return computed<T>({
    get: () => (guard(route.query[key]) ? (route.query[key] as T) : fallback),
    set: (value) => {
      // служебные параметры со значением по умолчанию не засоряют адрес
      const omit = value === fallback && OPTIONAL_KEYS.includes(key)
      router.replace({ query: { ...route.query, [key]: omit ? undefined : value } })
    },
  })
}

const hero = queryModel<PreviewHeroId>('hero', isPreviewHero, 'monumental')
const projects = queryModel<PreviewProjectsId>('projects', isPreviewProjects, 'gallery')
const advantages = queryModel<PreviewAdvantagesId>('advantages', isPreviewAdvantages, 'bento')
const dataset = queryModel<PreviewDatasetId>('data', isPreviewDataset, 'full')
const legal = queryModel<PreviewLegalId>('legal', isPreviewLegal, 'none')
const completedHouses = queryModel<PreviewCompletedHousesId>('completedHouses', isPreviewCompletedHouses, 'architectural')
const housesState = queryModel<PreviewHousesStateId>('houses', isPreviewHousesState, 'demo')
const mapProvider = queryModel<PreviewMapProviderId>('map', isPreviewMapProvider, 'auto')
/** Состояния API проверяются только в dev. */
const housesSimulate = computed(() => (allowDataset && housesState.value !== 'demo' ? housesState.value : undefined))
const panel = queryModel<'on' | 'off'>('panel', (v): v is 'on' | 'off' => v === 'on' || v === 'off', 'on')

/**
 * Демо-сноски: проверка вёрстки юридических пояснений. Текст заведомо
 * служебный — реальные формулировки должна дать компания.
 */
const advantageData = computed(() => {
  if (!allowDataset || legal.value !== 'demo') return undefined
  return ADVANTAGES.map((a) =>
    a.category === 'finance'
      ? { ...a, disclaimer: `Демо-сноска для проверки вёрстки: здесь будет юридическое пояснение к условию «${a.title}».` }
      : a,
  )
})

/** Shift+P — показать/скрыть панель (кроме полей ввода). */
function onPanelHotkey(e: KeyboardEvent) {
  if (!e.shiftKey || e.code !== 'KeyP' || e.metaKey || e.ctrlKey || e.altKey) return
  const t = e.target as HTMLElement | null
  if (t?.closest('input, textarea, select, [contenteditable="true"]')) return
  panel.value = panel.value === 'off' ? 'on' : 'off'
}

onMounted(() => showPanel && window.addEventListener('keydown', onPanelHotkey))
onBeforeUnmount(() => window.removeEventListener('keydown', onPanelHotkey))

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
  title: () =>
    `${label(PREVIEW_HEROES, hero.value)} + ${label(PREVIEW_PROJECTS, projects.value)} + ${label(PREVIEW_ADVANTAGES, advantages.value)} + ${label(PREVIEW_COMPLETED_HOUSES, completedHouses.value)} — ДОМА`,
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

      <component
        :is="advantageSections[advantages]"
        id="advantages"
        :key="`advantages-${advantages}-${legal}`"
        :advantages="advantageData"
      />

      <component
        :is="completedHousesSections[completedHouses]"
        id="completed-houses"
        :key="`completed-houses-${completedHouses}-${housesState}-${mapProvider}`"
        demo
        :simulate="housesSimulate"
        :provider="mapProvider"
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
      v-if="showPanel && panel !== 'off'"
      v-model:hero="hero"
      v-model:projects="projects"
      v-model:advantages="advantages"
      v-model:completed-houses="completedHouses"
      v-model:houses-state="housesState"
      v-model:map-provider="mapProvider"
      v-model:dataset="dataset"
      v-model:legal="legal"
      :show-dataset="allowDataset"
      @hide="panel = 'off'"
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
