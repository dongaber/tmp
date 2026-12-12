<script setup lang="ts">
/**
 * Editorial — журнальный указатель проектов.
 * Каждый проект — разворот-строка: номер, крупное название, описание,
 * таблица характеристик и кадрированная иллюстрация, которая чередует
 * сторону. Фильтр — строка текста, а не кнопки-«таблетки».
 */
import { useId } from 'vue'
import type { HouseProject } from '~/types/project'
import { PROJECTS_COPY, PROJECTS_HOME_LIMIT } from '~/data/projects'
import { projectHref, useProjectCatalog } from '~/composables/projects/useProjectCatalog'
import {
  formatArea,
  formatPrice,
  formatProjectsCount,
  pad2,
  resultsAnnouncement,
  technologyLabel,
} from '~/composables/projects/format'
import '@fontsource-variable/jetbrains-mono'
import ProjectPicture from '~/components/projects/ProjectPicture.vue'

const props = withDefaults(defineProps<{ projects?: readonly HouseProject[]; limit?: number }>(), {
  projects: undefined,
  limit: PROJECTS_HOME_LIMIT,
})

const titleId = useId()
const { technology, categories, emptyTitle, filtered, visible, remaining, isEmpty, total, catalogHref, select } = useProjectCatalog({
  projects: () => props.projects,
  limit: () => props.limit,
})

const SIZES = '(max-width: 767px) 92vw, 34vw'
</script>

<template>
  <section class="pe" :aria-labelledby="titleId">
    <div class="pe__inner">
      <header class="pe__head">
        <p class="pe__folio">
          <span>{{ PROJECTS_COPY.kicker }}</span>
          <span>Указатель · {{ pad2(total) }}</span>
        </p>
        <h2 :id="titleId" class="pe__title">
          <span class="pe__title-line">Дома,</span>
          <span class="pe__title-line pe__title-line--shift">в которых живут</span>
        </h2>
        <p class="pe__lead">
          Каждый проект — продуманная планировка, понятная конструкция и свет в нужных комнатах.
          Любой из них адаптируем под ваш участок.
        </p>
      </header>

      <div class="pe__filters" role="group" aria-label="Технология строительства">
        <span class="pe__filters-label" aria-hidden="true">Показать:</span>
        <template v-for="(c, i) in categories" :key="c.id">
          <span v-if="i > 0" class="pe__slash" aria-hidden="true">/</span>
          <button type="button" class="pe__filter" :aria-pressed="technology === c.id" @click="select(c.id)">
            {{ c.label.toLowerCase() }}
            <span class="pe__filter-count">({{ c.count }})</span>
          </button>
        </template>
      </div>

      <p class="doma-sr-only" aria-live="polite">{{ resultsAnnouncement(visible.length, filtered.length) }}</p>

      <Transition name="pe-swap" mode="out-in">
        <div v-if="isEmpty" key="empty" class="pe__empty">
          <p class="pe__empty-title">{{ emptyTitle }}.</p>
          <p class="pe__empty-text">
            {{ PROJECTS_COPY.empty.text }}
            <button v-if="technology !== 'all' && total > 0" type="button" class="pe__inline" @click="select('all')">
              {{ PROJECTS_COPY.empty.reset }}
            </button>
            <a class="pe__inline" :href="PROJECTS_COPY.consult.href">{{ PROJECTS_COPY.consult.label }}</a>
          </p>
        </div>

        <ol v-else :key="technology" class="pe__list">
          <li v-for="(p, i) in visible" :key="p.id" class="pe__row">
            <article class="pe__spread" :class="{ 'is-flipped': i % 2 === 1 }">
              <p class="pe__num" aria-hidden="true">{{ pad2(i + 1) }}</p>
              <div class="pe__text">
                <h3 class="pe__name">
                  <NuxtLink class="pe__stretch" :to="projectHref(p)">{{ p.title }}</NuxtLink>
                </h3>
                <p class="pe__desc">{{ p.description }}</p>
                <p class="pe__tags">{{ p.tags.join(' · ') }}</p>
              </div>
              <dl class="pe__specs">
                <div><dt>Технология</dt><dd>{{ technologyLabel(p) }}</dd></div>
                <div><dt>Площадь</dt><dd>{{ formatArea(p) }}</dd></div>
                <div><dt>Этажей</dt><dd>{{ p.floors }}</dd></div>
                <div><dt>Спален</dt><dd>{{ p.bedrooms }}</dd></div>
                <div><dt>Санузлов</dt><dd>{{ p.bathrooms }}</dd></div>
                <div><dt>Стоимость</dt><dd>{{ formatPrice(p) }}</dd></div>
              </dl>
              <div class="pe__plate">
                <ProjectPicture class="pe__picture" :image="p.coverImage" :sizes="SIZES" decorative />
              </div>
            </article>
          </li>
        </ol>
      </Transition>

      <NuxtLink class="pe__catalog" :to="catalogHref">
        <span class="pe__catalog-label">{{ PROJECTS_COPY.catalog }}</span>
        <span class="pe__catalog-note">
          <template v-if="remaining > 0">ещё {{ formatProjectsCount(remaining) }} в этой подборке</template>
          <template v-else>{{ formatProjectsCount(total) }}</template>
        </span>
        <span class="pe__catalog-arrow" aria-hidden="true">→</span>
      </NuxtLink>
    </div>
  </section>
