<script setup lang="ts">
/**
 * Изображение проекта: AVIF/WebP с srcset, запасной PNG/JPEG,
 * width/height против сдвига вёрстки. Кадрирование и пропорции задаёт
 * вариант через класс на корне (picture) — сам компонент заполняет
 * родителя: img растягивается на 100% и подстраивается через object-fit.
 */
import type { ProjectImage } from '~/types/project'

withDefaults(
  defineProps<{
    image: ProjectImage
    /** sizes для srcset: какую ширину занимает картинка в вёрстке варианта. */
    sizes: string
    fit?: 'cover' | 'contain'
    eager?: boolean
    /** Принудительно декоративное (подпись уже есть рядом). */
    decorative?: boolean
  }>(),
  { fit: 'cover', eager: false, decorative: false },
)
</script>

<template>
  <picture class="pp">
    <source v-if="image.avif" type="image/avif" :srcset="image.avif" :sizes="sizes">
    <source v-if="image.webp" type="image/webp" :srcset="image.webp" :sizes="sizes">
    <img
      class="pp__img"
      :src="image.src"
      :width="image.width"
      :height="image.height"
      :alt="decorative ? '' : image.alt"
      :loading="eager ? 'eager' : 'lazy'"
      :fetchpriority="eager ? 'high' : 'auto'"
      decoding="async"
      :style="{ objectFit: fit, objectPosition: image.focus ?? '50% 50%' }"
    >
  </picture>
</template>

<style scoped>
.pp {
  display: block;
}

.pp__img {
  display: block;
  inline-size: 100%;
  block-size: 100%;
}
</style>
