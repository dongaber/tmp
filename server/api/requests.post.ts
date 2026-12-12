/**
 * POST /api/requests — заявки с сайта.
 *
 * Сейчас поддержан тип completed_house_visit (запись на просмотр готового дома).
 * Заявка пересылается во внешнюю систему (CRM/почта) по приватному адресу
 * NUXT_LEADS_WEBHOOK_URL — он есть только на сервере. Пока адрес не настроен,
 * production честно отвечает 503, чтобы заявки не терялись молча;
 * заявки со стенда на демо-данных принимаются без отправки (demo: true).
 *
 * Сервер не подтверждает визит: менеджер связывается с клиентом сам.
 */
import {
  COMPLETED_HOUSE_VISIT,
  type CompletedHouseVisitRequest,
  type LeadResponse,
} from '#shared/types/completed-house'
import { COMPLETED_HOUSE_RECORDS } from '../data/completed-houses'
import { COMPLETED_HOUSE_DEMO_RECORDS } from '../data/completed-houses.demo'

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export default defineEventHandler(async (event): Promise<LeadResponse> => {
  const body = (await readBody<Record<string, unknown>>(event)) ?? {}

  // ловушка для ботов: скрытое поле должно остаться пустым
  if (str(body.website, 200)) return { ok: true, demo: false }

  if (body.type !== COMPLETED_HOUSE_VISIT) throw createError({ statusCode: 400, statusMessage: 'Unknown request type' })

  const demo = body.demo === true && demoAllowed()
  const records = demo ? COMPLETED_HOUSE_DEMO_RECORDS : COMPLETED_HOUSE_RECORDS
  const house = records.find((r) => r.published && r.id === body.completedHouseId)
  if (!house) throw createError({ statusCode: 422, statusMessage: 'Unknown house' })
  if (!house.visitAvailable) throw createError({ statusCode: 422, statusMessage: 'Visits are not available' })

  const name = str(body.name, 120)
  const phone = str(body.phone, 40)
  const digits = phone.replace(/\D/g, '')
  const preferredDate = /^\d{4}-\d{2}-\d{2}$/.test(str(body.preferredDate, 10)) ? str(body.preferredDate, 10) : undefined
  const comment = str(body.comment, 2000) || undefined

  if (!name) throw createError({ statusCode: 422, statusMessage: 'Name is required' })
  if (digits.length < 10 || digits.length > 15) throw createError({ statusCode: 422, statusMessage: 'Invalid phone' })
  if (body.consent !== true) throw createError({ statusCode: 422, statusMessage: 'Consent is required' })

  const lead: CompletedHouseVisitRequest = {
    type: COMPLETED_HOUSE_VISIT,
    completedHouseId: house.id,
    name,
    phone,
    preferredDate,
    comment,
    consent: true,
  }

  if (demo) return { ok: true, demo: true }

  const webhook = useRuntimeConfig(event).leadsWebhookUrl
  if (!webhook) throw createError({ statusCode: 503, statusMessage: 'Lead delivery is not configured' })

  await $fetch(webhook, {
    method: 'POST',
    body: { ...lead, completedHouseTitle: house.title, receivedAt: new Date().toISOString() },
  })
  return { ok: true, demo: false }
})
