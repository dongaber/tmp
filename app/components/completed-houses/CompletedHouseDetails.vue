<script setup lang="ts">
/**
 * Карточка объекта: местоположение (с пометкой о точности), заголовок,
 * характеристики, описание, проект каталога, запись на просмотр, отзывы.
 * Галерея — опционально (некоторые варианты ставят её отдельно).
 * Кнопка записи есть только у домов, владельцы которых согласны на показ.
 */
import { computed } from 'vue'
import type { CompletedHouse } from '#shared/types/completed-house'
import { COMPLETED_HOUSES_COPY as COPY } from '~/data/completed-houses'
import {
  formatHouseArea,
  formatHouseBedrooms,
  formatHouseFloors,
  projectOf,
  technologyLabelOf,
} from '~/composables/completed-houses/useCompletedHouses'
import CompletedHouseGallery from '~/components/completed-houses/CompletedHouseGallery.vue'
import CompletedHouseReview from '~/components/completed-houses/CompletedHouseReview.vue'

const props = withDefaults(
  defineProps<{
    house: CompletedHouse
    tone?: 'light' | 'dark'
    gallery?: boolean
    gallerySizes?: string
    /** Уровень заголовка в структуре страницы. */
    level?: 2 | 3 | 4
    titleId?: string
    reviews?: 'all' | 'first' | 'none'
    /** Отзыв крупно (вариант Living). */
    reviewSize?: 'sm' | 'lg'
  }>(),
  { tone: 'light', gallery: true, gallerySizes: '(max-width: 899px) 100vw, 40vw', level: 3, reviews: 'all', reviewSize: 'sm' },
)
const emit = defineEmits<{ visit: [house: CompletedHouse] }>()

const project = computed(() => projectOf(props.house))
const shownReviews = computed(() =>
  props.reviews === 'none' ? [] : props.reviews === 'first' ? props.house.reviews.slice(0, 1) : props.house.reviews,
)
const specs = computed(() => {
  const h = props.house
  return [
    { k: COPY.details.technology, v: technologyLabelOf(h) },
    { k: COPY.details.area, v: formatHouseArea(h) },
    { k: COPY.details.floors, v: formatHouseFloors(h) },
    h.bedrooms ? { k: COPY.details.bedrooms, v: formatHouseBedrooms(h.bedrooms) } : null,
    h.completionYear ? { k: COPY.details.year, v: String(h.completionYear) } : null,
  ].filter(Boolean) as { k: string; v: string }[]
})
</script>

<template>
  <article class="chd" :class="`chd--${tone}`" :aria-labelledby="titleId">
    <CompletedHouseGallery
      v-if="gallery"
      :key="house.id"
      class="chd__gallery"
      :images="house.gallery.length ? house.gallery : [house.coverImage]"
      :label="`Фото: ${house.title}`"
      :sizes="gallerySizes"
      :tone="tone"
    />

    <div class="chd__body">
      <p class="chd__where">
        <span>{{ house.publicLocationLabel }}</span>
        <span class="chd__precision">{{ COPY.precision[house.locationPrecision] }}</span>
      </p>

      <component :is="`h${level}`" :id="titleId" class="chd__title">{{ house.title }}</component>

      <dl class="chd__specs">
        <div v-for="s in specs" :key="s.k" class="chd__spec">
          <dt>{{ s.k }}</dt>
          <dd>{{ s.v }}</dd>
        </div>
      </dl>

      <p class="chd__desc">{{ house.description }}</p>

      <p v-if="project" class="chd__project">
        {{ COPY.details.project }}
        <a :href="project.href">«{{ project.title }}»</a>
      </p>

      <div class="chd__visit">
        <template v-if="house.visitAvailable">
          <button type="button" class="chd__cta" @click="emit('visit', house)">{{ COPY.visit.cta }}</button>
          <p class="chd__privacy">{{ COPY.privacy }}</p>
        </template>
        <p v-else class="chd__privacy">{{ COPY.visit.unavailable }}</p>
      </div>

      <section v-if="shownReviews.length" class="chd__reviews" :aria-label="COPY.details.reviews">
        <p class="chd__label">{{ COPY.details.reviews }}</p>
        <CompletedHouseReview v-for="r in shownReviews" :key="r.id" :review="r" :tone="tone" :size="reviewSize" />
      </section>
    </div>
  </article>
</template>

<style scoped>
.chd {
  --chd-fg: #242824;
  --chd-muted: rgb(36 40 36 / 0.6);
  --chd-line: rgb(36 40 36 / 0.14);
  --chd-cta-bg: #242824;
  --chd-cta-fg: #f5f3ee;

  display: grid;
  gap: var(--doma-space-md);
  min-inline-size: 0;
  color: var(--chd-fg);
}

.chd--dark {
  --chd-fg: #f5f3ee;
  --chd-muted: rgb(245 243 238 / 0.64);
  --chd-line: rgb(245 243 238 / 0.18);
  --chd-cta-bg: #f5f3ee;
  --chd-cta-fg: #1d221b;
}

.chd__gallery {
  border-radius: var(--chd-radius, 4px);
}

.chd__body {
  display: grid;
  gap: 1rem;
  min-inline-size: 0;
}

.chd__where {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 0.75rem;
  margin: 0;
  font-size: var(--doma-fs-sm);
  font-weight: 600;
}

.chd__precision {
  color: var(--chd-muted);
  font-weight: 500;
}

.chd__title {
  margin: 0;
  font-size: var(--doma-fs-lg);
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.03em;
  overflow-wrap: anywhere;
}

.chd__specs {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr));
  gap: 0;
  margin: 0;
  border-block-start: 1px solid var(--chd-line);
}

.chd__spec {
  display: grid;
  gap: 0.2rem;
  padding: 0.7rem 0.75rem 0.7rem 0;
  border-block-end: 1px solid var(--chd-line);
}

.chd__spec dt {
  color: var(--chd-muted);
  font-size: var(--doma-fs-xs);
}

.chd__spec dd {
  margin: 0;
  font-size: var(--doma-fs-sm);
  font-weight: 600;
}

.chd__desc,
.chd__project {
  margin: 0;
  font-size: var(--doma-fs-sm);
  line-height: 1.55;
}

.chd__project a {
  color: inherit;
  font-weight: 700;
  text-underline-offset: 0.2em;
}

.chd__visit {
  display: grid;
  gap: 0.5rem;
  justify-items: start;
}

.chd__cta {
  min-block-size: 48px;
  padding: 0 1.4rem;
  border: 0;
  border-radius: var(--chd-cta-radius, 999px);
  background: var(--chd-cta-bg);
  color: var(--chd-cta-fg);
  font: 700 var(--doma-fs-sm) / 1 inherit;
  cursor: pointer;
  transition: opacity 0.2s ease;
}

.chd__cta:hover {
  opacity: 0.86;
}

.chd__cta:focus-visible {
  outline: 2px solid var(--chd-fg);
  outline-offset: 3px;
}

.chd__privacy {
  margin: 0;
  color: var(--chd-muted);
  font-size: var(--doma-fs-xs);
  line-height: 1.45;
}

.chd__reviews {
  display: grid;
  gap: 1.25rem;
  padding-block-start: 1rem;
  border-block-start: 1px solid var(--chd-line);
}

.chd__label {
  margin: 0;
  color: var(--chd-muted);
  font-size: var(--doma-fs-xs);
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
</style>
