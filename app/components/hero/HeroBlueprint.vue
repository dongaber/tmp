<script setup lang="ts">
/**
 * Architectural Blueprint — «за красивой архитектурой стоят инженерные решения».
 *
 * Сцена 01  готовый дом: фотореалистичный рендер перед контурной надписью «ДОМА».
 * Сцена 02  архитектура: надпись уходит вверх, дом крупнее, вокруг
 *           прорисовываются габариты, отметки и оси.
 * Сцена 03  конструкция: фото → рендер-чертёж (кадры одной камеры), затем
 *           чертёж растворяется в 3D-модели в техническом представлении.
 * Сцена 04  exploded view: слои 3D-модели расходятся по вертикали,
 *           подписи следуют за слоями.
 *
 * 3D (house.glb + Three.js) подгружается после интро и только на десктопе
 * с WebGL. Иначе сцены 03–04 строятся на рендерах frame / exploded — сюжет
 * тот же. Всё управляется скроллом в обе стороны (ScrollTrigger scrub).
 */
import { onBeforeUnmount, ref, useId, watch } from 'vue'
import { useHead } from '#imports'
import '@fontsource-variable/manrope'
import '@fontsource-variable/jetbrains-mono'
import manropeCyrillic from '@fontsource-variable/manrope/files/manrope-cyrillic-wght-normal.woff2?url'
import monoCyrillic from '@fontsource-variable/jetbrains-mono/files/jetbrains-mono-cyrillic-wght-normal.woff2?url'
import {
  BLUEPRINT_MODEL_LAYERS,
  BLUEPRINT_RENDER_PARTS,
  BLUEPRINT_SCENES,
  HERO_CONTENT,
  HERO_HOUSE,
  HERO_MODEL,
  HERO_NAV,
  HERO_TECHNOLOGIES,
  renderSources,
} from '~/data/hero'
import { useHeroMotion } from '~/composables/hero/useHeroMotion'
import type { BlueprintModel, BlueprintModelState, ScreenArea } from '~/composables/hero/blueprintModel'

const root = ref<HTMLElement | null>(null)
const titleId = useId()
const menuId = useId()
const c = HERO_CONTENT
const house = HERO_HOUSE
const pad2 = (n: number) => String(n).padStart(2, '0')
const rulerCols = 'АБВГДЕЖИКЛ'.split('')
const rulerRows = Array.from({ length: 8 }, (_, i) => i + 1)

const SIZES = '(max-width: 767px) 92vw, 80vw'
const base = renderSources(house.stages.realistic.name)
const layers = (['wireframe', 'frame', 'exploded'] as const).map((key) => ({
  key,
  ...renderSources(house.stages[key].name),
}))

/* Геометрия кадра рендера (доли) */
const B = house.bounds
const ORIGIN_X = (B.left + B.right) / 2
const ORIGIN_Y = (B.top + B.bottom) / 2
const EXPLODED = { left: 0.194, right: 0.808, centerY: 0.504, height: 0.99 }
const LABEL_X = 83

useHead({
  link: [
    { key: 'hero-lcp', rel: 'preload', as: 'image', type: 'image/avif', imagesrcset: base.avif, imagesizes: SIZES, fetchpriority: 'high' },
    { key: 'hero-font', rel: 'preload', as: 'font', type: 'font/woff2', href: manropeCyrillic, crossorigin: 'anonymous' },
    { key: 'hero-font-mono', rel: 'preload', as: 'font', type: 'font/woff2', href: monoCyrillic, crossorigin: 'anonymous' },
  ],
})

/* Мобильное меню */
const menuOpen = ref(false)
const onMenuKey = (e: KeyboardEvent) => {
  if (e.key === 'Escape') menuOpen.value = false
}
watch(menuOpen, (open) => {
  if (!import.meta.client) return
  if (open) document.addEventListener('keydown', onMenuKey)
  else document.removeEventListener('keydown', onMenuKey)
})
onBeforeUnmount(() => document.removeEventListener('keydown', onMenuKey))

