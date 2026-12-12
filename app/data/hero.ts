/**
 * Общие данные для всех концепций Hero.
 *
 * Все варианты получают одинаковые тексты и одинаковые ассеты, чтобы
 * сравнение было объективным: меняется только композиция и анимация.
 *
 * ВНИМАНИЕ: тексты и цифры — рабочие заглушки, их нужно утвердить
 * с заказчиком (см. docs/hero-preview.md).
 */

import { TECHNOLOGIES } from '~/data/technologies'

export const HERO_VARIANTS = [
  { id: 'monumental', label: 'Monumental' },
  { id: 'blueprint', label: 'Blueprint' },
  { id: 'living', label: 'Living' },
  { id: 'deconstructed', label: 'Deconstructed' },
  { id: 'editorial', label: 'Editorial' },
] as const

export type HeroVariantId = (typeof HERO_VARIANTS)[number]['id']

export const DEFAULT_HERO_VARIANT: HeroVariantId = 'monumental'

export function isHeroVariant(value: unknown): value is HeroVariantId {
  return typeof value === 'string' && HERO_VARIANTS.some((v) => v.id === value)
}

export interface HeroImage {
  src: string
  width: number
  height: number
  alt: string
}

/**
 * Временные заглушки из public/hero. Требования к финальным файлам —
 * в docs/hero-preview.md, раздел «Ассеты». Пропорции заглушек совпадают
 * с целевыми, поэтому замена не вызовет сдвигов вёрстки (CLS).
 */
export const HERO_ASSETS = {
  exterior: {
    src: '/hero/exterior.svg',
    width: 2400,
    height: 1600,
    alt: 'Фасад частного дома, построенного компанией «ДОМА»',
  },
  interior: {
    src: '/hero/interior.svg',
    width: 1200,
    height: 1500,
    alt: 'Гостиная со светом из панорамного окна',
  },
  detail: {
    src: '/hero/detail.svg',
    width: 1200,
    height: 1200,
    alt: 'Фрагмент фасада: стык облицовки и оконной рамы',
  },
} satisfies Record<string, HeroImage>

/**
 * 3D-модель дома (glTF, 13 групп-слоёв конструкции). Используется только
 * в Blueprint (сцены 03–04) в техническом представлении: собственные
 * материалы и текстуры модели не показываются. null — Blueprint строит
 * эти сцены на рендерах. См. docs/hero-preview.md.
 */
export const HERO_MODEL: { src: string } | null = { src: '/models/house.glb' }

export const HERO_CONTENT = {
  brand: 'ДОМА',
  eyebrow: 'Строительная компания',
  title: 'Строим дома, в которых хочется жить',
  titleLines: ['Строим дома,', 'в которых', 'хочется жить'],
  lead: 'Проектируем и возводим частные дома под ключ: от архитектурной концепции и сметы до отделки и сдачи с гарантией.',
  primaryCta: { label: 'Обсудить проект', href: '#contact' },
  secondaryCta: { label: 'Смотреть проекты', href: '#projects' },
  facts: [
    { value: '15', unit: 'лет', label: 'на рынке' },
    { value: '240', unit: '+', label: 'построенных домов' },
    { value: '10', unit: 'лет', label: 'гарантии на конструктив' },
  ],
  location: 'Москва и область',
} as const

/**
 * Рендеры дома для сцены Monumental (public/images/hero/*.png).
 * realistic / clay / wireframe / frame сняты одной камерой: кадры совпадают,
 * поэтому переходы между ними — это смена слоёв без 3D. exploded снят
 * с другим кадрированием и подключается через перекрёстный переход.
 * Оптимизированные AVIF/WebP: scripts/optimize-hero-images.mjs.
 */
const RENDERS_DIR = '/images/hero'
const RENDERS_OPTIMIZED = '/images/hero/optimized'
export const RENDER_WIDTHS = [800, 1200, 1672] as const

