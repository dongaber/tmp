<script setup lang="ts">
/**
 * Gallery — архитектурная экспозиция.
 * Строгая сетка из шести колонок: первый проект — крупный «главный» кадр,
 * остальные — ровные плитки. Рендеры на светлых паспарту, минимум текста,
 * счётчики у фильтров. Композиция пересобирается под количество проектов
 * (1, 2, 3, 4, 5, 6+), поэтому узкие категории не оставляют дыр в сетке.
 */
import { useId } from 'vue'
import type { HouseProject } from '~/types/project'
import { PROJECTS_COPY, PROJECTS_HOME_LIMIT } from '~/data/projects'
import { projectHref, useProjectCatalog } from '~/composables/projects/useProjectCatalog'
import { formatArea, formatFloors, formatPrice, hasPrice, pad2, resultsAnnouncement, technologyShort } from '~/composables/projects/format'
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

const SIZES_LEAD = '(max-width: 639px) 92vw, (max-width: 1023px) 92vw, 62vw'
const SIZES_TILE = '(max-width: 639px) 92vw, (max-width: 1023px) 46vw, 30vw'
</script>

<template>
  <section class="pg" :aria-labelledby="titleId">
    <div class="pg__inner">
      <header class="pg__head">
        <p class="pg__kicker">{{ PROJECTS_COPY.kicker }}</p>
        <h2 :id="titleId" class="pg__title">Проекты домов</h2>
        <p class="pg__lead">Проекты, которые адаптируем под участок, состав семьи и бюджет.</p>
        <p class="pg__total" aria-hidden="true">{{ pad2(total) }}</p>
      </header>

      <div class="pg__filters" role="group" aria-label="Технология строительства">
        <button
          v-for="c in categories"
          :key="c.id"
          type="button"
          class="pg__filter"
          :aria-pressed="technology === c.id"
          @click="select(c.id)"
        >
          {{ c.id === 'all' ? c.label : c.short }}<sup class="pg__count">{{ c.count }}</sup>
        </button>
      </div>

      <p class="doma-sr-only" aria-live="polite">{{ resultsAnnouncement(visible.length, filtered.length) }}</p>

      <Transition name="pg-swap" mode="out-in">
        <div v-if="isEmpty" key="empty" class="pg__empty">
          <p class="pg__empty-title">{{ emptyTitle }}</p>
          <p class="pg__empty-text">{{ PROJECTS_COPY.empty.text }}</p>
          <div class="pg__empty-actions">
            <button v-if="technology !== 'all' && total > 0" type="button" class="pg__btn" @click="select('all')">
              {{ PROJECTS_COPY.empty.reset }}
            </button>
            <a class="pg__link" :href="PROJECTS_COPY.consult.href">{{ PROJECTS_COPY.consult.label }}</a>
          </div>
        </div>

        <ul v-else :key="technology" class="pg__grid" :data-count="Math.min(visible.length, 6)">
          <li v-for="(p, i) in visible" :key="p.id" class="pg__item">
            <article class="pg__card">
              <div class="pg__media">
                <ProjectPicture
                  class="pg__picture"
                  :image="p.coverImage"
                  :sizes="i === 0 ? SIZES_LEAD : SIZES_TILE"
                  fit="contain"
                  decorative
                />
                <span class="pg__index" aria-hidden="true">{{ pad2(i + 1) }}</span>
              </div>
              <div class="pg__body">
                <h3 class="pg__name">
                  <NuxtLink class="pg__stretch" :to="projectHref(p)">{{ p.title }}</NuxtLink>
                </h3>
                <p class="pg__meta">
                  <span>{{ technologyShort(p) }}</span>
                  <span>{{ formatArea(p) }}</span>
                  <span>{{ formatFloors(p) }}</span>
                </p>
                <p v-if="hasPrice(p)" class="pg__price">{{ formatPrice(p) }}</p>
                <span class="pg__arrow" aria-hidden="true">→</span>
              </div>
            </article>
          </li>
        </ul>
      </Transition>

      <footer class="pg__foot">
        <p class="pg__shown">
          <template v-if="!isEmpty">Показано {{ visible.length }} из {{ filtered.length }}</template>
        </p>
        <NuxtLink class="pg__catalog" :to="catalogHref">
          {{ PROJECTS_COPY.catalog }}
          <span v-if="remaining > 0" class="pg__more">+{{ remaining }}</span>
          <span aria-hidden="true">→</span>
        </NuxtLink>
      </footer>
    </div>
  </section>
</template>

<style scoped>
.pg {
  --bg: #f5f3ee;
  --ink: #242824;
  --muted: rgb(36 40 36 / 0.58);
  --rule: rgb(36 40 36 / 0.16);
  --mat: #ebe8e1;
  --gutter: clamp(1rem, 0.5rem + 2.2vw, 3.5rem);

  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.pg__inner {
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-xl) var(--gutter);
}

