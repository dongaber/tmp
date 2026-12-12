<script setup lang="ts">
/** Маркер сноски у заголовка: ссылка на пояснение внизу секции. */
import type { AdvantageView } from '~/types/advantage'

defineProps<{ item: AdvantageView; href?: string; refId?: string }>()
</script>

<template>
  <sup v-if="item.note && href" class="anr"><a :id="refId" :href="`#${href}`" :aria-label="`Пояснение ${item.note}`">{{ item.note }}</a></sup>
</template>

<style scoped>
.anr {
  font-size: 0.5em;
  font-weight: 500;
  line-height: 0;
  vertical-align: super;
  margin-inline-start: 0.15em;
}

.anr a {
  display: inline-block;
  min-inline-size: 1.4em;
  color: inherit;
  text-decoration: none;
  opacity: 0.7;
}

.anr a:hover {
  opacity: 1;
}

.anr a:focus-visible {
  outline: 1px solid currentColor;
  outline-offset: 2px;
}
</style>
