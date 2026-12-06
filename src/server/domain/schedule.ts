import { buildColumns, longDate, monthLabel, rangeLabel, shortDate } from './dates'
import type { Cell, Column, ID, LocalDate, Ministry, Period, Person, RowDef, Schedule, TenantMotto } from './types'

export const PERIOD_LABEL: Record<Period, string> = {
  morning: 'Manhã',
  night: 'Noite',
  week: 'Semana',
  day: 'Domingo',
}

export function cellsAt(schedule: Schedule, rowId: ID, columnId: ID): Cell[] {
  return schedule.cells
    .filter((c) => c.rowId === rowId && c.columnId === columnId)
    .sort((a, b) => a.index - b.index)
}

export function cellLabel(cell: Cell | undefined, people: Map<ID, Person>): string {
  if (!cell) return ''
  if (cell.personId) return people.get(cell.personId)?.name ?? '(removido)'
  return cell.text ?? ''
}

/** Uma participação de uma pessoa numa coluna de uma escala. */
export type Duty = {
  key: string // scheduleId:columnId
  scheduleId: ID
  columnId: ID
  ministryId: ID
  ministryName: string
  ministryColor: string
  ministryIcon: string
  date: LocalDate
  endDate?: LocalDate
  note?: string
  roles: { rowId: ID; label: string; period: Period }[]
}

export const dutyKey = (scheduleId: ID, columnId: ID) => `${scheduleId}:${columnId}`

export function dutiesOf(personId: ID, schedules: Schedule[], ministries: Map<ID, Ministry>): Duty[] {
  const out = new Map<string, Duty>()
  for (const s of schedules) {
    if (s.status !== 'published') continue
    const ministry = ministries.get(s.ministryId)
    for (const cell of s.cells) {
      if (cell.personId !== personId) continue
      const col = s.columns.find((c) => c.id === cell.columnId)
      const row = s.rows.find((r) => r.id === cell.rowId)
      if (!col || !row) continue
      const key = dutyKey(s.id, col.id)
      const duty =
        out.get(key) ??
        ({
          key,
          scheduleId: s.id,
          columnId: col.id,
          ministryId: s.ministryId,
          ministryName: ministry?.name ?? '',
          ministryColor: ministry?.color ?? '#888888',
          ministryIcon: ministry?.icon ?? 'users',
          date: col.date,
          endDate: col.endDate,
          note: col.note,
          roles: [],
        } satisfies Duty)
      if (!duty.roles.some((r) => r.rowId === row.id)) duty.roles.push({ rowId: row.id, label: row.label, period: row.period })
      out.set(key, duty)
    }
  }
  return [...out.values()].sort((a, b) => a.date.localeCompare(b.date))
}

/** Uma coluna é "futura ou em andamento" se termina hoje ou depois. */
export function isUpcoming(d: { date: LocalDate; endDate?: LocalDate }, today: LocalDate) {
  return (d.endDate ?? d.date) >= today
}

export type Conflict = { personId: ID; date: LocalDate; period: Period; labels: string[] }

/**
 * Detecta a mesma pessoa em mais de uma função no mesmo domingo e período
 * (manhã/noite), em qualquer escala do mês. É aviso, não bloqueio: na prática
 * alguém pode cantar e tocar ao mesmo tempo.
 */
export function findConflicts(schedules: Schedule[], ministries: Map<ID, Ministry>): Conflict[] {
  const seen = new Map<string, string[]>()
  for (const s of schedules) {
    const mName = ministries.get(s.ministryId)?.name ?? ''
    for (const cell of s.cells) {
      if (!cell.personId) continue
      const row = s.rows.find((r) => r.id === cell.rowId)
      const col = s.columns.find((c) => c.id === cell.columnId)
      if (!row || !col || (row.period !== 'morning' && row.period !== 'night')) continue
      const k = `${cell.personId}|${col.date}|${row.period}`
      const list = seen.get(k) ?? []
      list.push(`${mName}: ${row.label}`)
      seen.set(k, list)
    }
  }
  const out: Conflict[] = []
  for (const [k, labels] of seen) {
    if (labels.length < 2) continue
    const [personId, date, period] = k.split('|')
    out.push({ personId, date, period: period as Period, labels })
  }
  return out
}

