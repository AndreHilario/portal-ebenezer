import 'server-only'
import { getTenant, today } from './context'
import { hourLabel, longDate, rangeLabel, relativeDay } from './domain/dates'
import { compactRoles, isUpcoming, type Duty } from './domain/schedule'
import type { Tenant } from './domain/types'
import { dutiesFor } from './services/schedules'
import { myFavorites, myReminderKeys } from './services/member'
import type { DutyCardData } from '@/components/DutyCard'

/** Horários do serviço, por extenso: "às 9h" ou "às 9h e às 18h". */
export function timeLabel(d: Duty, tenant: Tenant): string | undefined {
  const periods = new Set(d.roles.map((r) => r.period))
  const t = tenant.settings.periodTimes
  const parts: string[] = []
  if (periods.has('morning')) parts.push(`às ${hourLabel(t.morning)}`)
  if (periods.has('night')) parts.push(`às ${hourLabel(t.night)}`)
  return parts.length ? parts.join(' e ') : undefined
}

export type MemberDuty = DutyCardData & { date: string; endDate?: string; past: boolean }

/** Monta os cards de escala do membro logado (futuras e passadas). */
export async function memberDutyCards(personId: string, opts: { upcomingOnly?: boolean } = {}): Promise<MemberDuty[]> {
  const tenant = await getTenant()
  const t = today(tenant)
  const [duties, favs, rems] = await Promise.all([dutiesFor(personId), myFavorites(), myReminderKeys()])
  const list = opts.upcomingOnly ? duties.filter((d) => isUpcoming(d, t)) : duties
  return list.map((d) => ({
    key: d.key,
    date: d.date,
    endDate: d.endDate,
    past: !isUpcoming(d, t),
    href: `/app/escala/${d.scheduleId}/${d.columnId}`,
    dateLabel: d.endDate ? `Semana de ${rangeLabel(d.date, d.endDate)}` : longDate(d.date),
    relative: d.endDate && d.date <= t && d.endDate >= t ? 'Esta semana' : relativeDay(d.date, t),
    ministryName: d.ministryName,
    ministryColor: d.ministryColor,
    ministryIcon: d.ministryIcon,
    roles: compactRoles(d.roles.map((r) => r.label)),
    timeLabel: timeLabel(d, tenant),
    note: d.note,
    favorite: favs.has(d.key),
    // lembrete ligado por padrão; a pessoa pode desligar por item
    reminder: !rems.has(d.key),
  }))
}

/**
 * Marcos "Até aqui": serviços já cumpridos (escala publicada, data passada).
 * Sem ranking: só a própria pessoa vê. Na Fase 2, a confirmação de presença refina a contagem.
 */
export function servedSummary(cards: MemberDuty[], period: string) {
  const done = cards.filter((c) => c.past && (c.date.startsWith(period) || (c.endDate ?? '').startsWith(period)))
  const ministries = [...new Map(done.map((c) => [c.ministryName, { name: c.ministryName, color: c.ministryColor, icon: c.ministryIcon }])).values()]
  return { count: done.length, ministries, items: done }
}
