'use client'

import { useActionState } from 'react'
import { FieldError, FormMessage, SubmitButton } from '@/components/ui/Form'
import { saveMinistryAction } from '../actions'

type Initial = { id: string; name: string; description: string; color: string; columnMode: 'sundays' | 'weeks' }

export function MinistryForm({ initial }: { initial?: Initial }) {
  const [state, action] = useActionState(saveMinistryAction.bind(null, initial?.id ?? null), null)
  return (
    <form action={action} className="card space-y-3 p-4">
      <div className="grid grid-cols-[1fr_auto] gap-3">
        <div>
          <label className="label" htmlFor="name">Nome</label>
          <input id="name" name="name" className="field" defaultValue={initial?.name} required placeholder="Ex.: Culto Infantil" />
          <FieldError state={state} name="name" />
        </div>
        <div>
          <label className="label" htmlFor="color">Cor</label>
          <input id="color" name="color" type="color" defaultValue={initial?.color ?? '#3A6EA5'} className="h-11 w-14 cursor-pointer rounded-[var(--radius-sm)] bg-surface-2 p-1" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="description">Descrição</label>
        <input id="description" name="description" className="field" defaultValue={initial?.description} />
      </div>
      <div>
        <label className="label" htmlFor="columnMode">Formato da escala</label>
        <select id="columnMode" name="columnMode" className="field" defaultValue={initial?.columnMode ?? 'sundays'}>
          <option value="sundays">Por domingo</option>
          <option value="weeks">Por semana (domingo a sábado)</option>
        </select>
      </div>
      <FormMessage state={state} />
      <SubmitButton className="w-full">{initial ? 'Salvar' : 'Criar ministério'}</SubmitButton>
    </form>
  )
}
