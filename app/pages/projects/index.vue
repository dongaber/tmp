<script setup lang="ts">
/**
 * /projects — каталог проектов без лимита. Фильтр синхронизирован
 * с ?technology=…, поэтому кнопки «Весь каталог» из секции «Проекты»
 * открывают каталог уже отфильтрованным.
 */
import { useId, watch } from 'vue'
import { useHead, useRoute, useRouter } from '#imports'
import '~/assets/css/hero-tokens.css'
import '@fontsource-variable/manrope'
import type { TechnologyFilter } from '~/types/project'
import { PROJECTS_COPY, isTechnology } from '~/data/projects'
import { projectHref, useProjectCatalog } from '~/composables/projects/useProjectCatalog'
import { formatArea, formatBedrooms, formatFloors, formatPrice, formatProjectsCount, resultsAnnouncement, technologyLabel } from '~/composables/projects/format'
import ProjectPicture from '~/components/projects/ProjectPicture.vue'

const route = useRoute()
const router = useRouter()
const titleId = useId()

const fromQuery = (): TechnologyFilter => (isTechnology(route.query.technology) ? route.query.technology : 'all')
const { technology, categories, filtered, isEmpty, select } = useProjectCatalog({ initial: fromQuery() })

watch(technology, (value) => {
  if (value === fromQuery()) return
  router.replace({ query: { ...route.query, technology: value === 'all' ? undefined : value } })
})
watch(() => route.query.technology, () => select(fromQuery()))

useHead({
  title: 'Проекты домов — ДОМА',
  htmlAttrs: { lang: 'ru' },
  meta: [{ name: 'description', content: 'Каталог проектов частных домов: газосиликатный блок, брус, каркас.' }],
})
</script>

<template>
  <main class="catalog" :aria-labelledby="titleId">
    <div class="catalog__inner">
      <nav class="catalog__crumbs" aria-label="Хлебные крошки">
        <NuxtLink to="/">Главная</NuxtLink>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Проекты</span>
      </nav>

      <h1 :id="titleId" class="catalog__title">Проекты домов</h1>

      <div class="catalog__filters" role="group" aria-label="Технология строительства">
        <button
          v-for="c in categories"
          :key="c.id"
          type="button"
          class="catalog__filter"
          :aria-pressed="technology === c.id"
          @click="select(c.id)"
        >
          {{ c.label }} <span class="catalog__count">{{ c.count }}</span>
        </button>
      </div>

      <p class="catalog__status" aria-live="polite">{{ resultsAnnouncement(filtered.length, filtered.length) }}</p>

      <div v-if="isEmpty" class="catalog__empty">
        <p>{{ PROJECTS_COPY.empty.text }}</p>
        <button v-if="technology !== 'all'" type="button" class="catalog__btn" @click="select('all')">
          {{ PROJECTS_COPY.empty.reset }}
        </button>
      </div>

      <ul v-else class="catalog__grid">
        <li v-for="p in filtered" :key="p.id">
          <article class="catalog__card">
            <div class="catalog__media">
              <ProjectPicture :image="p.coverImage" sizes="(max-width: 639px) 92vw, (max-width: 1023px) 46vw, 30vw" fit="contain" decorative />
            </div>
            <h2 class="catalog__name">
              <NuxtLink class="catalog__link" :to="projectHref(p)">{{ p.title }}</NuxtLink>
            </h2>
            <p class="catalog__meta">{{ technologyLabel(p) }}</p>
            <p class="catalog__meta">{{ formatArea(p) }} · {{ formatFloors(p) }} · {{ formatBedrooms(p) }}</p>
            <p class="catalog__price">{{ formatPrice(p) }}</p>
          </article>
        </li>
      </ul>

      <p class="catalog__total">Всего {{ formatProjectsCount(categories[0]!.count) }}</p>
    </div>
  </main>
</template>

<style scoped>
.catalog {
  min-block-size: 100svh;
  background: var(--doma-paper-50);
  color: var(--doma-ink-text);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.catalog__inner {
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-lg) var(--doma-gutter) var(--doma-space-xl);
}

.catalog__crumbs {
  display: flex;
  gap: 0.5rem;
  color: var(--doma-graphite-600);
  font-size: var(--doma-fs-sm);
}

.catalog__crumbs a {
  color: inherit;
}

.catalog__title {
  margin: var(--doma-space-md) 0;
  font-size: var(--doma-fs-2xl);
  font-weight: 700;
  line-height: 0.95;
  letter-spacing: -0.045em;
}

.catalog__filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.catalog__filter {
  min-block-size: 2.75rem;
  padding-inline: 1rem;
  border: 1px solid var(--doma-concrete-200);
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: var(--doma-fs-sm);
  cursor: pointer;
}

.catalog__filter[aria-pressed='true'] {
  border-color: var(--doma-ink-text);
  background: var(--doma-ink-text);
  color: var(--doma-paper-50);
}

.catalog__count {
  opacity: 0.6;
}

.catalog__status,
.catalog__total {
  color: var(--doma-graphite-600);
  font-size: var(--doma-fs-sm);
}

.catalog__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 20rem), 1fr));
  gap: var(--doma-space-md) var(--doma-space-sm);
  margin: 0;
  padding: 0;
  list-style: none;
}

.catalog__card {
  position: relative;
  display: grid;
  gap: 0.35rem;
}

.catalog__media {
  aspect-ratio: 4 / 3;
  margin-block-end: 0.5rem;
  padding: 5%;
  background: var(--doma-paper-100);
}

.catalog__media :deep(.pp) {
  block-size: 100%;
}

.catalog__name {
  margin: 0;
  font-size: var(--doma-fs-lg);
  letter-spacing: -0.02em;
}

.catalog__link {
  color: inherit;
  text-decoration: none;
}

.catalog__link::after {
  content: '';
  position: absolute;
  inset: 0;
}

.catalog__card:has(.catalog__link:focus-visible) {
  outline: 2px solid var(--doma-ink-text);
  outline-offset: 4px;
}

.catalog__link:focus-visible {
  outline: none;
}

.catalog__meta,
.catalog__price {
  margin: 0;
  color: var(--doma-graphite-600);
  font-size: var(--doma-fs-sm);
}

.catalog__empty {
  display: grid;
  justify-items: start;
  gap: 1rem;
  padding: var(--doma-space-md);
  background: var(--doma-paper-100);
}

.catalog__btn {
  min-block-size: 2.75rem;
  padding-inline: 1.25rem;
  border: 0;
  background: var(--doma-ink-text);
  color: var(--doma-paper-50);
  font: inherit;
  cursor: pointer;
}

.catalog__filter:focus-visible,
.catalog__btn:focus-visible,
.catalog__crumbs a:focus-visible {
  outline: 2px solid var(--doma-ink-text);
  outline-offset: 3px;
}
</style>