/** Смещение элемента относительно предка без учёта transform. */
function offsetIn(el: HTMLElement, ancestor: HTMLElement) {
  let x = 0
  let y = 0
  let node: HTMLElement | null = el
  while (node && node !== ancestor) {
    x += node.offsetLeft
    y += node.offsetTop
    node = node.offsetParent as HTMLElement | null
  }
  return { x, y }
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

function webglAvailable() {
  try {
    const cnv = document.createElement('canvas')
    return !!(cnv.getContext('webgl2') || cnv.getContext('webgl'))
  } catch {
    return false
  }
}

useHeroMotion(root, ({ q, gsap, ScrollTrigger, reduce, compact, listen, root: el }) => {
  if (reduce) return

  const one = (s: string) => q(s)[0]!
  const stage = one('[data-stage]')
  const header = one('[data-header]')
  const bottomBar = one('[data-bottom]')
  const lead = one('[data-lead]')
  const specs = one('[data-specs]')
  const frameBox = one('[data-frame]')
  const realistic = one('[data-layer="realistic"]')
  const wire = one('[data-layer="wireframe"]')
  const frameImg = one('[data-layer="frame"]')
  const exploded = one('[data-layer="exploded"]')
  const dims = one('[data-dims]')
  const canvas = one('[data-canvas]') as HTMLCanvasElement
  const modelLabels = q('[data-model-label]')
  const renderParts = one('[data-render-parts]')
  const legend = one('[data-legend]')
  const fill = one('[data-progress-fill]')
  const coords = one('[data-coords]')

  /* ---------- Интро ---------- */
  gsap
    .timeline({ defaults: { ease: 'expo.out' } })
    .fromTo(one('[data-grid]'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.2, ease: 'power2.out' }, 0)
    .fromTo(q('[data-nav]'), { autoAlpha: 0, y: -10 }, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.05 }, 0.05)
    .fromTo(
      one('[data-wordmark]'),
      { clipPath: 'inset(0% 100% 0% 0%)', autoAlpha: 1 },
      { clipPath: 'inset(0% 0% 0% 0%)', autoAlpha: 1, duration: 1.8, ease: 'expo.inOut' },
      0.1,
    )
    .fromTo(q('[data-intro-line]'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.2, stagger: 0.06, ease: 'power2.inOut' }, 0.6)
    .fromTo(q('[data-intro-text]'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, stagger: 0.04 }, 1.2)
    .fromTo(q('[data-copy]'), { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.06 }, 0.7)

  /* ---------- 3D: только десктоп с WebGL и без Save-Data ---------- */
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true
  const use3d = !compact && !!HERO_MODEL && !saveData && webglAvailable()
  const modelState: BlueprintModelState = { reveal: 0, explode: 0, pointerX: 0, pointerY: 0 }
  let model: BlueprintModel | null = null
  let cancelled = false
  let idleId = 0

  /* ---------- Геометрия (offset*, т.е. без transform) ---------- */
  interface Metrics {
    wordmarkY: number
    x1: number
    y1: number
    s1: number
    x2: number
    y2: number
    s2: number
    areaA: ScreenArea
    areaB: ScreenArea
  }
  let cached: Metrics | null = null
  const measure = (): Metrics => {
    const stageH = stage.clientHeight
    const vw = stage.clientWidth
    const gutter = compact ? 16 : 40
    const gap = compact ? 16 : 32
    const top = header.offsetTop + header.offsetHeight + gap
    const bottom = bottomBar.offsetTop - gap
    const specsVisible = specs.offsetWidth > 0 && !compact
    const leadPos = offsetIn(lead, stage)
    const specsPos = offsetIn(specs, stage)
    const left = compact ? gutter : leadPos.x + lead.offsetWidth + gap
    const right = specsVisible ? specsPos.x - gap : vw - gutter

    const f = offsetIn(frameBox, stage)
    const fW = frameBox.offsetWidth
    const fH = frameBox.offsetHeight
    const originX = f.x + ORIGIN_X * fW
    const originY = f.y + ORIGIN_Y * fH
    const houseW = (B.right - B.left) * fW
    const houseH = (B.bottom - B.top) * fH

    // Сцена 02: дом крупнее, с запасом под размерные линии
    const s1 = Math.min(1.35, (bottom - top) / (houseH * 1.3), (right - left) / (houseW * 1.14))
    const cx = (left + right) / 2
    const cy = (top + bottom) / 2

    // Сцена 04 (рендер): разнесённый кадр + колонка подписей
    const partW = Math.max(0, ...q('[data-render-part]').map((p) => p.offsetWidth))
    const gL = EXPLODED.left * fW
    const gR = Math.max(EXPLODED.right * fW, (LABEL_X / 100) * fW + partW)
    const s2 = Math.min(s1, (bottom - top) / (EXPLODED.height * fH), (right - left) / (gR - gL))
    const gCenter = (gL + gR) / 2 / fW

    // Области вписывания 3D
    const labelW = Math.max(160, ...modelLabels.map((l) => l.offsetWidth))
    const areaA: ScreenArea = {
      left: cx - (houseW * s1) / 2,
      right: cx + (houseW * s1) / 2,
      top: cy - (houseH * s1) / 2,
      bottom: cy + (houseH * s1) / 2,
    }
    const areaB: ScreenArea = { left, right: right - labelW - 56, top, bottom }

    return {
      wordmarkY: -stageH * (compact ? 0.08 : 0.16),
      x1: cx - originX,
      y1: cy - originY,
      s1,
      x2: cx - originX - (gCenter - ORIGIN_X) * fW * s2,
      y2: cy - originY - (EXPLODED.centerY - ORIGIN_Y) * fH * s2,
      s2,
      areaA,
      areaB,
    }
  }
  const m = () => (cached ??= measure())
  const onRefreshInit = () => {
    cached = null
  }
  const onRefresh = () => {
    const mm = m()
    model?.setAreas(mm.areaA, mm.areaB)
  }
  ScrollTrigger.addEventListener('refreshInit', onRefreshInit)
  ScrollTrigger.addEventListener('refresh', onRefresh)

  /* ---------- Состояние сюжета: применяется к 3D или к рендерам ---------- */
  const story = { wire: 0, tech: 0, explode: 0 }
  const apply = () => {
    const labelsAlpha = clamp01((story.explode - 0.55) / 0.35)
    gsap.set(realistic, { autoAlpha: story.wire >= 0.999 ? 0 : 1 })
    gsap.set(dims, { autoAlpha: 1 - story.tech })
    if (model) {
      // Смена представления, а не наложение: чертёж уходит, затем проявляется модель
      const modelAlpha = clamp01((story.tech - 0.4) / 0.6)
      modelState.reveal = modelAlpha
      modelState.explode = story.explode
      gsap.set(wire, { autoAlpha: 1 - clamp01(story.tech / 0.5) })
      gsap.set(canvas, { autoAlpha: modelAlpha })
      gsap.set([frameImg, exploded, renderParts], { autoAlpha: 0 })
      gsap.set(modelLabels, { autoAlpha: labelsAlpha })
      model.invalidate()
    } else {
      const toExploded = clamp01(story.explode * 1.6)
      gsap.set(wire, { autoAlpha: 1 - story.tech })
      gsap.set(frameImg, { autoAlpha: story.tech * (1 - toExploded) })
      gsap.set(exploded, { autoAlpha: toExploded })
      gsap.set(canvas, { autoAlpha: 0 })
      gsap.set(modelLabels, { autoAlpha: 0 })
      gsap.set(compact ? legend : renderParts, { autoAlpha: labelsAlpha })
    }
  }

  if (use3d) {
    const load = () => {
      import('~/composables/hero/blueprintModel')
        .then(({ createBlueprintModel }) =>
          createBlueprintModel({
            canvas,
            url: HERO_MODEL!.src,
            state: modelState,
            layers: BLUEPRINT_MODEL_LAYERS,
            labels: modelLabels,
            isCancelled: () => cancelled,
          }),
        )
        .then((created) => {
          if (!created) return
          if (cancelled) return created.dispose()
          model = created
          const mm = m()
          model.setAreas(mm.areaA, mm.areaB)
          apply()
        })
        .catch(() => {
          /* Модель не загрузилась — сюжет остаётся на рендерах */
        })
    }
    // Не конкурируем с LCP и интро
    const ric = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback
    idleId = ric ? ric(load, { timeout: 2500 }) : window.setTimeout(load, 1500)
  }

  /* ---------- Индикатор сцены и прогресс ---------- */
  const thresholds = [0.1, 0.32, 0.58]
  let sceneIndex = -1
  const onProgress = (p: number) => {
    fill.style.transform = `scaleX(${p})`
    const next = thresholds.filter((t) => p >= t).length
    if (next !== sceneIndex) {
      sceneIndex = next
      el.dataset.scene = String(next)
    }
  }
  onProgress(0)

  /* ---------- Скролл-таймлайн (0…100) ---------- */
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    onUpdate: apply,
    scrollTrigger: {
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.8,
      invalidateOnRefresh: true,
      onUpdate: (self) => onProgress(self.progress),
    },
  })

  tl
    // 02 — архитектура
    .to(one('[data-wordmark-wrap]'), { y: () => m().wordmarkY, autoAlpha: 0.35, duration: 24, ease: 'power1.inOut' }, 0)
    .to(frameBox, { x: () => m().x1, y: () => m().y1, scale: () => m().s1, duration: 22, ease: 'power2.inOut' }, 0)
    .fromTo(q('[data-dim-line]'), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 10, stagger: 0.8, ease: 'power1.inOut' }, 8)
    .fromTo(q('[data-dim-text]'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 4, stagger: 0.6 }, 14)
    // 03 — конструкция: фото → чертёж
    .fromTo(one('[data-scan]'), { autoAlpha: 0, yPercent: 0 }, { autoAlpha: 1, duration: 2 }, 26)
    .to(one('[data-scan]'), { yPercent: 100, duration: 16, ease: 'power1.inOut' }, 26)
    .fromTo(wire, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 16, ease: 'power1.inOut' }, 26)
    .to(one('[data-scan]'), { autoAlpha: 0, duration: 2 }, 40)
    .to(story, { wire: 1, duration: 16 }, 26)
    // 03 — чертёж → техническая модель
    .to(story, { tech: 1, duration: 12, ease: 'power1.inOut' }, 44)
    // 04 — exploded view
    .to(frameBox, { x: () => m().x2, y: () => m().y2, scale: () => m().s2, duration: 20, ease: 'power2.inOut' }, 58)
    .to(story, { explode: 1, duration: 32, ease: 'power1.inOut' }, 58)
    .to({}, { duration: 8 }, 92)

  // На узком экране легенда слоёв встаёт на место вводного текста
  if (compact) tl.to(lead, { autoAlpha: 0, duration: 6 }, 60)

  /* ---------- Указатель: перспектива дома, параллакс, координаты ---------- */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const tilt = one('[data-tilt]')
    const rotY = gsap.quickTo(tilt, 'rotationY', { duration: 0.9, ease: 'power3.out' })
    const rotX = gsap.quickTo(tilt, 'rotationX', { duration: 0.9, ease: 'power3.out' })
    const gridX = gsap.quickTo(one('[data-grid-inner]'), 'x', { duration: 1.2, ease: 'power3.out' })
    const gridY = gsap.quickTo(one('[data-grid-inner]'), 'y', { duration: 1.2, ease: 'power3.out' })
    const textX = gsap.quickTo([lead, specs], 'x', { duration: 1, ease: 'power3.out' })
    const textY = gsap.quickTo([lead, specs], 'y', { duration: 1, ease: 'power3.out' })
    let pending = false
    let nx = 0
    let ny = 0
    const update = () => {
      pending = false
      rotY(nx * 4)
      rotX(-ny * 2.5)
      gridX(-nx * 10)
      gridY(-ny * 8)
      textX(nx * 6)
      textY(ny * 4)
      modelState.pointerX = nx
      modelState.pointerY = ny
      model?.invalidate()
      coords.textContent = `X ${((nx + 1) / 2).toFixed(3)}  Y ${((ny + 1) / 2).toFixed(3)}`
    }
    listen(stage, 'pointermove', (e) => {
      const ev = e as PointerEvent
      const r = stage.getBoundingClientRect()
      nx = ((ev.clientX - r.left) / r.width) * 2 - 1
      ny = ((ev.clientY - r.top) / r.height) * 2 - 1
      if (pending) return
      pending = true
      requestAnimationFrame(update)
    }, { passive: true })
    listen(stage, 'pointerleave', () => {
      nx = 0
      ny = 0
      update()
    })
  }

  return () => {
    cancelled = true
    if (idleId) {
      const cic = (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback
      if (cic) cic(idleId)
      else window.clearTimeout(idleId)
    }
    model?.dispose()
    model = null
    ScrollTrigger.removeEventListener('refreshInit', onRefreshInit)
    ScrollTrigger.removeEventListener('refresh', onRefresh)
    delete el.dataset.scene
  }
})
</script>

