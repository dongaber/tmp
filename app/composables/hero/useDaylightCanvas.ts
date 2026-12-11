import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'
import { heroDebug } from './useHeroMotion'

export interface DaylightState {
  /** 0 → утро, 1 → вечер. Задаётся ScrollTrigger'ом снаружи. */
  progress: number
  /** Нормализованная позиция указателя, -1…1. */
  pointerX: number
  pointerY: number
}

interface Options {
  canvas: Ref<HTMLCanvasElement | null>
  imageSrc: string
  state: DaylightState
}

const VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

/*
 * Свет поверх фотографии, без какой-либо 3D-геометрии дома:
 * - cover-кадрирование текстуры как у object-fit: cover;
 * - «пятнистый» дневной свет (тень листвы) на fbm-шуме, медленно дрейфует;
 * - тёплый сдвиг цветовой температуры от утра к вечеру по скроллу;
 * - мягкая виньетка.
 */
const FRAGMENT = /* glsl */ `
precision highp float;
uniform sampler2D uTex;
uniform vec2 uRes;
uniform vec2 uImg;
uniform float uTime;
uniform float uProgress;
uniform vec2 uPointer;
varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0; float a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.02; a *= 0.5; }
  return v;
}

void main() {
  float rs = uRes.x / uRes.y;
  float ri = uImg.x / uImg.y;
  vec2 scale = rs > ri ? vec2(1.0, ri / rs) : vec2(rs / ri, 1.0);
  vec2 uv = (vUv - 0.5) * scale + 0.5;
  uv += uPointer * 0.006;

  vec3 col = texture2D(uTex, uv).rgb;

  vec2 p = vUv * vec2(rs, 1.0) * 2.4;
  float leaves = fbm(p + vec2(uTime * 0.035, uTime * 0.02));
  leaves = smoothstep(0.42, 0.68, leaves);

  vec3 morning = vec3(1.04, 1.02, 0.97);
  vec3 evening = vec3(1.16, 0.9, 0.72);
  vec3 tint = mix(morning, evening, uProgress);

  float sun = mix(0.86, 1.14, leaves);
  col *= tint * sun;

  float d = distance(vUv, vec2(0.5 + uPointer.x * 0.04, 0.45));
  col *= mix(1.0, 0.72, smoothstep(0.35, 0.95, d));

  gl_FragColor = vec4(col, 1.0);
}
`

function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

/**
 * Полный жизненный цикл WebGL-контекста варианта Living.
 * Three.js подгружается динамически только на клиенте и только если WebGL
 * доступен и пользователь не просит уменьшить движение.
 */
export function useDaylightCanvas({ canvas, imageSrc, state }: Options) {
  const ready = ref(false)
  let disposed = false
  let dispose: (() => void) | null = null

  onMounted(async () => {
    const el = canvas.value
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (!webglAvailable()) return

    const THREE = await import('three')
    if (disposed) return

    const renderer = new THREE.WebGLRenderer({
      canvas: el,
      antialias: false,
      alpha: false,
      powerPreference: 'low-power',
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    if (import.meta.dev) heroDebug.webglContexts++

    const scene = new THREE.Scene()
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    const geometry = new THREE.PlaneGeometry(2, 2)
    const uniforms = {
      uTex: { value: null as InstanceType<typeof THREE.Texture> | null },
      uRes: { value: new THREE.Vector2(1, 1) },
      uImg: { value: new THREE.Vector2(3, 2) },
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
    }
    const material = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms })
    scene.add(new THREE.Mesh(geometry, material))

    let texture: InstanceType<typeof THREE.Texture> | null = null
    let raf = 0
    let visible = true
    let contextLost = false
    const t0 = performance.now()
    const abort = new AbortController()

    const resize = () => {
      const { width, height } = el.getBoundingClientRect()
      if (!width || !height) return
      renderer.setSize(width, height, false)
      uniforms.uRes.value.set(width, height)
    }

    const frame = () => {
      raf = 0
      if (!texture || !visible || contextLost || document.hidden) return
      uniforms.uTime.value = (performance.now() - t0) / 1000
      uniforms.uProgress.value += (state.progress - uniforms.uProgress.value) * 0.08
      uniforms.uPointer.value.x += (state.pointerX - uniforms.uPointer.value.x) * 0.05
      uniforms.uPointer.value.y += (state.pointerY - uniforms.uPointer.value.y) * 0.05
      renderer.render(scene, camera)
      if (!ready.value) ready.value = true
      raf = requestAnimationFrame(frame)
    }
    const start = () => {
      if (!raf) raf = requestAnimationFrame(frame)
    }
    const stop = () => {
      if (raf) cancelAnimationFrame(raf)
      raf = 0
    }

    const ro = new ResizeObserver(resize)
    ro.observe(el)
    resize()

    // Не рендерим, когда Hero вне экрана: экономим GPU и батарею.
    const io = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting
      visible ? start() : stop()
    })
    io.observe(el)

    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()), {
      signal: abort.signal,
    })
    el.addEventListener(
      'webglcontextlost',
      (e) => {
        e.preventDefault()
        contextLost = true
        ready.value = false
        stop()
      },
      { signal: abort.signal },
    )

    new THREE.TextureLoader().load(imageSrc, (tex) => {
      if (disposed) {
        tex.dispose()
        return
      }
      tex.colorSpace = THREE.SRGBColorSpace
      tex.minFilter = THREE.LinearFilter
      tex.generateMipmaps = false
      const img = tex.image as HTMLImageElement
      uniforms.uImg.value.set(img.naturalWidth || img.width, img.naturalHeight || img.height)
      uniforms.uTex.value = tex
      texture = tex
      start()
    })

    dispose = () => {
      stop()
      abort.abort()
      ro.disconnect()
      io.disconnect()
      texture?.dispose()
      material.dispose()
      geometry.dispose()
      renderer.dispose()
      // Освобождаем контекст сразу, не дожидаясь GC: браузер ограничивает
      // число одновременных WebGL-контекстов (≈16), а переключение
      // вариантов на стенде может происходить часто.
      renderer.forceContextLoss()
      if (import.meta.dev) heroDebug.webglContexts--
      ready.value = false
    }
  })

  onBeforeUnmount(() => {
    disposed = true
    dispose?.()
    dispose = null
  })

  return { ready }
}
