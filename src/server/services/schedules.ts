import 'server-only'
import { randomUUID } from 'node:crypto'
import { assertCan, can, isChurchAdmin, ledMinistryIds } from '../domain/permissions'
import { monthLabel } from '../domain/dates'
import { coverage, duplicateShape, dutiesOf, findConflicts, newScheduleShape } from '../domain/schedule'
import type { Cell, ID, Ministry, Schedule } from '../domain/types'
import { audit, ctx, db, now } from './base'
import { notifyPeople } from './member'

const shortId = () => randomUUID().slice(0, 8)

/** Escalas visíveis: publicadas para todos; rascunhos só para quem pode editar. */
export async function listSchedules(filter: { month?: string; ministryId?: ID } = {}) {
  const c = await ctx()
  const all = await db().list(c.tenant.id, 'schedules', (s) =>
    (!filter.month || s.month === filter.month) && (!filter.ministryId || s.ministryId === filter.ministryId),
  )
  return all.filter((s) => s.status === 'published' || can(c.actor, 'schedule.edit', { ministryId: s.ministryId }))
}

export async function getSchedule(id: ID): Promise<Schedule | null> {
  const c = await ctx()
  const s = await db().get(c.tenant.id, 'schedules', id)
  if (!s) return null
  if (s.status !== 'published' && !can(c.actor, 'schedule.edit', { ministryId: s.ministryId })) return null
  return s
}

/** Escalas que o ator pode editar (painel admin). */
export async function listEditableSchedules() {
  const c = await ctx()
  assertCan(c.actor, 'admin.access')
  const all = await db().list(c.tenant.id, 'schedules')
  const led = ledMinistryIds(c.actor)
  return all
    .filter((s) => isChurchAdmin(c.actor) || led.includes(s.ministryId))
    .map((s) => ({ ...s, coverage: coverage(s) }))
    .sort((a, b) => b.month.localeCompare(a.month))
}

export async function createSchedule(ministryId: ID, month: string, duplicateFrom?: ID): Promise<Schedule> {
  const c = await ctx()
  assertCan(c.actor, 'schedule.edit', { ministryId })
  const t = c.tenant.id
  const ministry = await db().get(t, 'ministries', ministryId)
  if (!ministry) throw new Error('Ministério não encontrado')
  const exists = await db().find(t, 'schedules', (s) => s.ministryId === ministryId && s.month === month)
  if (exists) throw new Error(`Já existe a escala de ${ministry.name} em ${monthLabel(month)}.`)
  let shape = newScheduleShape(ministry, month, shortId)
  if (duplicateFrom) {
    const prev = await db().get(t, 'schedules', duplicateFrom)
    if (prev && prev.ministryId === ministryId) shape = duplicateShape(prev, ministry, month, shortId)
  }
  const s = await db().insert(t, 'schedules', {
    ministryId,
    month,
    title: '',
    status: 'draft',
    notes: '',
    updatedAt: now().toISOString(),
    ...shape,
  })
  await audit(c, 'create', 'schedule', s.id)
  return s
}

async function editable(id: ID) {
  const c = await ctx()
  const s = await db().get(c.tenant.id, 'schedules', id)
  if (!s) throw new Error('Escala não encontrada')
  assertCan(c.actor, 'schedule.edit', { ministryId: s.ministryId })
  return { c, s }
}

/** Grava os valores de uma célula (linha × coluna), na ordem dos índices. */
export async function setCellValues(scheduleId: ID, rowId: ID, columnId: ID, values: { personId?: ID; text?: string }[]) {
  const { c, s } = await editable(scheduleId)
  const row = s.rows.find((r) => r.id === rowId)
  if (!row || !s.columns.some((col) => col.id === columnId)) throw new Error('Célula inválida')
  const clean = values
    .map((v) => ({ personId: v.personId || undefined, text: v.text?.trim() || undefined }))
    .filter((v) => v.personId || v.text)
    .slice(0, row.qty)
  if (row.kind === 'text' && clean.some((v) => v.personId)) throw new Error('Linha de repertório aceita só texto')
  if (row.kind === 'person' && !row.allowsGuests && clean.some((v) => v.text)) throw new Error('Esta linha não aceita convidados')
  const cells: Cell[] = s.cells.filter((x) => !(x.rowId === rowId && x.columnId === columnId))
  clean.forEach((v, index) => cells.push({ rowId, columnId, index, ...v }))
  await db().update(c.tenant.id, 'schedules', scheduleId, { cells, updatedAt: now().toISOString() })
}

