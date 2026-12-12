<script setup lang="ts">
/**
 * Отзыв владельцев. Приходит с сервера уже отфильтрованным по согласию
 * (фото и видео — только при отдельном согласии на медиа).
 */
import { computed } from 'vue'
import type { CompletedHouseReview } from '#shared/types/completed-house'
import ProjectPicture from '~/components/projects/ProjectPicture.vue'

const props = withDefaults(defineProps<{ review: CompletedHouseReview; tone?: 'light' | 'dark'; size?: 'sm' | 'lg' }>(), {
  tone: 'light',
  size: 'sm',
})

const date = computed(() =>
  props.review.date
    ? new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' }).format(new Date(props.review.date))
    : '',
)
const rating = computed(() => (props.review.rating ? Math.max(1, Math.min(5, Math.round(props.review.rating))) : 0))
</script>

<template>
  <figure class="chr" :class="[`chr--${tone}`, `chr--${size}`]">
    <ProjectPicture v-if="review.photo" class="chr__photo" :image="review.photo" sizes="96px" />
    <blockquote class="chr__text">
      <p>{{ review.text }}</p>
    </blockquote>
    <figcaption class="chr__meta">
      <span class="chr__author">{{ review.authorDisplayName }}</span>
      <time v-if="review.date" class="chr__date" :datetime="review.date">{{ date }}</time>
      <span v-if="rating" class="chr__rating">
        <span aria-hidden="true">{{ '★'.repeat(rating) }}{{ '☆'.repeat(5 - rating) }}</span>
        <span class="doma-sr-only">Оценка {{ rating }} из 5</span>
      </span>
      <a v-if="review.videoUrl" class="chr__video" :href="review.videoUrl" target="_blank" rel="noopener noreferrer">
        Видеоотзыв<span class="doma-sr-only"> (откроется в новой вкладке)</span>
      </a>
    </figcaption>
  </figure>
</template>

<style scoped>
.chr {
  --chr-muted: rgb(36 40 36 / 0.6);
  --chr-accent: #6e5a3f;

  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.75rem;
  margin: 0;
}

.chr--dark {
  --chr-muted: rgb(245 243 238 / 0.62);
  --chr-accent: #c9a77c;
}

.chr__photo {
  inline-size: 3.5rem;
  block-size: 3.5rem;
  overflow: hidden;
  border-radius: 50%;
}

.chr__text {
  margin: 0;
}

.chr__text p {
  margin: 0;
  font-size: var(--doma-fs-md);
  line-height: 1.45;
}

.chr--lg .chr__text p {
  font-size: var(--doma-fs-lg);
  font-weight: 500;
  line-height: 1.3;
  letter-spacing: -0.015em;
}

.chr__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.35rem 0.9rem;
  color: var(--chr-muted);
  font-size: var(--doma-fs-sm);
}

.chr__author {
  color: inherit;
  font-weight: 700;
}

.chr__rating {
  color: var(--chr-accent);
  letter-spacing: 0.08em;
}

.chr__video {
  color: inherit;
  text-underline-offset: 0.2em;
}
</style>
