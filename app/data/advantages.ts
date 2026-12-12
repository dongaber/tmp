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
