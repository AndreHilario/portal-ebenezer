'use client'

import { useEffect, useMemo, useState, useTransition } from 'react'
import clsx from 'clsx'
import { AlertTriangle, CalendarPlus, Check, MessageCircle, Plus, Search, Send, Trash2, Undo2, UserRound, X } from 'lucide-react'
import { Sheet } from '@/components/ui/Sheet'
import { Toggle } from '@/components/ui/Form'
import { CopyButton } from '@/components/CopyButton'
import { addDays, longDate, rangeLabel } from '@/server/domain/dates'
import { columnTitle } from '@/server/domain/schedule'
import type { Cell, Column, RowDef, Schedule } from '@/server/domain/types'
import {
  addColumnAction, deleteScheduleAction, publishAction, removeColumnAction, setCellAction, setColumnNoteAction, setNotesAction,
} from '../../actions'

export type Candidate = { id: string; name: string; functionIds: string[]; categoryIds: string[]; inMinistry: boolean }

type Props = {
  schedule: Schedule
  ministryName: string
  candidates: Candidate[]
  busyElsewhere: Record<string, string[]>
  canPublish: boolean
  whatsapp: string
  /** Salas/equipes usadas nas linhas (filtro do quadro "Por pessoa"). */
  categories: { id: string; name: string }[]
}

type Value = { personId?: string; text?: string }