<template>
  <section ref="root" class="bp" :aria-labelledby="titleId">
    <div class="bp__stage" data-stage>
      <!-- Координатная сетка и линейки -->
      <div class="bp__grid" data-grid data-reveal aria-hidden="true">
        <div class="bp__grid-inner" data-grid-inner>
          <div class="bp__ruler bp__ruler--top">
            <span v-for="l in rulerCols" :key="l">{{ l }}</span>
          </div>
          <div class="bp__ruler bp__ruler--left">
            <span v-for="n in rulerRows" :key="n">{{ n }}</span>
          </div>
        </div>
      </div>

      <header class="bp__header" data-header>
        <a class="bp__logo" href="/" data-reveal data-nav>{{ c.brand }}</a>
        <nav class="bp__nav" aria-label="Основная навигация">
          <ul :id="menuId" class="bp__menu" data-menu :class="{ 'is-open': menuOpen }">
            <li v-for="(item, ni) in HERO_NAV" :key="item.href" data-reveal data-nav>
              <a class="bp__link" :href="item.href" @click="menuOpen = false"><span data-menu-item :style="{ '--i': ni }">{{ item.label }}</span></a>
            </li>
          </ul>
        </nav>
        <button
          type="button"
          class="bp__burger"
          :aria-expanded="menuOpen"
          :aria-controls="menuId"
          data-reveal
          data-nav
          @click="menuOpen = !menuOpen"
        >
          {{ menuOpen ? 'Закрыть' : 'Меню' }}
        </button>
      </header>

      <div class="bp__main">
        <div class="bp__lead" data-lead>
          <p class="bp__mono bp__eyebrow" data-reveal data-copy>{{ c.eyebrow }}</p>
          <h1 :id="titleId" class="bp__title" data-reveal data-copy>От первого чертежа до&nbsp;вашего дома</h1>
        </div>

        <div class="bp__scene">
          <div class="bp__wordmark-wrap" data-wordmark-wrap>
            <svg class="bp__wordmark" data-wordmark data-reveal viewBox="30 -735 2948 855" aria-hidden="true" focusable="false">
              <text x="0" y="0" textLength="2998" lengthAdjust="spacing">{{ c.brand }}</text>
            </svg>
          </div>

          <div class="bp__frame" data-frame>
            <div class="bp__tilt" data-tilt>
              <picture class="bp__layer" data-layer="realistic">
                <source type="image/avif" :srcset="base.avif" :sizes="SIZES">
                <source type="image/webp" :srcset="base.webp" :sizes="SIZES">
                <img
                  :src="base.fallback"
                  :width="house.width"
                  :height="house.height"
                  :alt="house.stages.realistic.alt"
                  fetchpriority="high"
                  decoding="async"
                >
              </picture>
              <picture
                v-for="l in layers"
                :key="l.key"
                class="bp__layer bp__layer--stage"
                :class="`bp__layer--${l.key}`"
                :data-layer="l.key"
                aria-hidden="true"
              >
                <source type="image/avif" :srcset="l.avif" :sizes="SIZES">
                <source type="image/webp" :srcset="l.webp" :sizes="SIZES">
                <img :src="l.fallback" :width="house.width" :height="house.height" alt="" loading="lazy" fetchpriority="low" decoding="async">
              </picture>

              <!-- Архитектурные линии: система координат кадра 1672×941 = рендера -->
              <svg class="bp__dims" data-dims viewBox="0 0 1672 941" aria-hidden="true" focusable="false">
                <g>
                  <path data-intro-line pathLength="1" d="M130 202V166H166" />
                  <path data-intro-line pathLength="1" d="M1540 166H1576V202" />
                  <path data-intro-line pathLength="1" d="M130 724V760H166" />
                  <path data-intro-line pathLength="1" d="M1540 760H1576V724" />
                </g>
                <g>
                  <path data-intro-line pathLength="1" d="M130 772V880" />
                  <path data-intro-line pathLength="1" d="M935 772V880" />
                  <path data-intro-line pathLength="1" d="M1576 772V880" />
                  <circle data-intro-line pathLength="1" cx="130" cy="904" r="22" />
                  <circle data-intro-line pathLength="1" cx="935" cy="904" r="22" />
                  <circle data-intro-line pathLength="1" cx="1576" cy="904" r="22" />
                  <text data-intro-text x="130" y="911">1</text>
                  <text data-intro-text x="935" y="911">2</text>
                  <text data-intro-text x="1576" y="911">3</text>
                </g>
                <g>
                  <path data-dim-line pathLength="1" d="M130 790V830M1576 790V830" />
                  <path data-dim-line pathLength="1" d="M130 815H1576" />
                  <path data-dim-line pathLength="1" d="M120 825L140 805M1566 825L1586 805" />
                  <text data-dim-text x="853" y="801">ГАБАРИТ</text>
                  <path data-dim-line pathLength="1" d="M1592 166H1640M1592 760H1640" />
                  <path data-dim-line pathLength="1" d="M1625 166V760" />
                  <path data-dim-line pathLength="1" d="M1615 176L1635 156M1615 770L1635 750" />
                  <text data-dim-text x="0" y="0" transform="translate(1612 463) rotate(-90)">ВЫСОТА</text>
                </g>
                <g>
                  <path data-dim-line pathLength="1" class="bp__dash" d="M24 166H470" />
                  <path data-dim-line pathLength="1" class="bp__dash" d="M24 440H136" />
                  <path data-dim-line pathLength="1" class="bp__dash" d="M24 760H124" />
                  <path data-dim-text class="bp__marks" d="M34 150L44 166L54 150Z M34 424L44 440L54 424Z M34 744L44 760L54 744Z" />
                  <text data-dim-text class="bp__level-label" x="64" y="154">ОТМ. КОНЬКА</text>
                  <text data-dim-text class="bp__level-label" x="64" y="428">ОТМ. КАРНИЗА</text>
                  <text data-dim-text class="bp__level-label" x="64" y="748">УРОВЕНЬ ЗЕМЛИ</text>
                </g>
              </svg>

              <span class="bp__scan" data-scan aria-hidden="true"><span /></span>

              <!-- Подписи для режима без 3D (рендер exploded) -->
              <ol class="bp__render-parts" data-render-parts aria-hidden="true">
                <li
                  v-for="(p, i) in BLUEPRINT_RENDER_PARTS"
                  :key="p.label"
                  class="bp__render-part"
                  data-render-part
                  :style="{ '--y': p.y, '--edge': p.edge, '--label-x': LABEL_X }"
                >
                  <span class="bp__render-line" />
                  <span class="bp__mono">{{ pad2(i + 1) }}</span>
                  <span>{{ p.label }}</span>
                </li>
              </ol>
            </div>
          </div>
        </div>

        <aside class="bp__specs" data-specs aria-label="Технические подписи">
          <dl>
            <div class="bp__spec" data-reveal data-copy>
              <dt>Лист</dt>
              <dd class="bp__swap">
                <span v-for="(s, i) in BLUEPRINT_SCENES" :key="s" :class="`bp__scene-${i}`">{{ pad2(i + 1) }} / 04</span>
              </dd>
            </div>
            <div class="bp__spec" data-reveal data-copy>
              <dt>Сцена</dt>
              <dd class="bp__swap">
                <span v-for="(s, i) in BLUEPRINT_SCENES" :key="s" :class="`bp__scene-${i}`">{{ s }}</span>
              </dd>
            </div>
            <div class="bp__spec" data-reveal data-copy>
              <dt>Объект</dt>
              <dd>Частный дом</dd>
            </div>
            <div class="bp__spec" data-reveal data-copy>
              <dt>Вид</dt>
              <dd>Перспектива 3/4</dd>
            </div>
            <div class="bp__spec" data-reveal data-copy>
              <dt>Технологии</dt>
              <dd>
                <span v-for="t in HERO_TECHNOLOGIES" :key="t" class="bp__spec-line">{{ t }}</span>
              </dd>
            </div>
            <div class="bp__spec" data-reveal data-copy aria-hidden="true">
              <dt>Курсор</dt>
              <dd data-coords>X 0.500  Y 0.500</dd>
            </div>
          </dl>
        </aside>
      </div>

      <!-- 3D: холст на всю сцену и подписи слоёв -->
      <canvas class="bp__canvas" data-canvas aria-hidden="true" />
      <ol class="bp__model-labels" aria-label="Конструкция дома">
        <li v-for="(l, i) in BLUEPRINT_MODEL_LAYERS" :key="l.label" class="bp__model-label" data-model-label>
          <span class="bp__model-inner">
            <span class="bp__model-line" data-model-line />
            <span class="bp__mono">{{ pad2(i + 1) }}</span>
            <span>{{ l.label }}</span>
          </span>
        </li>
      </ol>

      <div class="bp__bottom" data-bottom>
        <ol class="bp__legend" data-legend aria-hidden="true">
          <li v-for="(p, i) in BLUEPRINT_RENDER_PARTS" :key="p.label"><span class="bp__mono">{{ pad2(i + 1) }}</span> {{ p.label }}</li>
        </ol>

        <a class="bp__cta" :href="c.primaryCta.href" data-reveal data-copy>
          {{ c.primaryCta.label }}<span aria-hidden="true">→</span>
        </a>

        <div class="bp__progress" data-reveal data-copy aria-hidden="true">
          <ol class="bp__steps">
            <li v-for="(s, i) in BLUEPRINT_SCENES" :key="s" class="bp__step" :class="`bp__step-${i}`">
              <span class="bp__mono">{{ pad2(i + 1) }}</span><span class="bp__step-name">{{ s }}</span>
            </li>
          </ol>
          <span class="bp__track"><span data-progress-fill /></span>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* ===== Основа ===== */