</template>

<style scoped>
.pe {
  --bg: #f4f1ea;
  --ink: #1d1f1c;
  --muted: rgb(29 31 28 / 0.6);
  --rule: rgb(29 31 28 / 0.22);
  --accent: #a24c26;
  --mono: 'JetBrains Mono Variable', 'JetBrains Mono', var(--doma-font-mono);
  --gutter: clamp(1rem, 0.5rem + 2.4vw, 3.5rem);

  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.pe__inner {
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-xl) var(--gutter);
}

/* ===== Шапка ===== */
.pe__head {
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  column-gap: var(--doma-space-sm);
  row-gap: var(--doma-space-md);
}

.pe__folio {
  grid-column: 1 / -1;
  display: flex;
  justify-content: space-between;
  margin: 0;
  padding-block-end: 0.75rem;
  border-block-end: 2px solid var(--ink);
  font-family: var(--mono);
  font-size: var(--doma-fs-xs);
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.pe__title {
  grid-column: 1 / span 8;
  display: grid;
  margin: 0;
  font-size: clamp(2.75rem, 1rem + 6vw, 9rem);
  font-weight: 300;
  line-height: 0.92;
  letter-spacing: -0.055em;
}

.pe__title-line--shift {
  padding-inline-start: 1.1em;
  font-weight: 700;
}

.pe__lead {
  grid-column: 9 / -1;
  align-self: end;
  margin: 0;
  font-size: var(--doma-fs-md);
  line-height: 1.5;
}

.pe__lead::first-letter {
  float: left;
  margin: 0.05em 0.12em 0 0;
  color: var(--accent);
  font-size: 3.1em;
  font-weight: 700;
  line-height: 0.8;
}

@media (max-width: 1023px) {
  .pe__title,
  .pe__lead {
    grid-column: 1 / -1;
  }

  .pe__lead {
    max-inline-size: 46ch;
  }
}

/* ===== Фильтр-строка ===== */
.pe__filters {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 0.6rem;
  margin-block: var(--doma-space-lg) var(--doma-space-sm);
  font-size: var(--doma-fs-md);
}

.pe__filters-label {
  font-family: var(--mono);
  font-size: var(--doma-fs-xs);
  text-transform: uppercase;
}

.pe__slash {
  color: var(--rule);
}

.pe__filter {
  min-block-size: 2.75rem;
  padding: 0;
  border: 0;
  background: none;
  color: var(--muted);
  font: inherit;
  cursor: pointer;
  text-decoration: underline;
  text-decoration-color: transparent;
  text-underline-offset: 0.3em;
  transition: color 0.2s, text-decoration-color 0.2s;
}

.pe__filter:hover {
  color: var(--ink);
}

.pe__filter[aria-pressed='true'] {
  color: var(--ink);
  font-weight: 700;
  text-decoration-color: var(--accent);
  text-decoration-thickness: 2px;
}

.pe__filter-count {
  font-family: var(--mono);
  font-size: 0.7em;
  font-weight: 400;
}

/* ===== Развороты ===== */
.pe__list {
  margin: 0;
  padding: 0;
  list-style: none;
  border-block-start: 1px solid var(--rule);
}

.pe__row {
  border-block-end: 1px solid var(--rule);
}

.pe__spread {
  position: relative;
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  grid-template-areas: 'num text text text text specs specs specs plate plate plate plate';
  column-gap: var(--doma-space-sm);
  align-items: start;
  padding-block: var(--doma-space-md);
}

.pe__spread.is-flipped {
  grid-template-areas: 'num plate plate plate plate text text text text specs specs specs';
}

.pe__num {
  grid-area: num;
  margin: 0;
  color: var(--accent);
  font-family: var(--mono);
  font-size: var(--doma-fs-sm);
}

.pe__text {
  grid-area: text;
  display: grid;
  gap: 0.75rem;
}

.pe__name {
  margin: 0;
  font-size: var(--doma-fs-xl);
  font-weight: 700;
  line-height: 0.95;
  letter-spacing: -0.045em;
}

.pe__stretch {
  color: inherit;
  text-decoration: underline;
  text-decoration-color: transparent;
  text-decoration-thickness: 2px;
  text-underline-offset: 0.12em;
  transition: text-decoration-color 0.3s;
}

.pe__stretch::after {
  content: '';
  position: absolute;
  inset: 0;
}

.pe__desc {
  margin: 0;
  max-inline-size: 42ch;
  font-size: var(--doma-fs-sm);
  line-height: 1.55;
}

.pe__tags {
  margin: 0;
  color: var(--muted);
  font-family: var(--mono);
  font-size: var(--doma-fs-xs);
}

.pe__specs {
  grid-area: specs;
  display: grid;
  margin: 0;
  font-size: var(--doma-fs-sm);
}

.pe__specs > div {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding-block: 0.4rem;
  border-block-end: 1px dotted var(--rule);
}

.pe__specs dt {
  color: var(--muted);
  font-family: var(--mono);
  font-size: var(--doma-fs-xs);
  text-transform: uppercase;
}

.pe__specs dd {
  margin: 0;
  font-weight: 600;
  text-align: end;
}

.pe__plate {
  grid-area: plate;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  background: #e6e1d6;
}

.pe__picture {
  block-size: 100%;
  transform: scale(1.18);
  transition: transform 1s var(--doma-ease-out);
}

@media (hover: hover) {
  .pe__spread:hover .pe__picture {
    transform: scale(1.26);
  }

  .pe__spread:hover .pe__stretch {
    text-decoration-color: currentColor;
  }
}

.pe__stretch:focus-visible {
  outline: none;
  text-decoration-color: currentColor;
}

.pe__spread:has(.pe__stretch:focus-visible) {
  outline: 2px solid var(--ink);
  outline-offset: 6px;
}

@media (max-width: 1023px) {
  .pe__spread,
  .pe__spread.is-flipped {
    grid-template-columns: 3rem minmax(0, 1fr) minmax(0, 1fr);
    grid-template-areas:
      'num text plate'
      'num specs plate';
    row-gap: var(--doma-space-sm);
  }
}

@media (max-width: 639px) {
  .pe__spread,
  .pe__spread.is-flipped {
    grid-template-columns: 2.25rem minmax(0, 1fr);
    grid-template-areas:
      'num text'
      'plate plate'
      'specs specs';
  }
}

/* ===== Пусто ===== */
.pe__empty {
  padding-block: var(--doma-space-lg);
  border-block: 1px solid var(--rule);
}

.pe__empty-title {
  margin: 0 0 0.5rem;
  font-size: var(--doma-fs-xl);
  font-weight: 300;
  letter-spacing: -0.04em;
}

.pe__empty-text {
  margin: 0;
  max-inline-size: 60ch;
  line-height: 1.6;
}

.pe__inline {
  margin-inline-start: 0.5rem;
  padding: 0;
  border: 0;
  background: none;
  color: var(--accent);
  font: inherit;
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 0.25em;
  cursor: pointer;
}

/* ===== Каталог ===== */
.pe__catalog {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: baseline;
  gap: 1rem;
  margin-block-start: var(--doma-space-md);
  padding-block: var(--doma-space-sm);
  border-block: 2px solid var(--ink);
  color: inherit;
  text-decoration: none;
}

.pe__catalog-label {
  font-size: var(--doma-fs-xl);
  font-weight: 700;
  letter-spacing: -0.04em;
}

.pe__catalog-note {
  color: var(--muted);
  font-family: var(--mono);
  font-size: var(--doma-fs-xs);
  text-transform: uppercase;
}

.pe__catalog-arrow {
  font-size: var(--doma-fs-xl);
  transition: transform 0.4s var(--doma-ease-out);
}

.pe__catalog:hover .pe__catalog-arrow {
  transform: translateX(0.4em);
}

@media (max-width: 639px) {
  .pe__catalog {
    grid-template-columns: 1fr auto;
  }

  .pe__catalog-note {
    grid-row: 2;
  }
}

.pe__filter:focus-visible,
.pe__inline:focus-visible,
.pe__catalog:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 4px;
}

.pe-swap-enter-active,
.pe-swap-leave-active {
  transition: opacity 0.3s;
}

.pe-swap-enter-from,
.pe-swap-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .pe-swap-enter-active,
  .pe-swap-leave-active,
  .pe__picture,
  .pe__catalog-arrow {
    transition: none;
  }
}
</style>
