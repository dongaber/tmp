<script setup lang="ts">
/**
 * Living — тёплая скандинавская подборка в палитре HeroLiving.
 * Слева закреплённое вступление с фильтром-«таблетками», справа две колонки
 * мягких карточек со сдвигом, как фотографии на столе. Акцент на жизни
 * в доме: спальни, санузлы, описание — с простыми пиктограммами.
 */
import { useId } from 'vue'
import type { HouseProject } from '~/types/project'
import { PROJECTS_COPY, PROJECTS_HOME_LIMIT } from '~/data/projects'
import { projectHref, useProjectCatalog } from '~/composables/projects/useProjectCatalog'
import {
  formatArea,
  formatBathrooms,
  formatBedrooms,
  formatPrice,
  formatProjectsCount,
  hasPrice,
  resultsAnnouncement,
  technologyShort,
} from '~/composables/projects/format'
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

const SIZES = '(max-width: 639px) 92vw, (max-width: 1023px) 46vw, 30vw'
</script>

<template>
  <section class="pl" :aria-labelledby="titleId">
    <div class="pl__inner">
      <header class="pl__intro">
        <div class="pl__intro-sticky">
          <p class="pl__kicker">{{ PROJECTS_COPY.kicker }}</p>
          <h2 :id="titleId" class="pl__title">Найдите дом для своей истории</h2>
          <p class="pl__lead">
            Светлые комнаты, тёплые материалы и место для всей семьи. Выберите технологию — покажем подходящие дома.
          </p>

          <div class="pl__filters" role="group" aria-label="Технология строительства">
            <button
              v-for="c in categories"
              :key="c.id"
              type="button"
              class="pl__pill"
              :aria-pressed="technology === c.id"
              @click="select(c.id)"
            >
              <span>{{ c.id === 'all' ? c.label : c.short }}</span>
              <span class="pl__pill-count">{{ c.count }}</span>
            </button>
          </div>

          <NuxtLink class="pl__catalog" :to="catalogHref">
            {{ PROJECTS_COPY.catalog }}
            <template v-if="remaining > 0">· ещё {{ remaining }}</template>
            <span class="pl__catalog-arrow" aria-hidden="true">→</span>
          </NuxtLink>
        </div>
      </header>

      <div class="pl__content">
        <p class="doma-sr-only" aria-live="polite">{{ resultsAnnouncement(visible.length, filtered.length) }}</p>

        <Transition name="pl-swap" mode="out-in">
          <div v-if="isEmpty" key="empty" class="pl__empty">
            <svg class="pl__empty-icon" viewBox="0 0 48 48" aria-hidden="true">
              <path d="M8 22 24 9l16 13v17H8z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" />
              <path d="M20 39V28h8v11" fill="none" stroke="currentColor" stroke-width="1.6" />
            </svg>
            <p class="pl__empty-title">{{ emptyTitle }}</p>
            <p class="pl__empty-text">{{ PROJECTS_COPY.empty.text }}</p>
            <div class="pl__empty-actions">
              <button v-if="technology !== 'all' && total > 0" type="button" class="pl__btn" @click="select('all')">
                {{ PROJECTS_COPY.empty.reset }}
              </button>
              <a class="pl__btn pl__btn--ghost" :href="PROJECTS_COPY.consult.href">{{ PROJECTS_COPY.consult.label }}</a>
            </div>
          </div>

          <ul v-else :key="technology" class="pl__grid" :class="{ 'is-single': visible.length === 1 }">
            <li v-for="p in visible" :key="p.id" class="pl__item">
              <article class="pl__card">
                <div class="pl__photo">
                  <ProjectPicture class="pl__picture" :image="p.coverImage" :sizes="SIZES" fit="contain" decorative />
                  <span class="pl__chip">{{ technologyShort(p) }}</span>
                </div>
                <div class="pl__body">
                  <h3 class="pl__name">
                    <NuxtLink class="pl__stretch" :to="projectHref(p)">{{ p.title }}</NuxtLink>
                  </h3>
                  <ul class="pl__facts">
                    <li>
                      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3h14v14H3zM3 10h7V3" /></svg>
                      {{ formatArea(p) }}
                    </li>
                    <li>
                      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 15V6m0 5h16v4M6 11V8h5v3" /></svg>
                      {{ formatBedrooms(p) }}
                    </li>
                    <li>
                      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h14v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM5 10V5a2 2 0 0 1 4 0" /></svg>
                      {{ formatBathrooms(p) }}
                    </li>
                  </ul>
                  <p class="pl__desc">{{ p.description }}</p>
                  <p v-if="hasPrice(p)" class="pl__price">{{ formatPrice(p) }}</p>
                  <span class="pl__more" aria-hidden="true">Посмотреть дом <span class="pl__more-dot">→</span></span>
                </div>
              </article>
            </li>
          </ul>
        </Transition>

        <aside class="pl__invite" aria-label="Подбор проекта">
          <p class="pl__invite-title">Не нашли свой дом?</p>
          <p class="pl__invite-text">
            Всего в каталоге {{ formatProjectsCount(total) }}. Подберём подходящий или спроектируем дом под ваш участок.
          </p>
          <a class="pl__btn" :href="PROJECTS_COPY.consult.href">{{ PROJECTS_COPY.consult.label }}</a>
        </aside>
      </div>
    </div>
  </section>
