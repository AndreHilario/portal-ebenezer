import { addDays, parseLocalDate, weekdayName } from './dates'
import type { LocalDate, ServiceTime } from './types'

/* Calendário dos compromissos fixos da igreja (puro: sem relógio, sem I/O). */

const isWeekly = (s: ServiceTime) => !s.repeat || s.repeat === 'weekly'

/** Quantas vezes o dia da semana `wd` aparece no mês da data. */
function countInMonth(date: LocalDate, wd: number): number {
  const d = parseLocalDate(date)
  const first = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1))
  const days = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()
  const offset = (wd - first.getUTCDay() + 7) % 7
  return Math.floor((days - 1 - offset) / 7) + 1
}

/** O compromisso acontece nesta data? */
export function occursOn(s: ServiceTime, date: LocalDate): boolean {
  const d = parseLocalDate(date)
  if (d.getUTCDay() !== s.weekday) return false
  if (isWeekly(s)) return true
  const nth = Math.ceil(d.getUTCDate() / 7) // 1ª, 2ª… ocorrência do dia no mês
  const total = countInMonth(date, s.weekday)
  const n = s.nth ?? 1
  if (s.repeat === 'monthly-five' && total < 5) return false
  return n === -1 ? nth === total : nth === n
}

/**
 * Compromissos de uma data, por horário. Um mensal no mesmo horário de um semanal
 * fica no lugar dele naquele dia.
 */
export function servicesOn(times: ServiceTime[], date: LocalDate): ServiceTime[] {
  const list = times.filter((s) => occursOn(s, date))
  const special = new Set(list.filter((s) => !isWeekly(s)).map((s) => s.time))
  return list.filter((s) => !isWeekly(s) || !special.has(s.time)).sort((a, b) => a.time.localeCompare(b.time))
}

/** Próximo dia com algum compromisso a partir de hoje (hoje só conta o que ainda não começou). */
export function nextServiceDay(times: ServiceTime[], today: LocalDate, nowHHMM: string, horizon = 70) {
  for (let i = 0; i < horizon; i++) {
    const day = addDays(today, i)
    const list = servicesOn(times, day).filter((s) => i > 0 || s.time >= nowHHMM)
    if (list.length) return { day, list }
  }
  return null
}

/** Próxima data deste compromisso (inclui hoje). */
export function nextOccurrence(s: ServiceTime, today: LocalDate, horizon = 400): LocalDate | null {
  for (let i = 0; i < horizon; i++) {
    const day = addDays(today, i)
    if (occursOn(s, day)) return day
  }
  return null
}

const MASC = new Set([0, 6]) // domingo e sábado
const ordinal = (n: number, wd: number) => (n === -1 ? (MASC.has(wd) ? 'último' : 'última') : `${n}${MASC.has(wd) ? 'º' : 'ª'}`)
const fullDay = (wd: number) => (MASC.has(wd) ? weekdayName(wd) : `${weekdayName(wd)}-feira`)

/** "Toda quinta-feira", "1ª terça-feira do mês", "3º domingo dos meses com 5 domingos". */
export function repeatLabel(s: ServiceTime): string {
  const day = fullDay(s.weekday)
  if (isWeekly(s)) return `${MASC.has(s.weekday) ? 'Todo' : 'Toda'} ${day}`
  const o = ordinal(s.nth ?? 1, s.weekday)
  if (s.repeat === 'monthly-five') {
    const plural = MASC.has(s.weekday) ? `${weekdayName(s.weekday)}s` : `${weekdayName(s.weekday)}s-feiras`
    return `${o} ${day} dos meses com 5 ${plural}`
  }
  return `${o} ${day} do mês`
}

export const isSpecial = (s: ServiceTime) => !isWeekly(s)
