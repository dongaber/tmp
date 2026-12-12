<script setup lang="ts">
/**
 * Юридические пояснения внизу секции. Ничего не рендерит, пока у
 * преимуществ нет disclaimer. Оформление задаёт вариант через class.
 */
import type { AdvantageFootnote } from '~/types/advantage'
import { ADVANTAGES_COPY } from '~/data/advantages'

defineProps<{ notes: AdvantageFootnote[] }>()
</script>

<template>
  <aside v-if="notes.length" class="an" :aria-label="ADVANTAGES_COPY.notesLabel">
    <ol class="an__list">
      <li v-for="n in notes" :id="n.id" :key="n.id" class="an__item">
        <span class="an__mark" aria-hidden="true">{{ n.note }}</span>
        <span>{{ n.text }}</span>
      </li>
    </ol>
  </aside>
</template>

<style scoped>
.an__list {
  display: grid;
  gap: 0.4em;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: var(--doma-fs-xs);
  line-height: 1.5;
  opacity: 0.72;
}

.an__item {
  display: grid;
  grid-template-columns: 1.5em 1fr;
  max-inline-size: 90ch;
  scroll-margin-block: 30vh;
}

.an__item:target {
  opacity: 1;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.3em;
}

.an__mark {
  font-variant-numeric: tabular-nums;
}
</style>
