'use client'

import { useActionState, useState, useTransition } from 'react'
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { FormMessage, SubmitButton } from '@/components/ui/Form'
import type { Category, RowDef } from '@/server/domain/types'
import { PERIOD_LABEL } from '@/server/domain/schedule'
import type { ActionResult } from '@/server/services/base'
import {
  addCategoryAction, addFunctionAction, archiveCategoryAction, removeFunctionAction, saveTemplateAction, updateCategoryAction,
} from '../../actions'

/* ---------------- salas / equipes ---------------- */
export function CategoriesEditor({ ministryId, categories }: { ministryId: string; categories: Category[] }) {
  const [state, action] = useActionState(addCategoryAction.bind(null, ministryId), null)
  return (
    <div className="space-y-3">
      {categories.map((c) => (
        <CategoryItem key={c.id} ministryId={ministryId} c={c} />
      ))}
      <form action={action} className="card space-y-3 border border-dashed border-sep p-4">
        <p className="text-headline font-semibold">Nova sala / equipe</p>
        <CategoryFields />
        <FormMessage state={state} />
        <SubmitButton className="btn-sm">
          <Plus size={16} aria-hidden /> Adicionar
        </SubmitButton>
      </form>
      <p className="mx-4 text-footnote text-fg-2">
        Na EBD, cada sala vira uma linha na escala. Uma sala nova entra automaticamente nas próximas escalas criadas.
      </p>
    </div>
  )
}

function CategoryFields({ c }: { c?: Category }) {
  return (
    <>
      <div className="grid grid-cols-[1fr_6rem] gap-3">
        <div>
          <label className="label">Nome</label>
          <input name="name" className="field" defaultValue={c?.name} required placeholder="Ex.: Crianças" />
        </div>
        <div>
          <label className="label">Pessoas</label>
          <input name="capacity" type="number" min={0} max={50} className="field" defaultValue={c?.capacity} placeholder="3" />
        </div>
      </div>
      <div>
        <label className="label">Descrição</label>
        <input name="description" className="field" defaultValue={c?.description} />
      </div>
      <label className="flex items-center gap-2 text-subhead">
        <input type="checkbox" name="allowsGuests" defaultChecked={c?.allowsGuests} className="size-5 accent-[var(--accent)]" />
        Aceita convidados com aulas espontâneas
      </label>
    </>
  )
}