/* ===== Заголовок ===== */
.pg__head {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  column-gap: var(--doma-space-sm);
  align-items: end;
  padding-block-end: var(--doma-space-md);
  border-block-end: 1px solid var(--rule);
}

.pg__kicker {
  grid-column: 1 / -1;
  margin: 0 0 var(--doma-space-sm);
  color: var(--muted);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.pg__title {
  grid-column: 1 / span 3;
  margin: 0;
  font-size: var(--doma-fs-2xl);
  font-weight: 700;
  line-height: 0.95;
  letter-spacing: -0.045em;
}

.pg__lead {
  grid-column: 4 / span 2;
  margin: 0;
  max-inline-size: 30ch;
  color: var(--muted);
  font-size: var(--doma-fs-sm);
  line-height: 1.5;
}

.pg__total {
  grid-column: 6;
  justify-self: end;
  margin: 0;
  font-size: var(--doma-fs-2xl);
  font-weight: 200;
  line-height: 0.8;
  letter-spacing: -0.06em;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 767px) {
  .pg__title,
  .pg__lead {
    grid-column: 1 / -1;
  }

  .pg__lead {
    margin-block-start: var(--doma-space-sm);
  }

  .pg__total {
    display: none;
  }
}

/* ===== Фильтр ===== */
.pg__filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem clamp(1rem, 0.5rem + 2vw, 2.5rem);
  padding-block: var(--doma-space-sm) var(--doma-space-md);
}

.pg__filter {
  position: relative;
  min-block-size: 2.75rem;
  padding: 0;
  border: 0;
  background: none;
  color: var(--muted);
  font: inherit;
  font-size: var(--doma-fs-md);
  font-weight: 500;
  cursor: pointer;
  transition: color 0.25s;
}

.pg__filter::after {
  content: '';
  position: absolute;
  inset-inline: 0;
  inset-block-end: 0.35rem;
  block-size: 1px;
  background: currentColor;
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.4s var(--doma-ease-out);
}

.pg__filter:hover,
.pg__filter[aria-pressed='true'] {
  color: var(--ink);
}

.pg__filter[aria-pressed='true']::after {
  transform: scaleX(1);
}

.pg__count {
  margin-inline-start: 0.2em;
  font-size: 0.6em;
  font-variant-numeric: tabular-nums;
}

/* ===== Сетка ===== */
.pg__grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: var(--doma-space-sm);
  margin: 0;
  padding: 0;
  list-style: none;
}

.pg__item {
  grid-column: span 2;
  display: flex;
}

/* Главный кадр: 4 колонки × 2 ряда */
.pg__grid[data-count='3'] .pg__item:first-child,
.pg__grid[data-count='4'] .pg__item:first-child,
.pg__grid[data-count='5'] .pg__item:first-child,
.pg__grid[data-count='6'] .pg__item:first-child {
  grid-column: span 4;
  grid-row: span 2;
}

.pg__grid[data-count='1'] .pg__item {
  grid-column: 2 / span 4;
}

.pg__grid[data-count='2'] .pg__item,
.pg__grid[data-count='5'] .pg__item:nth-child(n + 4) {
  grid-column: span 3;
}

.pg__grid[data-count='4'] .pg__item:nth-child(4) {
  grid-column: 1 / -1;
}

@media (max-width: 1023px) {
  .pg__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .pg__grid .pg__item,
  .pg__grid[data-count] .pg__item:first-child,
  .pg__grid[data-count] .pg__item:nth-child(n) {
    grid-column: span 1;
    grid-row: auto;
  }

  .pg__grid[data-count] .pg__item:first-child,
  .pg__grid[data-count='1'] .pg__item {
    grid-column: 1 / -1;
  }

  /* нечётное число плиток после главной — последняя на всю ширину */
  .pg__grid[data-count='2'] .pg__item:last-child,
  .pg__grid[data-count='4'] .pg__item:last-child,
  .pg__grid[data-count='6'] .pg__item:last-child {
    grid-column: 1 / -1;
  }
}

@media (max-width: 639px) {
  .pg__grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .pg__grid[data-count] .pg__item:nth-child(n) {
    grid-column: 1;
  }
}

/* ===== Карточка ===== */
.pg__card {
  position: relative;
  display: flex;
  flex-direction: column;
  inline-size: 100%;
}

.pg__media {
  position: relative;
  flex: 1;
  min-block-size: 0;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  background: var(--mat);
}

.pg__grid[data-count='3'] .pg__item:first-child .pg__media,
.pg__grid[data-count='4'] .pg__item:first-child .pg__media,
.pg__grid[data-count='5'] .pg__item:first-child .pg__media,
.pg__grid[data-count='6'] .pg__item:first-child .pg__media {
  aspect-ratio: auto;
}

