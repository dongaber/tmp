/**
 * Однократное появление секции в viewport.
 * armed становится true только на клиенте с поддержкой IntersectionObserver
 * и без prefers-reduced-motion: до этого (SSR, без JS) контент виден сразу,
 * поэтому скрытые начальные состояния в CSS пишутся только под .is-armed.
 */
import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

export function useInView(target: Ref<HTMLElement | null>, options: IntersectionObserverInit = {}) {
  const armed = ref(false)
  const inView = ref(false)
  let io: IntersectionObserver | null = null

  onMounted(() => {
    const el = target.value
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // Уже на экране к моменту гидратации — не прячем то, что пользователь видит.
    const visibleNow = el && el.getBoundingClientRect().top < window.innerHeight * 0.85
    if (!el || reduced || visibleNow || !('IntersectionObserver' in window)) {
      inView.value = true
      return
    }
    io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        inView.value = true
        io?.disconnect()
        io = null
      },
      { rootMargin: '0px 0px -15% 0px', threshold: 0, ...options },
    )
    armed.value = true
    io.observe(el)
  })

  onBeforeUnmount(() => io?.disconnect())

  return { armed, inView }
}
