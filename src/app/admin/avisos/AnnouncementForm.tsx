'use client'

import { useActionState } from 'react'
import { FieldError, FormMessage, SubmitButton } from '@/components/ui/Form'
import { saveAnnouncementAction } from '../actions'

export function AnnouncementForm({ audiences }: { audiences: { id: string; name: string }[] }) {
  const [state, action] = useActionState(saveAnnouncementAction.bind(null, null), null)
  if (!audiences.length) return <p className="card p-4 text-subhead text-fg-2">Você não tem permissão para enviar avisos.</p>
  return (
    <form action={action} className="card space-y-3 p-4">
      <div>
        <label className="label" htmlFor="title">Título</label>
        <input id="title" name="title" className="field" required />
        <FieldError state={state} name="title" />
      </div>
      <div>
        <label className="label" htmlFor="body">Mensagem</label>
        <textarea id="body" name="body" rows={4} className="field" required />
        <FieldError state={state} name="body" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="audience">Para</label>
          <select id="audience" name="audience" className="field">
            {audiences.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="expiresAt">Mostrar até</label>
          <input id="expiresAt" name="expiresAt" type="date" className="field" />
        </div>
      </div>
      <label className="flex items-center gap-2 text-subhead">
        <input type="checkbox" name="pinned" className="size-5 accent-[var(--accent)]" /> Fixar no topo
      </label>
      <label className="flex items-center gap-2 text-subhead">
        <input type="checkbox" name="isPublic" className="size-5 accent-[var(--accent)]" /> Mostrar também no site público
      </label>
      <FormMessage state={state} />
      <SubmitButton className="w-full" pendingText="Enviando…">Enviar aviso</SubmitButton>
    </form>
  )
}