.pg__grid[data-count='4'] .pg__item:nth-child(4) .pg__media {
  aspect-ratio: 21 / 8;
}

@media (max-width: 1023px) {
  .pg__grid[data-count] .pg__item .pg__media {
    aspect-ratio: 4 / 3;
  }

  .pg__grid[data-count] .pg__item:first-child .pg__media {
    aspect-ratio: 16 / 10;
  }
}

.pg__picture {
  position: absolute;
  inset: 6%;
  transition: transform 0.9s var(--doma-ease-out);
}

.pg__index {
  position: absolute;
  inset-block-start: 0.875rem;
  inset-inline-start: 1rem;
  color: var(--muted);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.08em;
  font-variant-numeric: tabular-nums;
}

.pg__body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  column-gap: 1rem;
  padding-block: 0.875rem 0.25rem;
}

.pg__name {
  margin: 0;
  font-size: var(--doma-fs-lg);
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: -0.03em;
}

.pg__stretch {
  color: inherit;
  text-decoration: none;
}

/* вся карточка — одна ссылка (позиционируется от .pg__card) */
.pg__stretch::after {
  content: '';
  position: absolute;
  inset: 0;
}

.pg__meta {
  grid-column: 1;
  display: flex;
  flex-wrap: wrap;
  gap: 0 0.9rem;
  margin: 0.35rem 0 0;
  color: var(--muted);
  font-size: var(--doma-fs-sm);
}

.pg__price {
  grid-column: 1;
  margin: 0.35rem 0 0;
  font-size: var(--doma-fs-sm);
  font-weight: 600;
}

.pg__arrow {
  grid-column: 2;
  grid-row: 1 / span 2;
  align-self: start;
  font-size: var(--doma-fs-lg);
  transform: translateX(-0.5rem);
  opacity: 0;
  transition: transform 0.4s var(--doma-ease-out), opacity 0.3s;
}

@media (hover: hover) {
  .pg__card:hover .pg__picture {
    transform: scale(1.035);
  }

  .pg__card:hover .pg__arrow {
    transform: none;
    opacity: 1;
  }
}

.pg__card:focus-within .pg__arrow {
  transform: none;
  opacity: 1;
}

.pg__stretch:focus-visible {
  outline: none;
}

.pg__card:has(.pg__stretch:focus-visible) {
  outline: 2px solid var(--ink);
  outline-offset: 4px;
}

/* ===== Пусто ===== */
.pg__empty {
  display: grid;
  justify-items: start;
  gap: 0.75rem;
  padding: var(--doma-space-lg) var(--doma-space-md);
  background: var(--mat);
}

.pg__empty-title {
  margin: 0;
  font-size: var(--doma-fs-lg);
  font-weight: 600;
  letter-spacing: -0.02em;
}

.pg__empty-text {
  margin: 0;
  max-inline-size: 46ch;
  color: var(--muted);
}

.pg__empty-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1.25rem;
  margin-block-start: 0.5rem;
}

.pg__btn {
  min-block-size: 2.75rem;
  padding-inline: 1.25rem;
  border: 1px solid var(--ink);
  background: var(--ink);
  color: var(--bg);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.pg__link {
  color: inherit;
  font-weight: 600;
  text-underline-offset: 0.3em;
}

/* ===== Подвал ===== */
.pg__foot {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  margin-block-start: var(--doma-space-md);
  padding-block-start: var(--doma-space-sm);
  border-block-start: 1px solid var(--rule);
}

.pg__shown {
  margin: 0;
  color: var(--muted);
  font-size: var(--doma-fs-sm);
}

.pg__catalog {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  min-block-size: 3rem;
  padding-inline: 1.5rem;
  border: 1px solid var(--ink);
  color: inherit;
  font-weight: 600;
  text-decoration: none;
  transition: background-color 0.3s, color 0.3s;
}

.pg__catalog:hover {
  background: var(--ink);
  color: var(--bg);
}

.pg__more {
  font-size: var(--doma-fs-xs);
  font-variant-numeric: tabular-nums;
  opacity: 0.6;
}

.pg__filter:focus-visible,
.pg__btn:focus-visible,
.pg__link:focus-visible,
.pg__catalog:focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: 4px;
}

/* ===== Смена фильтра ===== */
.pg-swap-enter-active,
.pg-swap-leave-active {
  transition: opacity 0.3s, transform 0.45s var(--doma-ease-out);
}

.pg-swap-enter-from {
  opacity: 0;
  transform: translateY(12px);
}

.pg-swap-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .pg-swap-enter-active,
  .pg-swap-leave-active,
  .pg__picture,
  .pg__arrow,
  .pg__filter::after {
    transition: none;
  }
}
</style>
