/**
 * Плавная прокрутка к якорям (`<a href="#id">`) по всему сайту.
 *
 * Не через `html { scroll-behavior: smooth }`: это свойство делает плавными и
 * служебные прокрутки — пересчёт ScrollTrigger, сброс позиции при смене
 * варианта на /hero-preview, — и закреплённые сцены начинают «ехать».
 * При prefers-reduced-motion: reduce переход мгновенный.
 */
export default defineNuxtPlugin(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')

  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const link = (e.target as Element | null)?.closest?.('a[href*="#"]') as HTMLAnchorElement | null
    if (!link || link.target && link.target !== '_self') return
    // только якоря на текущей странице
    if (link.origin !== location.origin || link.pathname !== location.pathname || link.search !== location.search) return
    const id = decodeURIComponent(link.hash.slice(1))
    if (!id) return
    const target = document.getElementById(id)
    if (!target) return

    e.preventDefault()
    target.scrollIntoView({ behavior: reduce.matches ? 'instant' : 'smooth', block: 'start' })
    if (location.hash !== link.hash) history.pushState(history.state, '', link.hash)
    // фокус — на цель, чтобы клавиатура и скринридер продолжили с неё
    if (!target.matches('a[href], button, input, select, textarea, [tabindex]')) target.setAttribute('tabindex', '-1')
    target.focus({ preventScroll: true })
  }

  document.addEventListener('click', onClick)
})