export async function setColumnNote(scheduleId: ID, columnId: ID, note: string) {
  const { c, s } = await editable(scheduleId)
  const columns = s.columns.map((col) => (col.id === columnId ? { ...col, note: note.trim() || undefined } : col))
  await db().update(c.tenant.id, 'schedules', scheduleId, { columns, updatedAt: now().toISOString() })
}

export async function addColumn(scheduleId: ID, date: string, endDate?: string) {
  const { c, s } = await editable(scheduleId)
  if (s.columns.some((col) => col.date === date)) throw new Error('Essa data já está na escala')
  const columns = [...s.columns, { id: shortId(), date, endDate }].sort((a, b) => a.date.localeCompare(b.date))
  await db().update(c.tenant.id, 'schedules', scheduleId, { columns, updatedAt: now().toISOString() })
}

export async function removeColumn(scheduleId: ID, columnId: ID) {
  const { c, s } = await editable(scheduleId)
  await db().update(c.tenant.id, 'schedules', scheduleId, {
    columns: s.columns.filter((col) => col.id !== columnId),
    cells: s.cells.filter((x) => x.columnId !== columnId),
    updatedAt: now().toISOString(),
  })
}

export async function setScheduleNotes(scheduleId: ID, notes: string) {
  const { c } = await editable(scheduleId)
  await db().update(c.tenant.id, 'schedules', scheduleId, { notes: notes.trim(), updatedAt: now().toISOString() })
}

export async function publishSchedule(scheduleId: ID, publish: boolean) {
  const { c, s } = await editable(scheduleId)
  assertCan(c.actor, 'schedule.publish', { ministryId: s.ministryId })
  const wasPublished = s.status === 'published'
  await db().update(c.tenant.id, 'schedules', scheduleId, {
    status: publish ? 'published' : 'draft',
    publishedAt: publish ? now().toISOString() : s.publishedAt,
  })
  if (publish) {
    const ministry = await db().get(c.tenant.id, 'ministries', s.ministryId)
    const ids = [...new Set(s.cells.map((x) => x.personId).filter(Boolean) as ID[])]
    const label = `${ministry?.name ?? 'Escala'} · ${monthLabel(s.month)}`
    await notifyPeople(c.tenant.id, ids, {
      title: wasPublished ? `Escala atualizada: ${label}` : `Escala publicada: ${label}`,
      body: 'Confira suas datas e funções no app.',
      href: '/app',
    })
  }
  await audit(c, publish ? 'publish' : 'unpublish', 'schedule', scheduleId)
}

export async function deleteSchedule(scheduleId: ID) {
  const { c } = await editable(scheduleId)
  await db().remove(c.tenant.id, 'schedules', scheduleId)
  await db().removeWhere(c.tenant.id, 'favorites', (f) => f.key.startsWith(`${scheduleId}:`))
  await db().removeWhere(c.tenant.id, 'reminderToggles', (f) => f.key.startsWith(`${scheduleId}:`))
  await audit(c, 'delete', 'schedule', scheduleId)
}

/** Conflitos (mesma pessoa em duas funções no mesmo período) no mês. */
export async function conflictsForMonth(month: string) {
  const c = await ctx()
  const [schedules, ministries] = await Promise.all([
    db().list(c.tenant.id, 'schedules', (s) => s.month === month),
    db().list(c.tenant.id, 'ministries'),
  ])
  return findConflicts(schedules, new Map(ministries.map((m) => [m.id, m])))
}

/** Participações publicadas de uma pessoa. */
export async function dutiesFor(personId: ID) {
  const c = await ctx()
  const [schedules, ministries] = await Promise.all([
    db().list(c.tenant.id, 'schedules', (s) => s.status === 'published'),
    db().list(c.tenant.id, 'ministries'),
  ])
  return dutiesOf(personId, schedules, new Map<ID, Ministry>(ministries.map((m) => [m.id, m])))
}