.bp {
  --bg: #f4f4f0;
  --ink: #252825;
  --accent: #68725b;
  --muted: rgb(37 40 37 / 0.56);
  --line: rgb(37 40 37 / 0.14);
  --mono: 'JetBrains Mono Variable', 'JetBrains Mono', var(--doma-font-mono);
  --cw: 0.8;
  --gutter: clamp(1rem, 0.5rem + 2.2vw, 3.5rem);

  position: relative;
  isolation: isolate;
  background: var(--bg);
  color: var(--ink);
  font-family: 'Manrope Variable', 'Manrope', var(--doma-font-sans);
  overflow: clip;
}

@media (max-width: 767px) {
  .bp {
    --cw: 1;
    --drop: 14;
  }
}

.bp__mono {
  font-family: var(--mono);
  font-variant-numeric: tabular-nums;
}

.bp__stage {
  position: relative;
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  min-block-size: 100vh;
  min-block-size: 100svh;
  inline-size: 100%;
}

/* ===== Сетка ===== */
.bp__grid {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: clip;
  pointer-events: none;
}

.bp__grid-inner {
  position: absolute;
  inset: -24px;
  background-image:
    linear-gradient(var(--line) 1px, transparent 1px),
    linear-gradient(90deg, var(--line) 1px, transparent 1px),
    linear-gradient(rgb(37 40 37 / 0.045) 1px, transparent 1px),
    linear-gradient(90deg, rgb(37 40 37 / 0.045) 1px, transparent 1px);
  background-size:
    10% 12.5%,
    10% 12.5%,
    2.5% 3.125%,
    2.5% 3.125%;
  opacity: 0.6;
}