/** Cria as colunas e linhas de uma nova escala a partir do modelo do ministério. */
export function newScheduleShape(ministry: Ministry, month: string, newId: () => string): Pick<Schedule, 'columns' | 'rows' | 'cells'> {
  return {
    columns: buildColumns(month, ministry.columnMode, newId),
    rows: ministry.rowTemplate.map((r) => ({ ...r })),
    cells: [],
  }
}

/** Duplica a escala anterior: mesmas linhas; células copiadas pela posição da coluna (1º domingo → 1º domingo). */
export function duplicateShape(prev: Schedule, ministry: Ministry, month: string, newId: () => string): Pick<Schedule, 'columns' | 'rows' | 'cells'> {
  const columns: Column[] = buildColumns(month, ministry.columnMode, newId)
  const cells: Cell[] = []
  prev.columns.forEach((pc, i) => {
    const nc = columns[i]
    if (!nc) return
    for (const c of prev.cells) if (c.columnId === pc.id) cells.push({ ...c, columnId: nc.id })
  })
  return { columns, rows: prev.rows.map((r) => ({ ...r })), cells }
}

export function coverage(s: Schedule): { filled: number; total: number } {
  let total = 0
  let filled = 0
  for (const row of s.rows) {
    if (row.kind !== 'person') continue
    for (const col of s.columns) {
      total += row.qty
      filled += Math.min(row.qty, cellsAt(s, row.id, col.id).filter((c) => c.personId || c.text).length)
    }
  }
  return { filled, total }
}

/** Texto pronto para colar no WhatsApp. */
export function whatsappText(
  s: Schedule,
  ministry: Ministry,
  people: Map<ID, Person>,
  url?: string,
  motto?: Pick<TenantMotto, 'enabled' | 'showInExports' | 'text' | 'reference'>,
): string {
  const lines: string[] = [`*${ministry.name.toUpperCase()} · ${monthLabel(s.month).toUpperCase()}*`, '']
  for (const col of s.columns) {
    const head = col.endDate ? `📅 *${rangeLabel(col.date, col.endDate)}*` : `📅 *${longDate(col.date)}*`
    lines.push(head + (col.note ? ` _(${col.note})_` : ''))
    for (const row of s.rows) {
      const names = cellsAt(s, row.id, col.id)
        .map((c) => cellLabel(c, people))
        .filter(Boolean)
      if (!names.length) continue
      lines.push(row.kind === 'text' ? `  🎵 ${row.label}: ${names.join(' · ')}` : `  • ${row.label}: ${names.join(', ')}`)
    }
    lines.push('')
  }
  if (s.notes) lines.push(s.notes, '')
  if (url) lines.push(`Veja no app: ${url}`)
  if (motto?.enabled && motto.showInExports) lines.push('', `_“${motto.text}”_ (${motto.reference})`)
  return lines.join('\n').trim()
}

/** ["Violão · manhã", "Violão · noite", "Som"] → ["Violão · manhã e noite", "Som"] */
export function compactRoles(labels: string[]): string[] {
  const groups = new Map<string, string[]>()
  for (const l of labels) {
    const [base, suffix] = l.split(' · ')
    const list = groups.get(base) ?? []
    if (suffix) list.push(suffix)
    groups.set(base, list)
  }
  return [...groups].map(([base, sfx]) => (sfx.length ? `${base} · ${sfx.join(' e ')}` : base))
}

export function columnTitle(col: Column): string {
  return col.endDate ? rangeLabel(col.date, col.endDate) : shortDate(col.date)
}

export function rowGroups(rows: RowDef[]): { label: string; rows: RowDef[] }[] {
  const team = rows.filter((r) => r.kind === 'person')
  const text = rows.filter((r) => r.kind === 'text')
  return [
    { label: 'Equipe', rows: team },
    ...(text.length ? [{ label: 'Repertório', rows: text }] : []),
  ]
}