export function renderSources(name: string) {
  const set = (ext: string) => RENDER_WIDTHS.map((w) => `${RENDERS_OPTIMIZED}/${name}-${w}.${ext} ${w}w`).join(', ')
  return { avif: set('avif'), webp: set('webp'), fallback: `${RENDERS_DIR}/${name}.png` }
}

export interface ExplodedPart {
  label: string
  /** Центр слоя по вертикали, % высоты кадра house-exploded. */
  y: number
  /** Правый край слоя, % ширины кадра — начало выносной линии. */
  edge: number
}

export const HERO_HOUSE = {
  width: 1672,
  height: 941,
  /** Границы дома на кадре (альфа-канал house-realistic), доли кадра. */
  bounds: { left: 0.078, top: 0.176, right: 0.943, bottom: 0.808 },
  stages: {
    realistic: {
      name: 'house-realistic',
      alt: 'Одноэтажный дом с двускатной фальцевой кровлей, облицовкой из строганой доски, панорамным остеклением и террасой',
    },
    clay: { name: 'house-clay', alt: '' },
    wireframe: { name: 'house-wireframe', alt: '' },
    frame: { name: 'house-frame', alt: '' },
    exploded: { name: 'house-exploded', alt: '' },
  },
  /** Дом с участком: первый кадр Living (совпадает по кадру с realistic). */
  lifestyle: { name: 'house-lifestyle', alt: 'Дом с благоустроенным участком: газон, дорожка из плит, берёзы' },
  /**
   * Подписи разнесённого вида. Координаты сняты с house-exploded.png;
   * при замене рендера их нужно перепроверить. Названия слоёв — по
   * материалам модели public/models/house.glb, требуют подтверждения.
   */
  explodedParts: [
    { label: 'Кровля — фальцевое покрытие', y: 12, edge: 80.5 },
    { label: 'Стропильная система', y: 27, edge: 79.5 },
    { label: 'Фасад, остекление, терраса', y: 44, edge: 80 },
    { label: 'Утеплитель — минеральная вата', y: 63, edge: 78.5 },
    { label: 'Каркас стен — строганая доска', y: 77, edge: 78 },
    { label: 'Платформа перекрытия', y: 88.5, edge: 78 },
    { label: 'Фундамент — монолитная плита', y: 95.5, edge: 77.5 },
  ] satisfies ExplodedPart[],
} as const

export const HERO_NAV = [
  { label: 'Технологии', href: '#technologies' },
  { label: 'Проекты', href: '#projects' },
  { label: 'О компании', href: '#about' },
  { label: 'Контакты', href: '#contact' },
] as const

/** Подписи технологий — из общего источника (data/technologies.ts). */
export const HERO_TECHNOLOGIES = TECHNOLOGIES.map((t) => t.label)

/** ЗАГЛУШКА: текст философии нужно утвердить. */
export const HERO_PHILOSOPHY = {
  kicker: 'Философия',
  text: 'Мы относимся к дому как к архитектуре, а не к набору материалов. Считаем свет, пропорции и каждый узел — чтобы через двадцать лет дом оставался таким же точным, как в день сдачи.',
} as const

/**
 * Architectural Blueprint. Подписи нейтральные: без цифр и характеристик,
 * которые нельзя подтвердить. Порядок — сверху вниз.
 */
export const BLUEPRINT_SCENES = ['Готовый дом', 'Архитектура', 'Конструкция', 'Exploded view'] as const

/** Слои 3D-модели (имена групп в house.glb) и смещение при разнесении, м. */
export const BLUEPRINT_MODEL_LAYERS = [
  { label: 'Кровельное покрытие', nodes: ['RoofCovering'], explode: 4.4 },
  { label: 'Основание кровли', nodes: ['RoofSheathing'], explode: 3.3 },
  { label: 'Стропильная система', nodes: ['RoofRafters'], explode: 2.2 },
  {
    label: 'Стены',
    nodes: ['WallFrame', 'WallInsulation', 'WallSheathing', 'ExteriorCladding', 'InteriorWalls', 'Windows', 'Doors'],
    explode: 0,
  },
  { label: 'Перекрытие', nodes: ['FloorStructure', 'Terrace'], explode: -1 },
  { label: 'Фундамент', nodes: ['Foundation'], explode: -2 },
] as const