.bp__ruler {
  position: absolute;
  display: flex;
  font-family: var(--mono);
  font-size: 0.625rem;
  color: var(--muted);
}

.bp__ruler--top {
  inset-inline: 0;
  inset-block-end: calc(24px + 0.5rem);
}

.bp__ruler--top span {
  flex: 1;
  padding-inline-start: 0.4rem;
}

.bp__ruler--left {
  inset-block: 0;
  inset-inline-start: calc(24px + 0.4rem);
  flex-direction: column;
}

.bp__ruler--left span {
  flex: 1;
  padding-block-start: 0.35rem;
}

@media (max-width: 767px) {
  .bp__ruler {
    display: none;
  }
}

/* ===== Навигация ===== */
.bp__header {
  position: relative;
  z-index: 6;
  display: flex;
  align-items: center;
  gap: clamp(1rem, 0.5rem + 2vw, 3rem);
  padding: clamp(1rem, 0.7rem + 1vw, 1.75rem) var(--gutter);
  border-block-end: 1px solid var(--line);
  background: var(--bg);
}

.bp__logo {
  margin-inline-end: auto;
  color: inherit;
  font-size: clamp(1.125rem, 1rem + 0.5vw, 1.5rem);
  font-weight: 800;
  letter-spacing: -0.035em;
  text-decoration: none;
}

