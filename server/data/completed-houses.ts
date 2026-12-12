/**
 * Реальные построенные дома компании.
 *
 * Пока пусто: данные должна предоставить компания вместе с согласиями
 * владельцев. Для каждого дома нужны:
 * - согласие владельца на публикацию дома (published);
 * - согласованная приблизительная точка (населённый пункт / район);
 * - точная точка — только с письменного разрешения (exactPublicationConsent);
 * - согласие на показ дома (visitAvailable);
 * - согласия авторов отзывов (consent.publish, consent.media).
 * Не заполняйте этот файл выдуманными домами, адресами, фото и отзывами.
 * Если данные будут жить в CRM/БД — замените импорт в server/api/completed-houses.get.ts.
 */
import type { CompletedHouseRecord } from '../utils/completed-houses'

export const COMPLETED_HOUSE_RECORDS: readonly CompletedHouseRecord[] = []