/** Резервный режим (без WebGL / мобильные): подписи к house-exploded.png. */
export const BLUEPRINT_RENDER_PARTS = [
  { label: 'Кровельное покрытие', y: 12, edge: 80.5 },
  { label: 'Стропильная система', y: 27, edge: 79.5 },
  { label: 'Фасад и остекление', y: 44, edge: 80 },
  { label: 'Утепление стен', y: 63, edge: 78.5 },
  { label: 'Каркас стен', y: 77, edge: 78 },
  { label: 'Перекрытие', y: 88.5, edge: 78 },
  { label: 'Фундамент', y: 95.5, edge: 77.5 },
] satisfies ExplodedPart[]

/** Living Architecture: тексты сцены. */
export const LIVING_CONTENT = {
  title: 'Хорошо быть дома',
  lead: 'Создаём пространство, в котором начинается ваша история',
  primaryCta: { label: 'Построить свой дом', href: '#contact' },
  secondaryCta: { label: 'Смотреть проекты', href: '#projects' },
  statement: ['Красивый снаружи.', 'Продуманный внутри.'],
  technologies: {
    kicker: 'Технологии строительства',
    link: { label: 'Как мы строим', href: '#technologies' },
  },
} as const

/**
 * Deconstructed Architecture: 3D-сцена, управляемая скроллом.
 *
 * ВРЕМЕННЫЙ РЕСУРС: house-web.glb — облегчённая копия house.glb
 * (scripts/optimize-house-model.mjs). Модель годится для отладки сцены,
 * но не для финала: текстуры 512px, нет фасок, AO и детализации узлов.
 * Требования к финальной модели — в docs/hero-preview.md. Имена групп
 * (nodes) должны сохраниться.
 */
export const DECONSTRUCTED_MODEL = {
  src: '/models/house-web.glb',
  temporary: true,
} as const

/** Конструктивные элементы и их смещение в exploded view, м. Сверху вниз. */
export const DECONSTRUCTED_LAYERS = [
  { label: 'Кровля', nodes: ['RoofCovering', 'RoofSheathing'], explode: 4.4 },
  { label: 'Стропильная система', nodes: ['RoofRafters'], explode: 2.4 },
  {
    label: 'Стены',
    nodes: ['WallFrame', 'WallInsulation', 'WallSheathing', 'ExteriorCladding', 'InteriorWalls', 'Windows', 'Doors'],
    explode: 0,
  },
  { label: 'Перекрытия', nodes: ['FloorStructure', 'Terrace'], explode: -1.1 },
  { label: 'Фундамент', nodes: ['Foundation'], explode: -2.2 },
] as const

export const DECONSTRUCTED_CONTENT = {
  title: 'Архитектура вашей жизни',
  cta: { label: 'Обсудить строительство', href: '#contact' },
  /** Заглушка: формулировку подхода нужно утвердить с заказчиком. */
  approach: {
    kicker: 'Подход',
    text: 'Проектируем дом как единую систему: фундамент, стены, перекрытия и кровля продумываются вместе — до начала стройки.',
  },
  stages: ['Дом', 'Подход', 'Материалы', 'Конструкция', 'Технологии'],
  technologies: { kicker: 'Технологии строительства', link: { label: 'К технологиям', href: '#technologies' } },
} as const

/** Bold Editorial: тексты сцены. */
export const EDITORIAL_CONTENT = {
  caption: 'Архитектура. Строительство. Жизнь.',
  statement: 'Строим не квадратные метры. Строим дома',
  cta: { label: 'Обсудить проект', href: '#contact' },
  detailTitle: ['Продумано', 'до деталей'],
  scenes: ['Дом', 'Модель', 'Конструкция'],
} as const