.bp__menu {
  margin: 0;
  padding: 0;
  list-style: none;
}

.bp__link {
  display: inline-flex;
  align-items: center;
  min-block-size: 2.75rem;
  color: inherit;
  font-family: var(--mono);
  font-size: 0.75rem;
  letter-spacing: 0.04em;
  text-decoration: none;
  text-transform: uppercase;
  transition: color 0.25s;
}

.bp__link:hover,
.bp__link:focus-visible {
  color: var(--accent);
}

.bp__burger {
  min-block-size: 2.75rem;
  padding-inline: 0.25rem;
  border: 0;
  border-block-end: 1px solid currentColor;
  background: none;
  color: inherit;
  font-family: var(--mono);
  font-size: 0.75rem;
  text-transform: uppercase;
  cursor: pointer;
}

.bp__link:focus-visible,
.bp__burger:focus-visible,
.bp__logo:focus-visible,
.bp__cta:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 4px;
}

.bp__menu {
  position: absolute;
  inset-inline: 0;
  inset-block-start: 100%;
  display: grid;
  padding: 0.5rem var(--gutter) 1.25rem;
  border-block-end: 1px solid var(--line);
  background: var(--bg);
}

@media (min-width: 900px) {
  .bp__menu {
    position: static;
    display: flex;
    gap: clamp(1.25rem, 0.5rem + 1.6vw, 2.75rem);
    padding: 0;
    border: 0;
    background: none;
  }

  .bp__burger {
    display: none;
  }
}

/* ===== Центр ===== */
.bp__main {
  position: relative;
  z-index: 2;
  display: grid;
  place-items: center;
  min-block-size: 0;
}

.bp__lead {
  position: absolute;
  z-index: 3;
  inset-inline-start: var(--gutter);
  inset-block-start: 50%;
  display: grid;
  gap: 0.75rem;
  max-inline-size: min(15rem, 24vw);
  padding: 0.75rem 0.75rem 0.75rem 0;
  background: var(--bg);
  translate: 0 -50%;
}

