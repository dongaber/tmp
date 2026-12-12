/**
 * Преимущества работы с компанией — единый источник для всех вариантов секции.
 *
 * Тексты — утверждённый контент, ничего сверх него:
 * - Постоплата — платите за результат.
 * - Рассрочка 0% от застройщика.
 * - Семейная ипотека — 6% на 30 лет.
 * - Льготная ипотека — 2%.
 * - Строго по проектной документации.
 * - Гарантия 5 лет.
 * - Премиальные материалы.
 *
 * disclaimer у финансовых условий пока пуст: юридические пояснения (условия
 * программ, банк-партнёр, ограничения) должна предоставить компания. Как только
 * поле заполнено, во всех вариантах появляется сноска.
 *
 * Изображения — ВРЕМЕННЫЕ: рендеры дома из Hero (см. docs/advantages-preview.md).
 */
import { HERO_HOUSE, renderSources } from '~/data/hero'
import type { Advantage, AdvantageCategory } from '~/types/advantage'
import type { ProjectImage } from '~/types/project'

function render(name: string, alt = ''): ProjectImage {
  const s = renderSources(name)
  return { src: s.fallback, avif: s.avif, webp: s.webp, width: HERO_HOUSE.width, height: HERO_HOUSE.height, alt, cutout: true }
}

export const ADVANTAGES: readonly Advantage[] = [
  {
    id: 'postpay',
    category: 'finance',
    title: 'Постоплата',
    description: 'Платите за результат',
    icon: 'postpay',
    image: render('house-lifestyle'),
  },
  {
    id: 'installment',
    category: 'finance',
    title: 'Рассрочка от застройщика',
    value: '0',
    unit: '%',
    icon: 'installment',
  },
  {
    id: 'family-mortgage',
    category: 'finance',
    title: 'Семейная ипотека',
    description: 'на 30 лет',
    value: '6',
    unit: '%',
    icon: 'mortgage',
  },
  {
    id: 'preferential-mortgage',
    category: 'finance',
    title: 'Льготная ипотека',
    value: '2',
    unit: '%',
    icon: 'mortgage',
  },
  {
    id: 'documentation',
    category: 'construction',
    title: 'Строго по проектной документации',
    icon: 'documents',
    image: render('house-wireframe'),
  },
  {
    id: 'warranty',
    category: 'construction',
    title: 'Гарантия',
    value: '5',
    unit: 'лет',
    icon: 'warranty',
    image: render('house-frame'),
  },
  {
    id: 'materials',
    category: 'construction',
    title: 'Премиальные материалы',
    icon: 'materials',
    image: render('house-realistic'),
  },
]

export const ADVANTAGE_CATEGORIES: readonly { id: AdvantageCategory; label: string }[] = [
  { id: 'finance', label: 'Финансы' },
  { id: 'construction', label: 'Строительство' },
]

/** Подписи секции. Заголовок — название секции из брифа; кикеры — служебные. */
export const ADVANTAGES_COPY = {
  kicker: 'Финансы и строительство',
  title: 'Преимущества работы с нами',
  notesLabel: 'Пояснения',
} as const

/**
 * Подача для варианта Bento (Architectural Bento): заголовки карточек
 * и шапка секции из брифа варианта. Условия и числа — из ADVANTAGES.
 */
export const ADVANTAGES_BENTO_COPY = {
  eyebrow: 'Наши преимущества',
  title: ['Строим дома.', 'Создаём уверенность'],
  lead: 'Продуманный подход к строительству — от финансовых условий до качества каждой детали',
  cards: {
    postpay: { headline: 'Сначала результат', caption: 'Постоплата — платите за результат' },
    installment: { caption: 'Рассрочка от застройщика' },
    'family-mortgage': { accent: 'до 30 лет', caption: 'Семейная ипотека' },
    'preferential-mortgage': { caption: 'Льготная ипотека' },
    documentation: { headline: 'Точность в каждой детали', caption: 'Строго по проектной документации' },
    warranty: { caption: 'Лет гарантии' },
    materials: { headline: 'Премиальные материалы' },
  } as Record<string, { headline?: string; caption?: string; accent?: string }>,
} as const

/**
 * Подача для варианта Monumental Numbers: типографический плакат
 * в три уровня. display — крупное слово вместо числа, caption — подпись.
 */
export const ADVANTAGES_MONUMENTAL_COPY = {
  eyebrow: 'Преимущества работы с нами',
  title: 'Уверенность в каждом решении',
  statement: ['Сначала результат.', 'Потом оплата.'],
  cards: {
    postpay: { caption: 'Постоплата — платите за результат' },
    installment: { caption: 'Рассрочка от застройщика' },
    'family-mortgage': { caption: 'Семейная ипотека до 30 лет' },
    'preferential-mortgage': { caption: 'Льготная ипотека' },
    warranty: { caption: 'Гарантия' },
    documentation: { display: 'По проекту', caption: 'Строго по проектной документации' },
    materials: { display: 'Премиальные', caption: 'Материалы' },
  } as Record<string, { display?: string; caption?: string }>,
} as const

