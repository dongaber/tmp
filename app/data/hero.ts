/**
 * Общие данные для всех концепций Hero.
 *
 * Все варианты получают одинаковые тексты и одинаковые ассеты, чтобы
 * сравнение было объективным: меняется только композиция и анимация.
 *
 * ВНИМАНИЕ: тексты и цифры — рабочие заглушки, их нужно утвердить
 * с заказчиком (см. docs/hero-preview.md).
 */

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
 * 3D-модели отсутствуют. Пока поле null, ни один вариант не выполняет
 * 3D-трансформацию дома — WebGL используется только для работы со светом
 * поверх фотографии (вариант Living).
 */
export const HERO_MODEL: { src: string } | null = null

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
