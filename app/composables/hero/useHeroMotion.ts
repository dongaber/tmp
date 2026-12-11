import { onBeforeUnmount, onMounted, type Ref } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

if (import.meta.client) {
  gsap.registerPlugin(ScrollTrigger)
}

/** Dev-only: счётчики для проверки утечек на стенде (в production вырезается). */
export const heroDebug = { webglContexts: 0 }
if (import.meta.dev && import.meta.client) {
  Object.assign(window, { __domaHeroDebug: { ScrollTrigger, gsap, stats: heroDebug } })
}

export interface HeroMotionContext {
  /** Корневой элемент Hero — область видимости всех селекторов и анимаций. */
  root: HTMLElement
  /** Селектор, ограниченный корнем: q('[data-title-line]'). */
  q: (selector: string) => HTMLElement[]
  gsap: typeof gsap
  ScrollTrigger: typeof ScrollTrigger
  /** true, если пользователь просит уменьшить движение. */
  reduce: boolean
  /** true на узких экранах (< 768px) — для облегчённых сценариев. */
  compact: boolean
  /**
   * Подписка на событие, автоматически снимаемая при revert контекста
   * (смена варианта, размонтирование, смена media-условий).
   */
  listen: <K extends keyof WindowEventMap>(
    target: Window | Document | HTMLElement,
    type: K | string,
    handler: (event: WindowEventMap[K]) => void,
    options?: AddEventListenerOptions,
  ) => void
}

export type HeroMotionBuilder = (ctx: HeroMotionContext) => void | (() => void)

/**
 * Изолированный анимационный сценарий одного варианта Hero.
 *
 * - Все timelines и ScrollTrigger создаются внутри gsap.matchMedia(root),
 *   поэтому mm.revert() при размонтировании убивает их полностью и
 *   возвращает inline-стили к исходным — варианты не конфликтуют.
 * - При смене prefers-reduced-motion или ширины экрана сценарий
 *   пересобирается автоматически.
 * - Только клиент: на сервере ничего не выполняется (SSR-safe).
 * - Скролл не перехватывается: используются только scrub-анимации без
 *   pin, snap и preventDefault на wheel/touch.
 */
export function useHeroMotion(root: Ref<HTMLElement | null>, build: HeroMotionBuilder) {
  let mm: gsap.MatchMedia | null = null

  onMounted(() => {
    const el = root.value
    if (!el) return

    mm = gsap.matchMedia(el)
    mm.add(
      {
        // GSAP вызывает функцию, только если совпало хотя бы одно условие,
        // поэтому нужно всегда истинное базовое условие.
        base: 'all',
        reduce: '(prefers-reduced-motion: reduce)',
        compact: '(max-width: 767px)',
      },
      (context) => {
        const { reduce = false, compact = false } = (context.conditions ?? {}) as Record<string, boolean>
        const abort = new AbortController()

        const cleanup = build({
          root: el,
          q: gsap.utils.selector(el) as (selector: string) => HTMLElement[],
          gsap,
          ScrollTrigger,
          reduce,
          compact,
          listen: (target, type, handler, options) => {
            target.addEventListener(type, handler as EventListener, { ...options, signal: abort.signal })
          },
        })

        return () => {
          abort.abort()
          cleanup?.()
        }
      },
    )

    // GSAP взял управление видимостью на себя — страховочный таймер больше не нужен.
    document.documentElement.dataset.motionReady = '1'
    // Пересчитать позиции триггеров после того, как новый вариант встал в DOM.
    requestAnimationFrame(() => ScrollTrigger.refresh())
  })

  onBeforeUnmount(() => {
    mm?.revert()
    mm = null
  })
}

/**
 * Inline-скрипт для <head>: включает предскрытие [data-reveal] до первой
 * отрисовки (без вспышки контента) и снимает его через 3 с, если гидрация
 * не произошла, чтобы контент никогда не остался невидимым.
 */
export const HERO_MOTION_BOOT_SCRIPT = `(function(){try{var d=document.documentElement;if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){d.classList.add('doma-motion');setTimeout(function(){if(!d.dataset.motionReady)d.classList.remove('doma-motion')},3000)}}catch(e){}})();`
