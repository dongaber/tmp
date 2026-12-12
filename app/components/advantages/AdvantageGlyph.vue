<script setup lang="ts">
/** Линейные пиктограммы преимуществ: 24×24, stroke currentColor, всегда декоративны. */
import type { AdvantageIcon } from '~/types/advantage'

defineProps<{ name: AdvantageIcon }>()

const PATHS: Record<AdvantageIcon, string[]> = {
  // дом и галочка — оплата после результата
  postpay: ['M3.5 11 12 4l8.5 7', 'M5.5 9.5V20h13V9.5', 'm9 14.5 2.2 2.2L15.5 12'],
  // ноль, разделённый на доли
  installment: ['M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Z', 'M12 3.5v17', 'M3.5 12h17'],
  // ключ
  mortgage: ['M8 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z', 'M11.5 12H21', 'M18 12v3', 'M15 12v2'],
  // лист чертежа
  documents: ['M6 3.5h8.5L18 7v13.5H6Z', 'M14.5 3.5V7H18', 'M9 11h6', 'M9 14h6', 'M9 17h3.5'],
  // щит
  warranty: ['M12 3.5 19 6v5.5c0 4.2-3 7.3-7 9-4-1.7-7-4.8-7-9V6Z', 'm9 12 2.2 2.2L15.5 10'],
  // волокна дерева
  materials: ['M4 6.5h16', 'M4 12h16', 'M4 17.5h16', 'M9 6.5c1.5 1.8 1.5 3.7 0 5.5', 'M15 12c-1.5 1.8-1.5 3.7 0 5.5'],
}
</script>

<template>
  <svg class="ag" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path v-for="(d, i) in PATHS[name]" :key="i" :d="d" />
  </svg>
</template>

<style scoped>
.ag {
  inline-size: 1.5em;
  block-size: 1.5em;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.25;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