export function ScheduleEditor({ schedule, ministryName, candidates, busyElsewhere, canPublish, whatsapp, categories }: Props) {
  const [cells, setCells] = useState<Cell[]>(schedule.cells)
  const [view, setView] = useState<'datas' | 'pessoas' | 'tabela'>('datas')
  const [personDay, setPersonDay] = useState<{ personId: string; col: Column } | null>(null)
  const [editing, setEditing] = useState<{ row: RowDef; col: Column } | null>(null)
  const [editingCol, setEditingCol] = useState<Column | null>(null)
  const [menu, setMenu] = useState<'whatsapp' | 'add' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [pending, start] = useTransition()

  // sincroniza quando o servidor devolve uma versão nova
  useEffect(() => setCells(schedule.cells), [schedule.updatedAt, schedule.cells])

  const people = useMemo(() => new Map(candidates.map((c) => [c.id, c])), [candidates])
  const at = (rowId: string, colId: string) =>
    cells.filter((c) => c.rowId === rowId && c.columnId === colId).sort((a, b) => a.index - b.index)
  const label = (c: Cell) => (c.personId ? people.get(c.personId)?.name ?? '(removido)' : c.text ?? '')

  /** quantas vezes cada pessoa já está nesta escala (para distribuir com justiça) */
  const load = useMemo(() => {
    const m = new Map<string, number>()
    for (const c of cells) if (c.personId) m.set(c.personId, (m.get(c.personId) ?? 0) + 1)
    return m
  }, [cells])

  /** conflitos: pessoa em 2+ funções no mesmo domingo/período (nesta ou em outras escalas) */
  const conflictOf = (personId: string, col: Column, row: RowDef): string[] => {
    if (row.period !== 'morning' && row.period !== 'night') return []
    const here = schedule.rows
      .filter((r) => r.id !== row.id && r.period === row.period)
      .filter((r) => at(r.id, col.id).some((c) => c.personId === personId))
      .map((r) => `${ministryName}: ${r.label}`)
    return [...here, ...(busyElsewhere[`${personId}|${col.date}|${row.period}`] ?? [])]
  }

  const run = (fn: () => Promise<{ ok: boolean; message?: string }>, okMsg?: string) =>
    start(async () => {
      setError(null)
      const r = await fn()
      if (!r.ok) setError(r.message ?? 'Algo deu errado.')
      else if (okMsg || r.message) setInfo(okMsg ?? r.message ?? null)
    })

  const save = (row: RowDef, col: Column, values: Value[]) => {
    const clean = values.filter((v) => v.personId || v.text?.trim()).slice(0, row.qty)
    setCells((prev) => [
      ...prev.filter((c) => !(c.rowId === row.id && c.columnId === col.id)),
      ...clean.map((v, index) => ({ rowId: row.id, columnId: col.id, index, ...v })),
    ])
    run(() => setCellAction(schedule.id, row.id, col.id, clean))
  }

  const filledPersonSlots = schedule.rows
    .filter((r) => r.kind === 'person')
    .reduce((acc, r) => acc + schedule.columns.reduce((a, c) => a + Math.min(r.qty, at(r.id, c.id).length), 0), 0)
  const totalPersonSlots = schedule.rows.filter((r) => r.kind === 'person').reduce((a, r) => a + r.qty * schedule.columns.length, 0)

  return (
    <div>
      {/* barra de status e ações */}
      <div className="card mb-4 flex flex-wrap items-center gap-2 p-3">
        <span
          className={clsx(
            'rounded-full border-2 px-3 py-1 text-subhead font-bold',
            schedule.status === 'published' ? 'border-success text-success' : 'border-warning bg-warning-soft text-warning',
          )}
        >
          {schedule.status === 'published' ? 'Publicada' : 'Rascunho'}
        </span>
        <span className="flex items-center gap-2 text-subhead font-semibold tabular">
          <span className="h-2 w-16 overflow-hidden rounded-full bg-surface-2" aria-hidden>
            <span className="block h-full rounded-full bg-accent" style={{ width: `${totalPersonSlots ? (filledPersonSlots / totalPersonSlots) * 100 : 0}%` }} />
          </span>
          {filledPersonSlots} de {totalPersonSlots} vagas
        </span>
        <span className="flex-1" />
        <button type="button" className="btn btn-tinted btn-sm" onClick={() => setMenu('whatsapp')}>
          <MessageCircle size={16} aria-hidden /> WhatsApp
        </button>
        {canPublish &&
          (schedule.status === 'published' ? (
            <>
              <button type="button" className="btn btn-filled btn-sm" disabled={pending} onClick={() => run(() => publishAction(schedule.id, true), 'Alterações publicadas e escalados notificados.')}>
                <Send size={16} aria-hidden /> Republicar
              </button>
              <button type="button" className="btn btn-plain btn-sm" disabled={pending} onClick={() => run(() => publishAction(schedule.id, false))}>
                <Undo2 size={16} aria-hidden /> Rascunho
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-filled btn-sm" disabled={pending} onClick={() => run(() => publishAction(schedule.id, true))}>
              <Send size={16} aria-hidden /> Publicar
            </button>
          ))}
      </div>

      {(error || info) && (
        <div
          role={error ? 'alert' : 'status'}
          className={clsx('mb-3 flex items-start gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-subhead', error ? 'bg-danger/10 text-danger' : 'bg-accent-soft text-on-accent-soft')}
        >
          <span className="flex-1">{error ?? info}</span>
          <button type="button" onClick={() => (setError(null), setInfo(null))} aria-label="Fechar">
            <X size={16} />
          </button>
        </div>
      )}

      {schedule.status === 'published' && (
        <p className="mb-3 text-footnote text-fg-2">
          A escala está publicada: as alterações já aparecem para os membros. Use “Republicar” para notificar os escalados das mudanças.
        </p>
      )}

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Forma de ver">
          {(
            [
              ['datas', 'Por data'],
              ['pessoas', 'Por pessoa'],
              ['tabela', 'Tabela'],
            ] as const
          ).map(([v, l]) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={view === v}
              onClick={() => setView(v)}
              className={clsx('chip', view === v && '!border-accent !bg-accent !text-on-accent')}
            >
              {l}
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-tinted btn-sm" onClick={() => setMenu('add')}>
          <CalendarPlus size={20} aria-hidden /> Nova data
        </button>
      </div>

      {view === 'pessoas' ? (
        <PersonBoard
          schedule={schedule}
          candidates={candidates}
          categories={categories}
          at={at}
          load={load}
          conflictOf={conflictOf}
          onPick={(personId, col) => setPersonDay({ personId, col })}
        />
      ) : view === 'datas' ? (
        <div className="space-y-4">
          {schedule.columns.map((col) => (
            <section key={col.id} className="card overflow-hidden">
              <button type="button" onClick={() => setEditingCol(col)} className="flex w-full items-center gap-2 border-b border-sep px-4 py-3 text-left">
                <span className="text-headline font-semibold">{col.endDate ? `Semana ${rangeLabel(col.date, col.endDate)}` : longDate(col.date)}</span>
                {col.note && <span className="chip !min-h-6 !text-caption">{col.note}</span>}
                <span className="flex-1" />
                <span className="text-footnote text-accent">Editar</span>
              </button>
              <div className="divide-y divide-sep">
                {schedule.rows.map((row) => {
                  const vals = at(row.id, col.id)
                  const hasConflict = vals.some((v) => v.personId && conflictOf(v.personId, col, row).length)
                  const missing = row.kind === 'person' && vals.length < row.qty
                  return (
                    <button
                      type="button"
                      key={row.id}
                      onClick={() => setEditing({ row, col })}
                      className="flex w-full items-center gap-3 px-4 py-2.5 text-left active:bg-surface-2"
                    >
                      <span className="h-7 w-1.5 shrink-0 rounded-full" style={{ background: row.color ?? 'var(--accent)' }} aria-hidden />
                      <span className="w-32 shrink-0 text-subhead text-fg-2">{row.label}</span>
                      <span className={clsx('min-w-0 flex-1 text-body', !vals.length && 'text-fg-3')}>
                        {vals.length ? vals.map(label).join(', ') : row.kind === 'text' ? 'Adicionar…' : 'Escalar…'}
                        {missing && vals.length > 0 && <span className="text-fg-3"> · falta {row.qty - vals.length}</span>}
                      </span>
                      {hasConflict && <AlertTriangle size={16} className="shrink-0 text-warning" aria-label="Conflito de horário" />}
                    </button>
                  )
                })}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-subhead">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 bg-surface px-3 py-2.5 text-left text-footnote text-fg-2">Função</th>
                {schedule.columns.map((col) => (
                  <th key={col.id} className="px-2 py-2 text-left">
                    <button type="button" onClick={() => setEditingCol(col)} className="rounded-full px-2 py-1 font-semibold tabular hover:bg-surface-2">
                      {columnTitle(col)}
                      {col.note && <span className="ml-1 text-caption font-medium text-accent">· {col.note}</span>}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {schedule.rows.map((row) => (
                <tr key={row.id} className="border-t border-sep">
                  <th scope="row" className="sticky left-0 z-10 bg-surface px-3 py-1.5 text-left font-medium">
                    <span className="flex items-center gap-2">
                      <span className="h-5 w-1.5 shrink-0 rounded-full" style={{ background: row.color ?? 'var(--accent)' }} aria-hidden />
                      {row.label}
                    </span>
                  </th>
                  {schedule.columns.map((col) => {
                    const vals = at(row.id, col.id)
                    const conflict = vals.some((v) => v.personId && conflictOf(v.personId, col, row).length)
                    return (
                      <td key={col.id} className="p-1 align-top">
                        <button
                          type="button"
                          onClick={() => setEditing({ row, col })}
                          className={clsx(
                            'min-h-10 w-full rounded-[var(--radius-xs)] px-2 py-1.5 text-left hover:bg-surface-2',
                            !vals.length && 'text-fg-3',
                            conflict && 'ring-1 ring-warning',
                          )}
                        >
                          {vals.length ? vals.map((v, i) => <span key={i} className="block">{label(v)}</span>) : '—'}
                        </button>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <NotesEditor initial={schedule.notes} onSave={(n) => run(() => setNotesAction(schedule.id, n))} pending={pending} />

      <form action={deleteScheduleAction.bind(null, schedule.id)} className="mt-8" onSubmit={(e) => !confirm('Excluir esta escala? Isso não pode ser desfeito.') && e.preventDefault()}>
        <button type="submit" className="btn btn-danger w-full">
          <Trash2 size={18} aria-hidden /> Excluir escala
        </button>
      </form>

      {/* ---- sheet: editar célula ---- */}
      {editing && (
        <CellSheet
          key={`${editing.row.id}-${editing.col.id}`}
          row={editing.row}
          col={editing.col}
          values={at(editing.row.id, editing.col.id)}
          candidates={candidates}
          load={load}
          conflictOf={(pid) => conflictOf(pid, editing.col, editing.row)}
          onClose={() => setEditing(null)}
          onSave={(vals) => save(editing.row, editing.col, vals)}
        />
      )}

      {/* ---- sheet: uma pessoa num dia (quadro "Por pessoa") ---- */}
      {personDay && (
        <PersonDaySheet
          person={people.get(personDay.personId)!}
          col={personDay.col}
          rows={schedule.rows.filter((r) => r.kind === 'person')}
          at={at}
          conflictOf={(row) => conflictOf(personDay.personId, personDay.col, row)}
          onClose={() => setPersonDay(null)}
          onPut={(row) => save(row, personDay.col, [...at(row.id, personDay.col.id), { personId: personDay.personId }])}
          onRemove={(row) => save(row, personDay.col, at(row.id, personDay.col.id).filter((c) => c.personId !== personDay.personId))}
        />
      )}

      {/* ---- sheet: editar data ---- */}
      {editingCol && (
        <Sheet open onOpenChange={(o) => !o && setEditingCol(null)} title={editingCol.endDate ? `Semana ${rangeLabel(editingCol.date, editingCol.endDate)}` : longDate(editingCol.date)}>
          <ColumnForm
            col={editingCol}
            onSave={(note) => {
              run(() => setColumnNoteAction(schedule.id, editingCol.id, note))
              setEditingCol(null)
            }}
            onRemove={() => {
              if (!confirm('Remover esta data e tudo que está nela?')) return
              run(() => removeColumnAction(schedule.id, editingCol.id))
              setEditingCol(null)
            }}
          />
        </Sheet>
      )}

      {menu === 'whatsapp' && (
        <Sheet open onOpenChange={(o) => !o && setMenu(null)} title="Texto para WhatsApp" description="Copie e cole no grupo do ministério.">
          <pre className="card mb-3 max-h-[50dvh] overflow-auto whitespace-pre-wrap p-4 font-sans text-subhead">{whatsapp}</pre>
          <div className="flex gap-2">
            <CopyButton text={whatsapp} label="Copiar texto" className="btn-filled flex-1 !min-h-11" />
            <a className="btn btn-tinted flex-1" href={`https://wa.me/?text=${encodeURIComponent(whatsapp)}`} target="_blank" rel="noopener noreferrer">
              Abrir WhatsApp
            </a>
          </div>
          <p className="mt-2 text-footnote text-fg-2">O texto reflete a última versão salva. Recarregue a página após editar.</p>
        </Sheet>
      )}

      {menu === 'add' && (
        <Sheet open onOpenChange={(o) => !o && setMenu(null)} title="Adicionar data">
          <AddColumnForm
            weeks={!!schedule.columns[0]?.endDate}
            onAdd={(date, end) => {
              run(() => addColumnAction(schedule.id, date, end))
              setMenu(null)
            }}
          />
        </Sheet>
      )}
    </div>
  )
}

/* ---------------------------------------------------------------- célula */
function CellSheet({
  row, col, values, candidates, load, conflictOf, onClose, onSave,
}: {
  row: RowDef
  col: Column
  values: Cell[]
  candidates: Candidate[]
  load: Map<string, number>
  conflictOf: (personId: string) => string[]
  onClose: () => void
  onSave: (v: Value[]) => void
}) {
  const [vals, setVals] = useState<Value[]>(values.map((v) => ({ personId: v.personId, text: v.text })))
  const [q, setQ] = useState('')
  const [guest, setGuest] = useState('')
  const title = `${row.label} · ${col.endDate ? rangeLabel(col.date, col.endDate) : longDate(col.date)}`

  if (row.kind === 'text') {
    const slots = Array.from({ length: row.qty }, (_, i) => vals[i]?.text ?? '')
    return (
      <Sheet open onOpenChange={(o) => !o && onClose()} title={title}>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            onSave(slots.map((_, i) => ({ text: String(new FormData(e.currentTarget).get(`t${i}`) ?? '') })))
            onClose()
          }}
        >
          {slots.map((v, i) => (
            <div key={i}>
              <label className="label" htmlFor={`t${i}`}>{row.qty > 1 ? `${i + 1}º` : row.label}</label>
              <input id={`t${i}`} name={`t${i}`} defaultValue={v} className="field" placeholder="Ex.: 107 - Ao pé da cruz" />
            </div>
          ))}
          <button type="submit" className="btn btn-filled w-full">
            <Check size={18} aria-hidden /> Salvar
          </button>
        </form>
      </Sheet>
    )
  }

  const selectedIds = new Set(vals.map((v) => v.personId).filter(Boolean))
  const full = vals.length >= row.qty
  const qualified = (c: Candidate) =>
    c.inMinistry && (!row.functionId || c.functionIds.includes(row.functionId)) && (!row.categoryId || c.categoryIds.includes(row.categoryId))
  const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const match = (c: Candidate) => !q || norm(c.name).includes(norm(q))
  const groups = [
    { title: 'Qualificados para esta função', list: candidates.filter((c) => qualified(c) && match(c)) },
    { title: 'Outros do ministério', list: candidates.filter((c) => c.inMinistry && !qualified(c) && match(c)) },
    { title: 'Demais pessoas', list: q ? candidates.filter((c) => !c.inMinistry && match(c)) : [] },
  ].filter((g) => g.list.length)

  const toggle = (id: string) => {
    if (selectedIds.has(id)) setVals(vals.filter((v) => v.personId !== id))
    else if (!full) setVals([...vals, { personId: id }])
    else if (row.qty === 1) setVals([{ personId: id }])
  }

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()} title={title} description={`${vals.length} de ${row.qty} ${row.qty > 1 ? 'pessoas' : 'pessoa'}`}>
      <div className="mb-3 flex min-h-11 flex-wrap gap-2">
        {vals.length === 0 && <span className="text-subhead text-fg-3">Ninguém escalado ainda.</span>}
        {vals.map((v, i) => (
          <button key={i} type="button" className="chip" aria-pressed="true" onClick={() => setVals(vals.filter((_, j) => j !== i))}>
            {v.personId ? candidates.find((c) => c.id === v.personId)?.name : `${v.text} (convidado)`}
            <X size={14} aria-label="Remover" />
          </button>
        ))}
      </div>

      <div className="relative mb-2">
        <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar pessoa" className="field !pl-10" aria-label="Buscar pessoa" />
      </div>

      {groups.map((g) => (
        <div key={g.title}>
          <h3 className="section-title !mx-1 !mt-3">{g.title}</h3>
          <div className="inset-group">
            {g.list.map((c) => {
              const sel = selectedIds.has(c.id)
              const conflicts = sel ? [] : conflictOf(c.id)
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggle(c.id)}
                  disabled={!sel && full && row.qty > 1}
                  className="flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left disabled:opacity-40"
                >
                  <UserRound size={18} className="shrink-0 text-fg-3" aria-hidden />
                  <span className="flex-1">
                    <span className="block text-body">{c.name}</span>
                    {conflicts.length > 0 && <span className="block text-footnote text-warning">Já escalado: {conflicts.join(', ')}</span>}
                  </span>
                  <span className="text-footnote text-fg-3 tabular">{load.get(c.id) ?? 0}× no mês</span>
                  <span className={clsx('grid size-6 place-items-center rounded-full border', sel ? 'border-accent bg-accent text-on-accent' : 'border-fg-3/40')}>
                    {sel && <Check size={14} />}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      ))}
      {groups.length === 0 && <p className="mt-3 text-subhead text-fg-2">Ninguém encontrado. Cadastre a pessoa em Pessoas e vincule ao ministério.</p>}

      {row.allowsGuests && (
        <div className="mt-4">
          <label className="label" htmlFor="guest">Convidado / nome livre</label>
          <div className="flex gap-2">
            <input id="guest" value={guest} onChange={(e) => setGuest(e.target.value)} className="field" placeholder="Ex.: Pastor, convidado da aula" />
            <button
              type="button"
              className="btn btn-tinted"
              disabled={!guest.trim() || full}
              onClick={() => {
                setVals([...vals, { text: guest.trim() }])
                setGuest('')
              }}
            >
              <Plus size={18} aria-label="Adicionar" />
            </button>
          </div>
        </div>
      )}

      <div className="sticky bottom-0 mt-5 flex gap-2 bg-transparent pb-1 pt-2">
        <button type="button" className="btn btn-tinted flex-1" onClick={onClose}>Cancelar</button>
        <button
          type="button"
          className="btn btn-filled flex-1"
          onClick={() => {
            onSave(vals)
            onClose()
          }}
        >
          <Check size={18} aria-hidden /> Salvar
        </button>
      </div>
    </Sheet>
  )
}

function ColumnForm({ col, onSave, onRemove }: { col: Column; onSave: (note: string) => void; onRemove: () => void }) {
  const [note, setNote] = useState(col.note ?? '')
  return (
    <div className="space-y-3">
      <div>
        <label className="label" htmlFor="note">Observação da data</label>
        <input id="note" value={note} onChange={(e) => setNote(e.target.value)} className="field" placeholder="Ex.: Ceia, Culto especial, Batismo" />
      </div>
      <button type="button" className="btn btn-filled w-full" onClick={() => onSave(note)}>
        <Check size={18} aria-hidden /> Salvar
      </button>
      <button type="button" className="btn btn-danger w-full" onClick={onRemove}>
        <Trash2 size={18} aria-hidden /> Remover data da escala
      </button>
    </div>
  )
}

function AddColumnForm({ weeks, onAdd }: { weeks: boolean; onAdd: (date: string, end?: string) => void }) {
  const [date, setDate] = useState('')
  return (
    <div className="space-y-3">
      <div>
        <label className="label" htmlFor="date">{weeks ? 'Início da semana' : 'Data'}</label>
        <input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="field" />
      </div>
      <button type="button" className="btn btn-filled w-full" disabled={!date} onClick={() => onAdd(date, weeks ? addDays(date, 6) : undefined)}>
        <Plus size={18} aria-hidden /> Adicionar
      </button>
    </div>
  )
}

function NotesEditor({ initial, onSave, pending }: { initial: string; onSave: (n: string) => void; pending: boolean }) {
  const [v, setV] = useState(initial)
  return (
    <div className="mt-6">
      <label className="section-title !mx-1 block" htmlFor="notes">Observações gerais da escala</label>
      <textarea id="notes" value={v} onChange={(e) => setV(e.target.value)} rows={3} className="field" placeholder="Ex.: ensaio no sábado às 16h" />
      <button type="button" className="btn btn-tinted btn-sm mt-2" disabled={pending || v === initial} onClick={() => onSave(v)}>
        Salvar observações
      </button>
    </div>
  )
}

/* ------------------------------------------------- quadro "Por pessoa" */
const short = (label: string) => label.split(' · ')[0]

function PersonBoard({
  schedule,
  candidates,
  categories,
  at,
  load,
  conflictOf,
  onPick,
}: {
  schedule: Schedule
  candidates: Candidate[]
  categories: { id: string; name: string }[]
  at: (rowId: string, colId: string) => Cell[]
  load: Map<string, number>
  conflictOf: (personId: string, col: Column, row: RowDef) => string[]
  onPick: (personId: string, col: Column) => void
}) {
  const [cat, setCat] = useState<string>('all')
  const [everyone, setEveryone] = useState(false)
  const rows = schedule.rows.filter((r) => r.kind === 'person' && (cat === 'all' || r.categoryId === cat))
  const assigned = new Set(rows.flatMap((r) => schedule.columns.flatMap((c) => at(r.id, c.id).map((x) => x.personId))).filter(Boolean) as string[])
  const people = candidates.filter((p) => assigned.has(p.id) || everyone || (p.inMinistry && (cat === 'all' || p.categoryIds.includes(cat))))
  const guests = (col: Column) => rows.flatMap((r) => at(r.id, col.id).filter((x) => !x.personId && x.text).map((x) => x.text!))
  const missing = schedule.columns
    .map((col) => {
      const gaps = rows.filter((r) => at(r.id, col.id).length < r.qty)
      const n = gaps.reduce((a, r) => a + r.qty - at(r.id, col.id).length, 0)
      return n ? { col, text: `${n === 1 ? 'falta 1' : `faltam ${n}`}: ${[...new Set(gaps.map((r) => short(r.label)))].join(', ')}` } : null
    })
    .filter((x) => x !== null)

  return (
    <div>
      {categories.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-2" aria-label="Sala ou equipe">
          <button type="button" className="chip" aria-pressed={cat === 'all'} onClick={() => setCat('all')}>
            Todas
          </button>
          {categories.map((c) => (
            <button key={c.id} type="button" className="chip" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>
              {c.name}
            </button>
          ))}
        </div>
      )}
      <div className="mb-3 inset-group">
        <Toggle
          checked={everyone}
          onChange={setEveryone}
          label="Mostrar todas as pessoas"
          hint="Também quem ainda não está vinculado a este ministério."
        />
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full border-collapse text-callout">
          <caption className="sr-only">Pessoas nas linhas e datas nas colunas. Toque numa célula para pôr ou tirar a pessoa daquela data.</caption>
          <thead>
            <tr>
              <th className="sticky left-0 z-10 bg-surface px-3 py-2 text-left text-subhead text-fg-2">Pessoa</th>
              {schedule.columns.map((col) => (
                <th key={col.id} className="px-1 py-2 text-center text-subhead font-bold tabular">
                  {columnTitle(col)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {people.length === 0 && (
              <tr>
                <td colSpan={schedule.columns.length + 1} className="p-4 text-fg-2">
                  Ninguém vinculado aqui ainda. Ligue “Mostrar todas as pessoas” acima ou vincule pessoas em Pessoas › (nome) › Ministérios.
                </td>
              </tr>
            )}
            {people.map((p) => (
              <tr key={p.id} className="border-t border-sep">
                <th scope="row" className="sticky left-0 z-10 min-w-36 bg-surface px-3 py-2 text-left">
                  <span className="block font-bold">{p.name}</span>
                  <span className="block text-footnote font-normal text-fg-2">{load.get(p.id) ?? 0} no mês</span>
                </th>
                {schedule.columns.map((col) => {
                  const mine = rows.filter((r) => at(r.id, col.id).some((x) => x.personId === p.id))
                  const conflict = mine.some((r) => conflictOf(p.id, col, r).length > 0)
                  return (
                    <td key={col.id} className="p-1 text-center align-middle">
                      <button
                        type="button"
                        onClick={() => onPick(p.id, col)}
                        aria-label={`${p.name}, ${columnTitle(col)}: ${mine.length ? mine.map((r) => r.label).join(', ') : 'livre'}${conflict ? ', com conflito de horário' : ''}`}
                        className={clsx(
                          'grid min-h-12 w-full min-w-14 place-items-center rounded-[var(--radius-xs)] border-2 px-1 py-1 text-subhead font-bold',
                          mine.length ? 'border-accent bg-accent-soft text-on-accent-soft' : 'border-transparent text-fg-3 hover:border-line',
                          conflict && '!border-warning',
                        )}
                      >
                        {mine.length ? (
                          <span className="flex items-center gap-1">
                            {conflict ? <AlertTriangle size={15} className="text-warning" aria-hidden /> : <Check size={15} strokeWidth={3} aria-hidden />}
                            {short(mine[0].label)}
                            {mine.length > 1 && ` +${mine.length - 1}`}
                          </span>
                        ) : (
                          <span aria-hidden>·</span>
                        )}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
            {schedule.columns.some((c) => guests(c).length) && (
              <tr className="border-t border-sep">
                <th scope="row" className="sticky left-0 z-10 bg-surface px-3 py-2 text-left font-bold">
                  Convidados
                </th>
                {schedule.columns.map((col) => (
                  <td key={col.id} className="p-1 text-center text-subhead">
                    {guests(col).join(', ') || <span className="text-fg-3" aria-hidden>·</span>}
                  </td>
                ))}
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {missing.length ? (
        <section className="card mt-3 p-4">
          <h3 className="text-headline font-bold">O que falta</h3>
          <ul className="mt-1 space-y-1 text-callout">
            {missing.map((m) => (
              <li key={m.col.id}>
                <strong className="tabular">{columnTitle(m.col)}</strong> · {m.text}
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="mt-3 text-callout font-bold text-success">Todas as vagas preenchidas 🙌</p>
      )}
    </div>
  )
}

function PersonDaySheet({
  person,
  col,
  rows,
  at,
  conflictOf,
  onClose,
  onPut,
  onRemove,
}: {
  person: Candidate
  col: Column
  rows: RowDef[]
  at: (rowId: string, colId: string) => Cell[]
  conflictOf: (row: RowDef) => string[]
  onClose: () => void
  onPut: (row: RowDef) => void
  onRemove: (row: RowDef) => void
}) {
  const mine = rows.filter((r) => at(r.id, col.id).some((x) => x.personId === person.id))
  const open = rows
    .filter((r) => !mine.includes(r) && at(r.id, col.id).length < r.qty)
    .sort((a, b) => Number(!!b.functionId && person.functionIds.includes(b.functionId)) - Number(!!a.functionId && person.functionIds.includes(a.functionId)))
  return (
    <Sheet open onOpenChange={(o) => !o && onClose()} title={person.name} description={col.endDate ? `Semana ${rangeLabel(col.date, col.endDate)}` : longDate(col.date)}>
      {mine.length > 0 && (
        <>
          <h3 className="mb-2 text-headline font-bold">Está escalado em</h3>
          <div className="mb-4 grid gap-2">
            {mine.map((r) => (
              <div key={r.id} className="card flex items-center gap-3 p-3">
                <span className="flex-1 text-body font-semibold">{r.label}</span>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => (onRemove(r), onClose())}>
                  <X size={18} aria-hidden /> Tirar
                </button>
              </div>
            ))}
          </div>
        </>
      )}
      <h3 className="mb-2 text-headline font-bold">{mine.length ? 'Pôr também em' : 'Pôr em'}</h3>
      {open.length === 0 ? (
        <p className="card p-3 text-callout text-fg-2">Não há vaga aberta neste dia. Para trocar alguém, use a visão “Por data”.</p>
      ) : (
        <div className="grid gap-2">
          {open.map((r) => {
            const qualified = !!r.functionId && person.functionIds.includes(r.functionId)
            const warn = conflictOf(r)
            return (
              <button key={r.id} type="button" className="card flex items-center gap-3 p-3 text-left active:bg-surface-2" onClick={() => (onPut(r), onClose())}>
                <Plus size={22} className="shrink-0 text-accent" aria-hidden />
                <span className="flex-1">
                  <span className="block text-body font-semibold">{r.label}</span>
                  <span className="block text-subhead text-fg-2">
                    {r.qty - at(r.id, col.id).length === 1 ? 'falta 1' : `faltam ${r.qty - at(r.id, col.id).length}`}
                    {qualified && ' · faz esta função'}
                  </span>
                  {warn.length > 0 && <span className="block text-subhead font-semibold text-warning">Atenção: também em {warn.join(', ')}</span>}
                </span>
              </button>
            )
          })}
        </div>
      )}
    </Sheet>
  )
}