function CategoryItem({ ministryId, c }: { ministryId: string; c: Category }) {
  const [state, action] = useActionState(updateCategoryAction.bind(null, ministryId, c.id), null)
  const [open, setOpen] = useState(false)
  const [, start] = useTransition()
  return (
    <div className="card overflow-hidden">
      <button type="button" className="flex w-full items-center gap-3 px-4 py-3 text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="flex-1">
          <span className="block text-body font-medium">{c.name}</span>
          <span className="block text-footnote text-fg-2">{c.description}</span>
        </span>
        <span className="text-footnote text-accent">{open ? 'Fechar' : 'Editar'}</span>
      </button>
      {open && (
        <form action={action} className="space-y-3 border-t border-sep px-4 py-3">
          <CategoryFields c={c} />
          <FormMessage state={state} />
          <div className="flex gap-2">
            <SubmitButton className="btn-sm">Salvar</SubmitButton>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => confirm(`Arquivar "${c.name}"? Ela sai das próximas escalas.`) && start(() => archiveCategoryAction(ministryId, c.id))}
            >
              <Trash2 size={15} aria-hidden /> Arquivar
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

/* ---------------- funções ---------------- */
export function FunctionsEditor({ ministryId, functions }: { ministryId: string; functions: { id: string; name: string }[] }) {
  const [state, action] = useActionState(addFunctionAction.bind(null, ministryId), null)
  const [msg, setMsg] = useState<ActionResult | null>(null)
  const [, start] = useTransition()
  return (
    <div className="card p-4">
      <div className="flex flex-wrap gap-2">
        {functions.map((f) => (
          <span key={f.id} className="chip">
            {f.name}
            <button
              type="button"
              aria-label={`Remover ${f.name}`}
              className="text-fg-3"
              onClick={() => confirm(`Remover a função "${f.name}"?`) && start(async () => setMsg(await removeFunctionAction(ministryId, f.id)))}
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <form action={action} className="mt-3 flex gap-2">
        <input name="name" className="field" placeholder="Nova função (ex.: Auxiliar)" aria-label="Nova função" />
        <SubmitButton className="btn-sm shrink-0">
          <Plus size={16} aria-hidden />
        </SubmitButton>
      </form>
      <div className="mt-2">
        <FormMessage state={state} />
        <FormMessage state={msg} />
      </div>
    </div>
  )
}

/* ---------------- modelo de linhas ---------------- */
export function TemplateEditor({ ministryId, rows: initial, functions }: { ministryId: string; rows: RowDef[]; functions: { id: string; name: string }[] }) {
  const [rows, setRows] = useState<RowDef[]>(initial)
  const [msg, setMsg] = useState<ActionResult | null>(null)
  const [pending, start] = useTransition()
  const patch = (i: number, p: Partial<RowDef>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...p } : r)))
  const move = (i: number, d: -1 | 1) => {
    const j = i + d
    if (j < 0 || j >= rows.length) return
    const next = [...rows]
    ;[next[i], next[j]] = [next[j], next[i]]
    setRows(next)
  }

  return (
    <div className="space-y-2">
      {rows.map((r, i) => (
        <div key={r.id} className="card space-y-2 p-3">
          <div className="flex items-center gap-2">
            <input type="color" value={r.color ?? '#888888'} onChange={(e) => patch(i, { color: e.target.value })} className="h-9 w-9 shrink-0 cursor-pointer rounded-full bg-transparent" aria-label="Cor da linha" />
            <input value={r.label} onChange={(e) => patch(i, { label: e.target.value })} className="field !min-h-9 !py-1" aria-label="Rótulo" />
            <button type="button" onClick={() => move(i, -1)} className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-2" aria-label="Subir"><ArrowUp size={16} /></button>
            <button type="button" onClick={() => move(i, 1)} className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-2" aria-label="Descer"><ArrowDown size={16} /></button>
            <button type="button" onClick={() => setRows(rows.filter((_, j) => j !== i))} className="grid size-9 shrink-0 place-items-center rounded-full bg-danger/10 text-danger" aria-label="Remover linha"><Trash2 size={16} /></button>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <select value={r.kind} onChange={(e) => patch(i, { kind: e.target.value as RowDef['kind'] })} className="field !min-h-9 !py-1 text-subhead" aria-label="Tipo">
              <option value="person">Pessoas</option>
              <option value="text">Texto (repertório)</option>
            </select>
            <select value={r.period} onChange={(e) => patch(i, { period: e.target.value as RowDef['period'] })} className="field !min-h-9 !py-1 text-subhead" aria-label="Período">
              {Object.entries(PERIOD_LABEL).map(([k, l]) => (
                <option key={k} value={k}>{l}</option>
              ))}
            </select>
            <input type="number" min={1} max={10} value={r.qty} onChange={(e) => patch(i, { qty: Number(e.target.value) || 1 })} className="field !min-h-9 !py-1 text-subhead" aria-label="Quantidade" />
            {r.kind === 'person' ? (
              <select value={r.functionId ?? ''} onChange={(e) => patch(i, { functionId: e.target.value || undefined })} className="field !min-h-9 !py-1 text-subhead" aria-label="Função">
                <option value="">Função…</option>
                {functions.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            ) : (
              <span />
            )}
          </div>
          {r.kind === 'person' && (
            <label className="flex items-center gap-2 text-footnote text-fg-2">
              <input type="checkbox" checked={!!r.allowsGuests} onChange={(e) => patch(i, { allowsGuests: e.target.checked })} className="accent-[var(--accent)]" />
              Aceita nome livre / convidado
            </label>
          )}
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn btn-tinted btn-sm"
          onClick={() => setRows([...rows, { id: `r-${Date.now().toString(36)}`, label: 'Nova linha', kind: 'person', qty: 1, period: 'day', allowsGuests: true }])}
        >
          <Plus size={16} aria-hidden /> Linha
        </button>
        <button type="button" className="btn btn-filled btn-sm" disabled={pending} onClick={() => start(async () => setMsg(await saveTemplateAction(ministryId, rows)))}>
          Salvar modelo
        </button>
      </div>
      <FormMessage state={msg} />
      <p className="mx-1 text-footnote text-fg-2">O modelo define as linhas de cada nova escala. Escalas já criadas não mudam.</p>
    </div>
  )
}
