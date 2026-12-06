import type { Column, LocalDate } from './types'

const pad = (n: number) => String(n).padStart(2, '0')

export function toLocalDate(d: Date): LocalDate {
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

/** Converte YYYY-MM-DD para um Date em UTC meia-noite (para aritmética de datas sem fuso). */
export function parseLocalDate(s: LocalDate): Date {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

export function addDays(s: LocalDate, days: number): LocalDate {
  const d = parseLocalDate(s)
  d.setUTCDate(d.getUTCDate() + days)
  return toLocalDate(d)
}

export function weekday(s: LocalDate): number {
  return parseLocalDate(s).getUTCDay()
}

/** "Hoje" no fuso do tenant. */
export function todayIn(timezone: string, now: Date): LocalDate {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
  return parts // en-CA → YYYY-MM-DD
}

export function sundaysOfMonth(month: string): LocalDate[] {
  const [y, m] = month.split('-').map(Number)
  const out: LocalDate[] = []
  const d = new Date(Date.UTC(y, m - 1, 1))
  while (d.getUTCMonth() === m - 1) {
    if (d.getUTCDay() === 0) out.push(toLocalDate(d))
    d.setUTCDate(d.getUTCDate() + 1)
  }
  return out
}

/** Colunas da escala: domingos do mês, ou semanas (domingo a sábado) que começam no mês. */
export function buildColumns(month: string, mode: 'sundays' | 'weeks', newId: () => string): Column[] {
  return sundaysOfMonth(month).map((date) =>
    mode === 'weeks' ? { id: newId(), date, endDate: addDays(date, 6) } : { id: newId(), date },
  )
}

export function nextMonth(month: string, delta = 1): string {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + delta, 1))
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`
}

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const WEEKDAYS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
const WEEKDAYS_SHORT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number)
  return `${capitalize(MONTHS[m - 1])} de ${y}`
}

/** "2026-12" → "dez/2026" */
export function shortMonth(month: string): string {
  const [y, m] = month.split('-').map(Number)
  return `${MONTHS[m - 1].slice(0, 3)}/${y}`
}

export function weekdayName(n: number, short = false) {
  return (short ? WEEKDAYS_SHORT : WEEKDAYS)[n]
}

/** "dom, 06/12" */
export function shortDate(s: LocalDate): string {
  const d = parseLocalDate(s)
  return `${WEEKDAYS_SHORT[d.getUTCDay()]}, ${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}`
}

/** "Domingo, 6 de dezembro" */
export function longDate(s: LocalDate): string {
  const d = parseLocalDate(s)
  return `${capitalize(WEEKDAYS[d.getUTCDay()])}, ${d.getUTCDate()} de ${MONTHS[d.getUTCMonth()]}`
}

/** "06 a 12/12" */
export function rangeLabel(start: LocalDate, end?: LocalDate): string {
  if (!end) return shortDate(start)
  const a = parseLocalDate(start)
  const b = parseLocalDate(end)
  return `${pad(a.getUTCDate())}/${pad(a.getUTCMonth() + 1)} a ${pad(b.getUTCDate())}/${pad(b.getUTCMonth() + 1)}`
}

export function daysBetween(a: LocalDate, b: LocalDate): number {
  return Math.round((parseLocalDate(b).getTime() - parseLocalDate(a).getTime()) / 86_400_000)
}

/** "Hoje", "Amanhã", "Em 3 dias", "Há 2 dias" */
export function relativeDay(target: LocalDate, today: LocalDate): string {
  const n = daysBetween(today, target)
  if (n === 0) return 'Hoje'
  if (n === 1) return 'Amanhã'
  if (n === -1) return 'Ontem'
  if (n > 1) return n < 7 ? `Em ${n} dias` : n < 14 ? 'Semana que vem' : `Em ${Math.round(n / 7)} semanas`
  return `Há ${-n} dias`
}

/** "09:00" → "9h", "18:30" → "18h30" */
export function hourLabel(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number)
  return m ? `${h}h${String(m).padStart(2, '0')}` : `${h}h`
}

/** "Domingo, 14 de dezembro, às 9h" */
export function fullDateTime(date: LocalDate, hhmm?: string): string {
  return hhmm ? `${longDate(date)}, às ${hourLabel(hhmm)}` : longDate(date)
}

export const monthName = (m: number) => MONTHS[m - 1]
