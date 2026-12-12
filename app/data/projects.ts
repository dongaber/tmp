/**
 * Единый источник проектов домов: секция «Проекты» (все шесть вариантов),
 * каталог /projects и страницы /projects/[slug].
 *
 * ВНИМАНИЕ: ДЕМО-ДАННЫЕ.
 * - Названия, площади, состав помещений и описания — рабочие заглушки,
 *   их нужно заменить реальными проектами компании.
 * - Цены намеренно не заполнены: фиктивные цены, сроки и гарантии
 *   не показываются как данные компании. Без цены интерфейс пишет
 *   «Стоимость по запросу».
 * - ВРЕМЕННЫЕ ИЗОБРАЖЕНИЯ: фотографий проектов пока нет, все карточки
 *   используют рендеры одного дома (public/images/hero) в разных состояниях.
 *   Планировок нет — floorPlanImage не заполнен. Требования к финальным
 *   ассетам — в docs/projects-preview.md.
 */
import type { HouseProject, ProjectImage } from '~/types/project'
import { HERO_HOUSE, renderSources } from '~/data/hero'

export { TECHNOLOGIES, technologyInfo, isTechnology } from '~/data/technologies'

/** Сколько проектов показывает секция на главной; остальные — в каталоге. */
export const PROJECTS_HOME_LIMIT = 6

export const CATALOG_PATH = '/projects'

export const PROJECTS_COPY = {
  kicker: 'Проекты',
  all: 'Все проекты',
  catalog: 'Весь каталог',
  open: 'Смотреть проект',
  priceOnRequest: 'Стоимость по запросу',
  empty: {
    title: 'В этой категории пока нет проектов',
    /** Пустой весь набор — например, каталог ещё не заполнен. */
    titleAll: 'Проекты скоро появятся',
    text: 'Покажем похожие решения или спроектируем дом под вашу задачу.',
    reset: 'Показать все проекты',
  },
  consult: { label: 'Обсудить свой проект', href: '#contact' },
} as const

/* ---------- Временные изображения ---------- */

type RenderName = 'house-realistic' | 'house-lifestyle' | 'house-clay' | 'house-frame' | 'house-wireframe' | 'house-exploded'

function render(name: RenderName, alt: string, focus?: string): ProjectImage {
  const s = renderSources(name)
  return {
    src: s.fallback,
    avif: s.avif,
    webp: s.webp,
    width: HERO_HOUSE.width,
    height: HERO_HOUSE.height,
    alt,
    focus,
    cutout: true,
  }
}

const img = {
  realistic: (title: string, focus?: string) => render('house-realistic', `Дом «${title}»: фасад с террасой`, focus),
  lifestyle: (title: string, focus?: string) => render('house-lifestyle', `Дом «${title}» на участке`, focus),
  clay: (title: string, focus?: string) => render('house-clay', `Дом «${title}»: архитектурная модель`, focus),
  frame: (title: string, focus?: string) => render('house-frame', `Дом «${title}»: несущий каркас`, focus),
  wireframe: (title: string, focus?: string) => render('house-wireframe', `Дом «${title}»: каркасная модель`, focus),
  exploded: (title: string) => render('house-exploded', `Дом «${title}»: конструкция по слоям`),
}

const gallery = (title: string) => [img.realistic(title), img.clay(title), img.frame(title), img.exploded(title)]

/* ---------- Проекты (демо) ---------- */

