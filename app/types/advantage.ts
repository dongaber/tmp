/**
 * Модель преимущества — единая для всех вариантов секции «Преимущества».
 */
import type { ProjectImage } from '~/types/project'

export type AdvantageCategory = 'finance' | 'construction'

/** Линейные пиктограммы (AdvantageGlyph.vue). */
export type AdvantageIcon = 'postpay' | 'installment' | 'mortgage' | 'documents' | 'warranty' | 'materials'

export interface Advantage {
  id: string
  category: AdvantageCategory
  title: string
  /** Только утверждённая формулировка; нет текста — поле не заполняется. */
  description?: string
  /** Число для крупной подачи: «0», «6», «5». */
  value?: string
  /** Единица к value: «%», «лет». */
  unit?: string
  image?: ProjectImage
  icon: AdvantageIcon
  /**
   * Юридическое пояснение (финансовые условия). Выводится сноской:
   * маркер у заголовка + текст внизу секции.
   */
  disclaimer?: string
}

/** Преимущество с номером сноски, если у него есть пояснение. */
export interface AdvantageView extends Advantage {
  /** Порядковый номер в секции, с 1. */
  index: number
  /** Номер сноски (1, 2…) или undefined. */
  note?: number
}

export interface AdvantageFootnote {
  note: number
  id: string
  text: string
}