</template>

<style scoped>
.pl {
  --bg: #f2efe8;
  --ink: #30382d;
  --muted: rgb(48 56 45 / 0.64);
  --rule: rgb(48 56 45 / 0.16);
  --wood: #e6dccb;
  --card: #fbf9f4;
  --leaf: #5d6b4f;
  --radius: clamp(18px, 1rem + 0.6vw, 32px);
  --gutter: clamp(1rem, 0.4rem + 2.6vw, 3.75rem);

  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
}

.pl__inner {
  display: grid;
  grid-template-columns: minmax(0, 4fr) minmax(0, 8fr);
  gap: var(--doma-space-lg);
  max-inline-size: var(--doma-max-width);
  margin-inline: auto;
  padding: var(--doma-space-xl) var(--gutter);
}

@media (max-width: 1023px) {
  .pl__inner {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--doma-space-md);
  }
}

/* ===== Вступление ===== */
.pl__intro-sticky {
  position: sticky;
  inset-block-start: var(--doma-space-md);
  display: grid;
  justify-items: start;
  gap: var(--doma-space-sm);
}

@media (max-width: 1023px) {
  .pl__intro-sticky {
    position: static;
  }
}

.pl__kicker {
  margin: 0;
  color: var(--leaf);
  font-size: var(--doma-fs-sm);
  font-weight: 600;
}

.pl__title {
  margin: 0;
  font-size: var(--doma-fs-xl);
  font-weight: 500;
  line-height: 1.02;
  letter-spacing: -0.035em;
  text-wrap: balance;
}

.pl__lead {
  margin: 0;
  max-inline-size: 38ch;
  color: var(--muted);
  font-size: var(--doma-fs-md);
  line-height: 1.55;
}

.pl__filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-block-start: 0.5rem;
}

.pl__pill {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  min-block-size: 2.75rem;
  padding: 0 0.5rem 0 1.1rem;
  border: 1px solid var(--rule);
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: var(--doma-fs-sm);
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.3s, color 0.3s, border-color 0.3s;
}

.pl__pill:hover {
  border-color: var(--ink);
}

.pl__pill[aria-pressed='true'] {
  border-color: var(--ink);
  background: var(--ink);
  color: var(--bg);
}

.pl__pill-count {
  display: inline-grid;
  place-items: center;
  min-inline-size: 1.9rem;
  block-size: 1.9rem;
  border-radius: 999px;
  background: var(--wood);
  color: var(--ink);
  font-size: var(--doma-fs-xs);
  font-variant-numeric: tabular-nums;
}

.pl__catalog {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  min-block-size: 2.75rem;
  margin-block-start: var(--doma-space-xs);
  color: inherit;
  font-weight: 600;
  text-decoration: underline;
  text-decoration-color: var(--rule);
  text-underline-offset: 0.35em;
}

.pl__catalog:hover {
  text-decoration-color: currentColor;
}

/* ===== Карточки ===== */
.pl__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--doma-space-md) var(--doma-space-sm);
  margin: 0;
  padding: 0;
  list-style: none;
}

/* правая колонка опущена — подборка как фотографии, разложенные на столе */
.pl__item:nth-child(even) {
  transform: translateY(clamp(2rem, 1rem + 4vw, 6rem));
}

.pl__grid:has(.pl__item:nth-child(even)) {
  padding-block-end: clamp(2rem, 1rem + 4vw, 6rem);
}

.pl__grid.is-single {
  grid-template-columns: minmax(0, 1fr);
  max-inline-size: 40rem;
}

