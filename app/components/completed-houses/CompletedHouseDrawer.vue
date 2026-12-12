<script setup lang="ts">
/**
 * Боковая панель объекта на нативном <dialog> (showModal): фокус заперт
 * внутри, Esc закрывает, фокус возвращается к кнопке, открывшей панель.
 * Прокрутка страницы под панелью блокируется только на время открытия.
 */
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { COMPLETED_HOUSES_COPY as COPY } from '~/data/completed-houses'

const open = defineModel<boolean>('open', { required: true })
withDefaults(defineProps<{ label: string; tone?: 'light' | 'dark'; side?: 'right' | 'bottom' }>(), {
  tone: 'light',
  side: 'right',
})

const dialog = ref<HTMLDialogElement | null>(null)
let opener: HTMLElement | null = null

watch(open, async (v) => {
  await nextTick()
  const d = dialog.value
  if (!d) return
  if (v && !d.open) {
    opener = document.activeElement as HTMLElement | null
    d.showModal()
    document.documentElement.style.overflow = 'hidden'
  } else if (!v && d.open) d.close()
}, { immediate: true })

function onClose() {
  open.value = false
  document.documentElement.style.overflow = ''
  if (opener?.isConnected) opener.focus({ preventScroll: true })
  opener = null
}

/** Клик по подложке (вне панели) закрывает. */
function onClick(e: MouseEvent) {
  if (e.target === dialog.value) dialog.value?.close()
}

onBeforeUnmount(() => {
  if (dialog.value?.open) document.documentElement.style.overflow = ''
})
</script>

<template>
  <dialog
    ref="dialog"
    class="chdr"
    :class="[`chdr--${tone}`, `chdr--${side}`]"
    :aria-label="label"
    @close="onClose"
    @click="onClick"
  >
    <div class="chdr__panel">
      <button type="button" class="chdr__close" @click="dialog?.close()">
        <span aria-hidden="true">×</span>
        <span class="doma-sr-only">{{ COPY.details.close }}</span>
      </button>
      <slot v-if="open" />
    </div>
  </dialog>
</template>

<style scoped>
.chdr {
  --chdr-bg: #f5f3ee;
  --chdr-fg: #242824;

  inline-size: min(36rem, 100vw);
  max-inline-size: 100vw;
  block-size: 100dvh;
  max-block-size: 100dvh;
  margin: 0 0 0 auto;
  padding: 0;
  border: 0;
  background: var(--chdr-bg);
  color: var(--chdr-fg);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
  overscroll-behavior: contain;
}

.chdr--dark {
  --chdr-bg: #262d23;
  --chdr-fg: #f5f3ee;
}

.chdr--bottom {
  inline-size: 100vw;
  block-size: auto;
  max-block-size: 88dvh;
  margin: auto 0 0;
  border-radius: 16px 16px 0 0;
}

.chdr::backdrop {
  background: rgb(14 15 15 / 0.45);
}

.chdr[open] {
  animation: chdr-in 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.chdr--bottom[open] {
  animation-name: chdr-up;
}

@keyframes chdr-in {
  from { transform: translateX(100%); }
}

@keyframes chdr-up {
  from { transform: translateY(100%); }
}

.chdr__panel {
  position: relative;
  padding: 3.75rem clamp(1rem, 0.5rem + 2vw, 2rem) 2rem;
}

.chdr__close {
  position: absolute;
  inset-block-start: 0.75rem;
  inset-inline-end: 0.75rem;
  z-index: 2;
  display: grid;
  place-items: center;
  inline-size: 44px;
  block-size: 44px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: inherit;
  font-size: 1.75rem;
  line-height: 1;
  cursor: pointer;
}

.chdr__close:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .chdr[open] {
    animation: none;
  }
}
</style>
