<script setup lang="ts">
/**
 * Состояния секции: загрузка, ошибка, нет домов вообще, нет по фильтрам.
 * Резервирует место под список — без скачка при появлении данных.
 */
import type { CompletedHousesState } from '~/composables/completed-houses/useCompletedHouses'
import { COMPLETED_HOUSES_COPY } from '~/data/completed-houses'

const COPY = COMPLETED_HOUSES_COPY.states
withDefaults(defineProps<{ state: CompletedHousesState; tone?: 'light' | 'dark' }>(), { tone: 'light' })
const emit = defineEmits<{ retry: []; reset: [] }>()
</script>

<template>
  <div v-if="state !== 'ready'" class="chst" :class="[`chst--${tone}`, `is-${state}`]" :role="state === 'error' ? 'alert' : 'status'">
    <template v-if="state === 'loading'">
      <span class="chst__spinner" aria-hidden="true" />
      <p class="chst__title">{{ COPY.loading }}</p>
    </template>
    <template v-else-if="state === 'error'">
      <p class="chst__title">{{ COPY.error }}</p>
      <button type="button" class="chst__btn" @click="emit('retry')">{{ COPY.retry }}</button>
    </template>
    <template v-else-if="state === 'empty'">
      <p class="chst__title">{{ COPY.emptyAll }}</p>
      <p class="chst__text">{{ COPY.emptyAllText }}</p>
    </template>
    <template v-else>
      <p class="chst__title">{{ COPY.emptyFiltered }}</p>
      <button type="button" class="chst__btn" @click="emit('reset')">{{ COPY.reset }}</button>
    </template>
  </div>
</template>

<style scoped>
.chst {
  --chst-muted: rgb(36 40 36 / 0.6);
  --chst-line: rgb(36 40 36 / 0.2);

  display: grid;
  justify-items: start;
  align-content: center;
  gap: 0.75rem;
  min-block-size: 10rem;
  padding: var(--doma-space-md) 0;
}

.chst--dark {
  --chst-muted: rgb(245 243 238 / 0.64);
  --chst-line: rgb(245 243 238 / 0.24);
}

.chst__title {
  margin: 0;
  font-size: var(--doma-fs-md);
  font-weight: 700;
}

.chst__text {
  margin: 0;
  max-inline-size: 34rem;
  color: var(--chst-muted);
  font-size: var(--doma-fs-sm);
  line-height: 1.5;
}

.chst__btn {
  min-block-size: 44px;
  padding: 0 1.1rem;
  border: 1px solid var(--chst-line);
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font: 600 var(--doma-fs-sm) / 1 inherit;
  cursor: pointer;
}

.chst__btn:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}

.chst__spinner {
  inline-size: 1.5rem;
  block-size: 1.5rem;
  border: 2px solid var(--chst-line);
  border-block-start-color: currentColor;
  border-radius: 50%;
  animation: chst-spin 0.9s linear infinite;
}

@keyframes chst-spin {
  to { rotate: 1turn; }
}

@media (prefers-reduced-motion: reduce) {
  .chst__spinner {
    animation: none;
  }
}
</style>