.bp__eyebrow {
  margin: 0;
  color: var(--accent);
  font-size: 0.6875rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.bp__title {
  margin: 0;
  font-size: clamp(1.375rem, 1rem + 1vw, 2.125rem);
  font-weight: 600;
  line-height: 1.08;
  letter-spacing: -0.03em;
  text-wrap: balance;
}

@media (max-width: 767px) {
  .bp__lead {
    inset-block: auto 0;
    inset-inline-end: var(--gutter);
    max-inline-size: none;
    padding-inline-end: 0;
    translate: none;
  }
}

.bp__scene {
  container-type: inline-size;
  position: relative;
  inline-size: min(84vw, calc((100svh - 15rem) * 2.33));
  aspect-ratio: 2.33;
}

@media (max-width: 767px) {
  .bp__scene {
    inline-size: min(92vw, calc((100svh - 18rem) * 2.12));
    aspect-ratio: 2.12;
    margin-block-end: 7rem;
  }
}

.bp__wordmark-wrap {
  position: absolute;
  inset-inline: 0;
  inset-block-start: 2cqi;
}

.bp__wordmark {
  display: block;
  inline-size: 100%;
  block-size: auto;
  overflow: visible;
  fill: rgb(37 40 37 / 0.035);
  stroke: var(--ink);
  stroke-width: 1.1;
  font-family: inherit;
  font-size: 1000px;
  font-weight: 800;
}

.bp__wordmark text {
  vector-effect: non-scaling-stroke;
}

.bp__frame {
  position: absolute;
  inset-inline-start: calc((1 - var(--cw)) * 50%);
  inset-block-start: calc((22 - 27.69 * var(--cw) + var(--drop, 0)) * 1cqi);
  inline-size: calc(var(--cw) * 100%);
  aspect-ratio: 1672 / 941;
  perspective: 1800px;
  transform-origin: 51.05% 49.2%;
  will-change: transform;
}

.bp__tilt {
  container-type: inline-size;
  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
}

.bp__layer,
.bp__layer img {
  position: absolute;
  inset: 0;
  inline-size: 100%;
  block-size: 100%;
}

.bp__layer img {
  object-fit: contain;
}

/* Архитектурные линии */
.bp__dims {
  position: absolute;
  inset: 0;
  inline-size: 100%;
  block-size: 100%;
  overflow: visible;
  fill: none;
  stroke: var(--ink);
  stroke-width: 1;
}

.bp__dims path,
.bp__dims circle {
  vector-effect: non-scaling-stroke;
  stroke-dasharray: 1;
  stroke-dashoffset: 0;
}

.bp__dims .bp__dash {
  stroke: var(--accent);
}

.bp__dims .bp__marks {
  fill: var(--accent);
  stroke: none;
}

.bp__dims text {
  fill: var(--ink);
  stroke: none;
  font-family: var(--mono);
  font-size: 19px;
  letter-spacing: 0.08em;
  text-anchor: middle;
}

.bp__dims .bp__level-label {
  fill: var(--accent);
  text-anchor: start;
}

@media (max-width: 767px) {
  .bp__dims text {
    display: none;
  }
}

.bp__scan {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.bp__scan span {
  position: absolute;
  inset-inline: 4%;
  inset-block-start: 0;
  block-size: 1px;
  background: var(--accent);
}

/* Подписи рендера exploded (резервный режим) */
.bp__render-parts,
.bp__model-labels,
.bp__legend,
.bp__steps {
  margin: 0;
  padding: 0;
  list-style: none;
}

.bp__render-part {
  position: absolute;
  inset-block-start: calc(var(--y) * 1%);
  inset-inline-start: calc(var(--label-x) * 1%);
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  font-size: 0.75rem;
  line-height: 1.2;
  white-space: nowrap;
  translate: 0 -50%;
}

.bp__render-line {
  position: absolute;
  inset-block-start: 55%;
  inset-inline-end: calc(100% + 0.5rem);
  inline-size: calc((var(--label-x) - var(--edge)) * 1cqi - 0.5rem);
  block-size: 1px;
  background: var(--ink);
}

/* 3D */
.bp__canvas {
  position: absolute;
  inset: 0;
  z-index: 3;
  inline-size: 100%;
  block-size: 100%;
  pointer-events: none;
}

.bp__model-labels {
  position: absolute;
  inset: 0;
  z-index: 4;
  pointer-events: none;
}

.bp__model-label {
  position: absolute;
  inset-block-start: 0;
  inset-inline-start: 0;
  white-space: nowrap;
}

.bp__model-inner {
  position: relative;
  display: inline-flex;
  align-items: baseline;
  gap: 0.6rem;
  font-size: 0.8125rem;
  font-weight: 500;
  translate: 0 -50%;
}

.bp__model-line {
  position: absolute;
  inset-block-start: 55%;
  inset-inline-end: calc(100% + 10px);
  block-size: 1px;
  background: var(--ink);
  transform-origin: right center;
}

.bp__model-line::before {
  content: '';
  position: absolute;
  inset-inline-start: -2.5px;
  inset-block-start: -2px;
  inline-size: 5px;
  block-size: 5px;
  border-radius: 50%;
  background: var(--ink);
}

.bp__model-inner .bp__mono,
.bp__render-part .bp__mono,
.bp__legend .bp__mono {
  color: var(--accent);
  font-size: 0.6875rem;
}

/* Технические подписи справа */
.bp__specs {
  position: absolute;
  z-index: 3;
  inset-inline-end: var(--gutter);
  inset-block-start: 50%;
  inline-size: 13.5rem;
  translate: 0 -50%;
  padding-inline-start: 0.75rem;
  background: var(--bg);
  font-family: var(--mono);
  font-size: 0.6875rem;
  line-height: 1.45;
}

.bp__specs dl {
  margin: 0;
  border-block-start: 1px solid var(--ink);
}

.bp__spec {
  display: grid;
  grid-template-columns: 5.25rem 1fr;
  gap: 0.5rem;
  padding-block: 0.55rem;
  border-block-end: 1px solid var(--line);
}

.bp__spec dt {
  color: var(--muted);
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.bp__spec dd {
  margin: 0;
}

.bp__spec-line {
  display: block;
}

.bp__swap {
  display: grid;
}

.bp__swap span {
  grid-area: 1 / 1;
  visibility: hidden;
}

.bp__swap .bp__scene-0 {
  visibility: visible;
}

@media (max-width: 1099px) {
  .bp__specs {
    display: none;
  }
}

/* ===== Низ ===== */
.bp__bottom {
  position: relative;
  z-index: 5;
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  justify-content: space-between;
  gap: 1rem 2rem;
  padding: 0 var(--gutter) clamp(1rem, 0.7rem + 1.2vw, 2.25rem);
}

.bp__cta {
  display: inline-flex;
  align-items: center;
  gap: 1.5rem;
  min-block-size: 3rem;
  padding-inline: 1.5rem;
  background: var(--accent);
  color: var(--bg);
  font-size: 0.9375rem;
  font-weight: 600;
  text-decoration: none;
  transition: background-color 0.3s;
}

.bp__cta:hover,
.bp__cta:focus-visible {
  background: var(--ink);
}

.bp__progress {
  display: grid;
  gap: 0.6rem;
  inline-size: min(100%, 34rem);
}

.bp__steps {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.75rem;
  font-size: 0.6875rem;
  font-weight: 500;
}

.bp__step {
  color: var(--muted);
  transition: color 0.4s;
}

.bp__step-name {
  margin-inline-start: 0.4em;
}

.bp__step-0 {
  color: var(--ink);
}

.bp__track {
  position: relative;
  display: block;
  block-size: 1px;
  background: var(--line);
}

.bp__track span {
  position: absolute;
  inset: 0;
  background: var(--accent);
  transform: scaleX(0);
  transform-origin: left center;
}

@media (max-width: 767px) {
  .bp__step-name {
    display: none;
  }

  .bp__progress {
    inline-size: 100%;
  }
}

/* Легенда слоёв (мобильный резервный режим) — поверх, не влияет на раскладку */
.bp__legend {
  position: absolute;
  inset-inline: var(--gutter);
  inset-block-end: 100%;
  display: none;
  gap: 0.15rem;
  padding-block-end: 0.75rem;
  font-size: 0.75rem;
}

/* ===== Без анимации (reduced motion / без JS): готовый дом с линиями ===== */
.bp__layer--stage,
.bp__scan,
.bp__render-parts,
.bp__canvas,
.bp__model-labels {
  display: none;
}

/* ===== Режим сцены ===== */
@media (prefers-reduced-motion: no-preference) {
  .doma-motion .bp {
    block-size: 400vh;
    block-size: 400svh;
  }

  .doma-motion .bp__stage {
    position: sticky;
    inset-block-start: 0;
    block-size: 100vh;
    block-size: 100svh;
  }

  .doma-motion .bp__layer--stage,
  .doma-motion .bp__scan,
  .doma-motion .bp__render-parts,
  .doma-motion .bp__canvas,
  .doma-motion .bp__model-labels {
    display: block;
  }

  @media (max-width: 767px) {
    .doma-motion .bp__legend {
      display: grid;
    }

    .doma-motion .bp__render-parts {
      display: none;
    }
  }

  /* Начальные состояния — совпадают с началом таймлайна */
  .doma-motion .bp__layer--wireframe { clip-path: inset(0% 0% 100% 0%); }
  .doma-motion .bp__layer--frame,
  .doma-motion .bp__layer--exploded,
  .doma-motion .bp__scan,
  .doma-motion .bp__render-parts,
  .doma-motion .bp__canvas,
  .doma-motion .bp__model-label,
  .doma-motion .bp__legend,
  .doma-motion .bp__dims text { opacity: 0; }
  .doma-motion .bp__dims path,
  .doma-motion .bp__dims circle { stroke-dashoffset: 1; }

  /* Активная сцена: подписи справа и индикатор прогресса */
  .bp[data-scene] .bp__swap .bp__scene-0 { visibility: hidden; }
  .bp[data-scene='0'] .bp__swap .bp__scene-0,
  .bp[data-scene='1'] .bp__swap .bp__scene-1,
  .bp[data-scene='2'] .bp__swap .bp__scene-2,
  .bp[data-scene='3'] .bp__swap .bp__scene-3 { visibility: visible; }

  .bp[data-scene] .bp__step-0 { color: var(--muted); }
  .bp[data-scene='0'] .bp__step-0,
  .bp[data-scene='1'] .bp__step-1,
  .bp[data-scene='2'] .bp__step-2,
  .bp[data-scene='3'] .bp__step-3 { color: var(--ink); }
}
</style>
