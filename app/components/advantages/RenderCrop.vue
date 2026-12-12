<script setup lang="ts">
/**
 * Кадр из рендера: показывает область crop исходного изображения без
 * искажений. Пропорции блока = пропорции области в пикселях, поэтому
 * сдвига вёрстки нет. Изображение — AVIF/WebP из public/images/hero.
 * --py (−1…1) задаёт родитель для параллакса.
 */
import { computed } from 'vue'
import { HERO_HOUSE, renderSources } from '~/data/hero'
import type { RenderCrop } from '~/data/advantages'

const props = withDefaults(defineProps<{ crop: RenderCrop; vw: number; eager?: boolean }>(), { eager: false })

const src = computed(() => renderSources(props.crop.render))
const ratio = computed(() => `${Math.round(props.crop.w * HERO_HOUSE.width)} / ${Math.round(props.crop.h * HERO_HOUSE.height)}`)
const frame = computed(() => {
  const { x, y, w, h } = props.crop
  return {
    inlineSize: `${100 / w}%`,
    blockSize: `${100 / h}%`,
    insetInlineStart: `${(-x / w) * 100}%`,
    insetBlockStart: `${(-y / h) * 100}%`,
  }
})
/** Реальная ширина картинки в вёрстке — для выбора файла из srcset. */
const sizes = computed(() => `${Math.min(400, Math.round(props.vw / props.crop.w))}vw`)
</script>

<template>
  <div class="rc" :style="{ aspectRatio: ratio }">
    <div class="rc__frame" :style="frame">
      <picture>
        <source type="image/avif" :srcset="src.avif" :sizes="sizes">
        <source type="image/webp" :srcset="src.webp" :sizes="sizes">
        <img
          :src="src.fallback"
          :width="HERO_HOUSE.width"
          :height="HERO_HOUSE.height"
          :alt="crop.alt ?? ''"
          :loading="eager ? 'eager' : 'lazy'"
          decoding="async"
        >
      </picture>
    </div>
  </div>
</template>

<style scoped>
.rc {
  position: relative;
  overflow: hidden;
}

.rc__frame {
  position: absolute;
  translate: 0 calc(var(--py, 0) * var(--parallax, 0%));
  transition: scale 1.2s var(--doma-ease-out);
}

.rc__frame :is(picture, img) {
  display: block;
  inline-size: 100%;
  block-size: 100%;
}
</style>