@media (max-width: 639px) {
  .pl__grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .pl__item:nth-child(even) {
    transform: none;
  }

  .pl__grid:has(.pl__item:nth-child(even)) {
    padding-block-end: 0;
  }
}

.pl__card {
  position: relative;
  display: grid;
  gap: 1rem;
}

.pl__photo {
  position: relative;
  aspect-ratio: 5 / 4;
  overflow: hidden;
  border-radius: var(--radius);
  background: radial-gradient(120% 80% at 50% 100%, #d9ccb5 0%, var(--wood) 55%, #efe8db 100%);
}

.pl__picture {
  position: absolute;
  inset: 8% 4% 2%;
  transition: transform 1s var(--doma-ease-out);
}

.pl__chip {
  position: absolute;
  inset-block-start: 1rem;
  inset-inline-start: 1rem;
  padding: 0.4rem 0.8rem;
  border-radius: 999px;
  background: var(--card);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
}

.pl__body {
  display: grid;
  gap: 0.6rem;
  padding-inline: 0.25rem;
}

.pl__name {
  margin: 0;
  font-size: var(--doma-fs-lg);
  font-weight: 600;
  letter-spacing: -0.02em;
}

.pl__stretch {
  color: inherit;
  text-decoration: none;
}

.pl__stretch::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: var(--radius);
}

.pl__facts {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem 1rem;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: var(--doma-fs-sm);
}

.pl__facts li {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}

.pl__facts svg {
  inline-size: 1.1em;
  block-size: 1.1em;
  fill: none;
  stroke: var(--leaf);
  stroke-width: 1.4;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.pl__desc {
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  color: var(--muted);
  font-size: var(--doma-fs-sm);
  line-height: 1.55;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.pl__price {
  margin: 0;
  font-weight: 600;
}

.pl__more {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  font-size: var(--doma-fs-sm);
  font-weight: 600;
}

.pl__more-dot {
  display: inline-grid;
  place-items: center;
  inline-size: 2rem;
  block-size: 2rem;
  border-radius: 999px;
  background: var(--wood);
  transition: background-color 0.3s, color 0.3s, transform 0.4s var(--doma-ease-out);
}

@media (hover: hover) {
  .pl__card:hover .pl__picture {
    transform: scale(1.04);
  }

  .pl__card:hover .pl__more-dot {
    background: var(--ink);
    color: var(--bg);
    transform: translateX(0.25rem);
  }
}

.pl__stretch:focus-visible {
  outline: none;
}

.pl__card:has(.pl__stretch:focus-visible) {
  outline: 2px solid var(--ink);
  outline-offset: 6px;
  border-radius: var(--radius);
}

/* ===== Пусто и приглашение ===== */
.pl__empty,
.pl__invite {
  display: grid;
  justify-items: start;
  gap: 0.75rem;
  padding: var(--doma-space-md);
  border-radius: var(--radius);
  background: var(--card);
}

.pl__empty-icon {
  inline-size: 3rem;
  color: var(--leaf);
}

.pl__empty-title,
.pl__invite-title {
  margin: 0;
  font-size: var(--doma-fs-lg);
  font-weight: 600;
  letter-spacing: -0.02em;
}

.pl__empty-text,
.pl__invite-text {
  margin: 0;
  max-inline-size: 46ch;
  color: var(--muted);
  line-height: 1.55;
}

.pl__empty-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.pl__invite {
  margin-block-start: var(--doma-space-lg);
  background: var(--wood);
}

.pl__btn {
  display: inline-flex;
  align-items: center;
  min-block-size: 3rem;
  padding-inline: 1.5rem;
  border: 1px solid var(--ink);
  border-radius: 999px;
  background: var(--ink);
  color: var(--bg);
  font: inherit;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
}

.pl__btn--ghost {
  background: transparent;
  color: var(--ink);
}

.pl__pill:focus-visible,
.pl__catalog:focus-visible,
.pl__btn:focus-visible {
  outline: 2px solid var(--ink);
  outline-offset: 3px;
}

.pl-swap-enter-active,
.pl-swap-leave-active {
  transition: opacity 0.35s, transform 0.5s var(--doma-ease-out);
}

.pl-swap-enter-from {
  opacity: 0;
  transform: translateY(16px);
}

.pl-swap-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .pl-swap-enter-active,
  .pl-swap-leave-active,
  .pl__picture,
  .pl__more-dot,
  .pl__pill {
    transition: none;
  }
}
</style>