export const HOUSE_PROJECTS: readonly HouseProject[] = [
  {
    id: 'p-olha',
    slug: 'olha',
    title: 'Ольха',
    technology: 'timber-frame',
    area: 142,
    floors: 1,
    bedrooms: 3,
    bathrooms: 2,
    description: 'Одноэтажный дом с панорамным остеклением гостиной и крытой террасой. Общая зона со вторым светом, спальни — в тихом крыле.',
    coverImage: img.lifestyle('Ольха'),
    renderImage: img.realistic('Ольха'),
    gallery: gallery('Ольха'),
    featured: true,
    tags: ['Терраса', 'Второй свет', 'Панорамное остекление'],
  },
  {
    id: 'p-yasen',
    slug: 'yasen',
    title: 'Ясень',
    technology: 'solid-timber',
    area: 176,
    floors: 2,
    bedrooms: 4,
    bathrooms: 2,
    description: 'Дом из строганого бруса для большой семьи: гостиная с камином на первом этаже, четыре спальни на втором.',
    coverImage: img.clay('Ясень', '45% 55%'),
    renderImage: img.realistic('Ясень'),
    gallery: gallery('Ясень'),
    featured: true,
    tags: ['Камин', 'Два этажа', 'Гардеробные'],
  },
  {
    id: 'p-skandi',
    slug: 'skandi-98',
    title: 'Сканди 98',
    technology: 'timber-frame',
    area: 98,
    floors: 1,
    bedrooms: 2,
    bathrooms: 1,
    description: 'Компактный дом для постоянного проживания: кухня-гостиная с выходом на террасу и две изолированные спальни.',
    coverImage: img.realistic('Сканди 98', '30% 60%'),
    renderImage: img.realistic('Сканди 98'),
    gallery: gallery('Сканди 98'),
    featured: false,
    tags: ['Компактный', 'Терраса'],
  },
  {
    id: 'p-kamen',
    slug: 'kamen',
    title: 'Камень',
    technology: 'aerated-concrete',
    area: 154,
    floors: 1,
    bedrooms: 3,
    bathrooms: 2,
    description: 'Одноэтажный дом из газосиликатного блока с котельной, кладовой и мастер-спальней с собственной ванной.',
    coverImage: img.wireframe('Камень', '55% 50%'),
    renderImage: img.clay('Камень'),
    gallery: gallery('Камень'),
    featured: false,
    tags: ['Мастер-спальня', 'Котельная'],
  },
  {
    id: 'p-bereg',
    slug: 'bereg',
    title: 'Берег',
    technology: 'timber-frame',
    area: 124,
    floors: 1,
    bedrooms: 3,
    bathrooms: 1,
    description: 'Дом для отдыха у воды: большая терраса, свободная планировка и кухня-гостиная с видом на участок.',
    coverImage: img.lifestyle('Берег', '70% 60%'),
    renderImage: img.realistic('Берег'),
    gallery: gallery('Берег'),
    featured: false,
    tags: ['Терраса', 'Свободная планировка'],
  },
  {
    id: 'p-kedr',
    slug: 'kedr',
    title: 'Кедр',
    technology: 'solid-timber',
    area: 210,
    floors: 2,
    bedrooms: 5,
    bathrooms: 3,
    description: 'Двухэтажный дом из бруса с сауной, гостевой спальней на первом этаже и балконом над террасой.',
    coverImage: img.frame('Кедр', '40% 55%'),
    renderImage: img.clay('Кедр'),
    gallery: gallery('Кедр'),
    featured: false,
    tags: ['Сауна', 'Балкон', 'Гостевая спальня'],
  },
  {
    id: 'p-lipa',
    slug: 'lipa',
    title: 'Липа',
    technology: 'timber-frame',
    area: 116,
    floors: 1,
    bedrooms: 2,
    bathrooms: 2,
    description: 'Светлый дом с кабинетом, двумя санузлами и кухней-гостиной, выходящей на две стороны участка.',
    coverImage: img.realistic('Липа', '75% 55%'),
    renderImage: img.realistic('Липа'),
    gallery: gallery('Липа'),
    featured: false,
    tags: ['Кабинет', 'Сквозная гостиная'],
  },
  {
    id: 'p-sosny',
    slug: 'sosny',
    title: 'Сосны',
    technology: 'timber-frame',
    area: 168,
    floors: 2,
    bedrooms: 4,
    bathrooms: 2,
    description: 'Дом с мансардным этажом: общая зона и гостевая спальня внизу, детские и мастер-спальня наверху.',
    coverImage: img.clay('Сосны', '60% 50%'),
    renderImage: img.realistic('Сосны'),
    gallery: gallery('Сосны'),
    featured: false,
    tags: ['Мансарда', 'Детские'],
  },
]

export function findProject(slug: string): HouseProject | undefined {
  return HOUSE_PROJECTS.find((p) => p.slug === slug)
}
