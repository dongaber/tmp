/**
 * Общая логика секции «Преимущества»: порядок, группы, сноски.
 * Варианты отличаются только композицией.
 */
import { computed, toValue, useId, type MaybeRefOrGetter } from 'vue'
import { ADVANTAGES, ADVANTAGE_CATEGORIES } from '~/data/advantages'
import type { Advantage, AdvantageCategory, AdvantageFootnote, AdvantageView } from '~/types/advantage'

export function useAdvantages(source?: MaybeRefOrGetter<readonly Advantage[] | undefined>) {
  const uid = useId()

  const items = computed<AdvantageView[]>(() => {
    let note = 0
    return (toValue(source) ?? ADVANTAGES).map((a, i) => ({
      ...a,
      index: i + 1,
      note: a.disclaimer ? ++note : undefined,
    }))
  })

  const groups = computed(() =>
    ADVANTAGE_CATEGORIES.map((c) => ({ ...c, items: items.value.filter((a) => a.category === c.id) })).filter(
      (g) => g.items.length > 0,
    ),
  )

  const byCategory = (id: AdvantageCategory) => items.value.filter((a) => a.category === id)

  const footnotes = computed<AdvantageFootnote[]>(() =>
    items.value
      .filter((a): a is AdvantageView & { note: number; disclaimer: string } => a.note !== undefined)
      .map((a) => ({ note: a.note, id: `${uid}-note-${a.note}`, text: a.disclaimer })),
  )

  /** id элемента сноски — для href у маркера и aria-describedby. */
  const noteId = (a: AdvantageView) => (a.note ? `${uid}-note-${a.note}` : undefined)
  const refId = (a: AdvantageView) => (a.note ? `${uid}-ref-${a.note}` : undefined)

  return { uid, items, groups, byCategory, footnotes, noteId, refId }
}

/** «0%», «5 лет»: неразрывный пробел перед словом, без пробела перед знаком. */
export function formatValue(a: Pick<Advantage, 'value' | 'unit'>) {
  if (!a.value) return ''
  if (!a.unit) return a.value
  return /^[%‰°]/.test(a.unit) ? `${a.value}${a.unit}` : `${a.value} ${a.unit}`
}

export const pad2 = (n: number) => String(n).padStart(2, '0')
