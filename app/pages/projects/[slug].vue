<script setup lang="ts">
/**
 * /projects/[slug] — страница проекта. Неизвестный slug — 404.
 */
import { computed } from 'vue'
import { createError, useHead, useRoute } from '#imports'
import '~/assets/css/hero-tokens.css'
import '@fontsource-variable/manrope'
import { CATALOG_PATH, PROJECTS_COPY, findProject } from '~/data/projects'
import { catalogHref } from '~/composables/projects/useProjectCatalog'
import {
  formatArea,
  formatBathrooms,
  formatBedrooms,
  formatFloors,
  formatPrice,
  technologyLabel,
} from '~/composables/projects/format'
import ProjectPicture from '~/components/projects/ProjectPicture.vue'

const route = useRoute()
const project = computed(() => findProject(String(route.params.slug)))

if (!project.value) {
  throw createError({ statusCode: 404, statusMessage: 'Проект не найден', fatal: true })
}

const p = computed(() => project.value!)
const gallery = computed(() => p.value.gallery.filter((img) => img.src !== p.value.coverImage.src))

useHead({
  title: () => `Проект «${p.value.title}» — ДОМА`,
  htmlAttrs: { lang: 'ru' },
  meta: [{ name: 'description', content: () => p.value.description }],
})
</script>

<template>
  <main class="project">
    <article class="project__inner" :aria-labelledby="`project-${p.slug}`">
      <nav class="project__crumbs" aria-label="Хлебные крошки">
        <NuxtLink to="/">Главная</NuxtLink>
        <span aria-hidden="true">/</span>
        <NuxtLink :to="CATALOG_PATH">Проекты</NuxtLink>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{{ p.title }}</span>
      </nav>

      <header class="project__head">
        <p class="project__tech">
          <NuxtLink :to="catalogHref(p.technology)">{{ technologyLabel(p) }}</NuxtLink>
        </p>
        <h1 :id="`project-${p.slug}`" class="project__title">{{ p.title }}</h1>
        <p class="project__desc">{{ p.description }}</p>
      </header>

      <div class="project__cover">
        <ProjectPicture :image="p.coverImage" sizes="(max-width: 1023px) 92vw, 70vw" fit="contain" eager />
      </div>

      <dl class="project__specs">
        <div><dt>Площадь</dt><dd>{{ formatArea(p) }}</dd></div>
        <div><dt>Этажность</dt><dd>{{ formatFloors(p) }}</dd></div>
        <div><dt>Спальни</dt><dd>{{ formatBedrooms(p) }}</dd></div>
        <div><dt>Санузлы</dt><dd>{{ formatBathrooms(p) }}</dd></div>
        <div><dt>Стоимость</dt><dd>{{ formatPrice(p) }}</dd></div>
      </dl>

      <ul v-if="p.tags.length" class="project__tags" aria-label="Особенности">
        <li v-for="t in p.tags" :key="t">{{ t }}</li>
      </ul>

      <section v-if="p.floorPlanImage" class="project__section" aria-label="Планировка">
        <ProjectPicture :image="p.floorPlanImage" sizes="(max-width: 1023px) 92vw, 60vw" fit="contain" />
      </section>

      <section v-if="gallery.length" class="project__section" aria-label="Галерея">
        <ul class="project__gallery">
          <li v-for="img in gallery" :key="img.src">
            <ProjectPicture :image="img" sizes="(max-width: 639px) 92vw, 46vw" fit="contain" />
          </li>
        </ul>
      </section>

      <div class="project__actions">
        <a class="project__btn" :href="`/${PROJECTS_COPY.consult.href}`">{{ PROJECTS_COPY.consult.label }}</a>
        <NuxtLink class="project__back" :to="CATALOG_PATH">← Все проекты</NuxtLink>
      </div>
    </article>
  </main>
</template>

<style scoped>
.project {
  min-block-size: 100svh;
  background: var(--doma-paper-50);
  color: var(--doma-ink-text);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.project__inner {
  display: grid;
  gap: var(--doma-space-md);
  max-inline-size: 1400px;
  margin-inline: auto;
  padding: var(--doma-space-lg) var(--doma-gutter) var(--doma-space-xl);
}

.project__crumbs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  color: var(--doma-graphite-600);
  font-size: var(--doma-fs-sm);
}

.project__crumbs a,
.project__tech a {
  color: inherit;
}

.project__head {
  display: grid;
  gap: var(--doma-space-sm);
}

.project__tech {
  margin: 0;
  font-size: var(--doma-fs-sm);
  font-weight: 600;
}

.project__title {
  margin: 0;
  font-size: var(--doma-fs-display);
  font-weight: 800;
  line-height: 0.9;
  letter-spacing: -0.055em;
}

.project__desc {
  margin: 0;
  max-inline-size: 56ch;
  font-size: var(--doma-fs-md);
  line-height: 1.55;
}

.project__cover {
  aspect-ratio: 1672 / 941;
  padding: 3%;
  background: var(--doma-paper-100);
}

.project__cover :deep(.pp),
.project__gallery :deep(.pp) {
  block-size: 100%;
}

.project__specs {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  margin: 0;
  border-block-start: 1px solid var(--doma-ink-text);
}

.project__specs > div {
  padding: 1rem 1rem 1rem 0;
  border-block-end: 1px solid var(--doma-concrete-200);
}

.project__specs dt {
  color: var(--doma-graphite-600);
  font-size: var(--doma-fs-xs);
}

.project__specs dd {
  margin: 0.25rem 0 0;
  font-size: var(--doma-fs-lg);
  font-weight: 600;
}

.project__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.project__tags li {
  padding: 0.4rem 0.75rem;
  background: var(--doma-paper-100);
  font-size: var(--doma-fs-sm);
}

.project__gallery {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));
  gap: var(--doma-space-sm);
  margin: 0;
  padding: 0;
  list-style: none;
}

.project__gallery li {
  aspect-ratio: 1672 / 941;
  background: var(--doma-paper-100);
}

.project__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1.5rem;
}

.project__btn {
  display: inline-flex;
  align-items: center;
  min-block-size: 3rem;
  padding-inline: 1.5rem;
  background: var(--doma-ink-text);
  color: var(--doma-paper-50);
  font-weight: 600;
  text-decoration: none;
}

.project__back {
  color: inherit;
  font-weight: 600;
}

.project__btn:focus-visible,
.project__back:focus-visible,
.project__crumbs a:focus-visible,
.project__tech a:focus-visible {
  outline: 2px solid var(--doma-ink-text);
  outline-offset: 3px;
}
</style>