/** Кадр из рендера: область в долях исходного изображения (x, y, ширина, высота). */
export interface RenderCrop {
  render: string
  x: number
  y: number
  w: number
  h: number
  alt?: string
}

/**
 * Подача для варианта Living Values: две смысловые части и кадры.
 * ВРЕМЕННЫЕ кадры — фрагменты рендеров дома из Hero (public/images/hero).
 * Для финала нужны фотографии: дом с деревянной отделкой при естественном
 * свете, лист проекта, деталь готового дома, фактура материалов.
 */
export const ADVANTAGES_LIVING_COPY = {
  eyebrow: 'Почему выбирают нас',
  title: 'Хороший дом начинается с доверия',
  lead: 'Комфортные условия сотрудничества и внимание к каждой детали строительства',
  parts: {
    finance: { num: '01', title: 'Строить проще' },
    construction: { num: '02', title: 'Строить с уверенностью' },
  },
  cards: {
    postpay: { caption: 'Платите за результат' },
    installment: { caption: 'Рассрочка от застройщика' },
    'family-mortgage': { caption: 'Семейная ипотека до 30\u00a0лет' },
    'preferential-mortgage': { caption: 'Льготная ипотека' },
    documentation: { caption: 'Строго по проектной документации' },
    warranty: { caption: 'Гарантия' },
    materials: { caption: 'Премиальные материалы' },
  } as Record<string, { caption?: string }>,
  /** Атмосферный кадр части 01. */
  financePhoto: {
    render: 'house-lifestyle',
    x: 0.08,
    y: 0.12,
    w: 0.42,
    h: 0.8,
    alt: 'Дом с деревянной обшивкой, панорамным остеклением и террасой в тёплом вечернем свете',
  } as RenderCrop,
  /** Кадры части 02 по id преимущества. Область за пределами 0…1 даёт поля вокруг изображения. */
  media: {
    // лист целиком с полями: область шире кадра на 5–8% с каждой стороны
    documentation: { render: 'house-wireframe', x: -0.05, y: -0.08, w: 1.1, h: 1.16 },
    warranty: { render: 'house-realistic', x: 0.6, y: 0.4, w: 0.2, h: 0.34 },
    materials: { render: 'house-frame', x: 0.32, y: 0.24, w: 0.26, h: 0.46 },
  } as Record<string, RenderCrop>,
} as const

/**
 * Подача для варианта Architectural Details.
 * Выноски НЕ указывают на конкретные узлы: преимущества не привязаны
 * к конструктивным элементам. Подсветка показывает дом целиком в другом
 * состоянии того же кадра (рендеры сняты одной камерой):
 * - documentation → линейный чертёж (wireframe) — «по проекту»;
 * - warranty → рамка вокруг всего дома — гарантия относится к дому в целом;
 * - materials → фотореалистичный рендер с отделкой.
 */
export const ADVANTAGES_ARCHITECTURAL_COPY = {
  eyebrow: 'Наш подход',
  title: 'Продумано до деталей',
  columns: {
    construction: 'Качество строительства',
    finance: 'Условия сотрудничества',
  },
  cards: {
    postpay: { accent: 'Постоплата', caption: 'Платите за результат' },
    installment: { caption: 'Рассрочка от застройщика' },
    'family-mortgage': { caption: 'Семейная ипотека до 30 лет' },
    'preferential-mortgage': { caption: 'Льготная ипотека' },
    documentation: { caption: 'Строго по проектной документации', highlight: 'wireframe' },
    warranty: { caption: 'Гарантия', highlight: 'bounds' },
    materials: { caption: 'Премиальные материалы', highlight: 'realistic' },
  } as Record<string, { accent?: string; caption?: string; highlight?: 'wireframe' | 'bounds' | 'realistic' }>,
} as const

/**
 * Подача для варианта Confidence: тёмный контрастный акцент.
 * Кадр — ВРЕМЕННЫЙ фрагмент рендера house-lifestyle (вечерний свет).
 */
export const ADVANTAGES_CONFIDENCE_COPY = {
  eyebrow: 'Преимущества',
  title: ['Ваш дом.', 'Ваша уверенность'],
  statement: ['Сначала строим.', 'Потом платите'],
  cards: {
    postpay: { caption: 'Постоплата — платите за результат' },
    installment: { caption: 'Рассрочка от застройщика' },
    'family-mortgage': { caption: 'Семейная ипотека до 30 лет' },
    'preferential-mortgage': { caption: 'Льготная ипотека' },
    documentation: { caption: 'Строго по проектной документации' },
    warranty: { caption: 'Гарантия' },
    materials: { caption: 'Премиальные материалы' },
  } as Record<string, { caption?: string }>,
  photo: {
    render: 'house-lifestyle',
    x: 0.06,
    y: 0.1,
    w: 0.56,
    h: 0.82,
    alt: 'Дом с деревянной обшивкой и панорамным остеклением в вечернем свете',
  } as RenderCrop,
} as const
