'use client'

import { useActionState } from 'react'
import { FieldError, FormMessage, SubmitButton } from '@/components/ui/Form'
import { createPersonAction, updatePersonAction } from '../actions'

type Initial = { id: string; name: string; email?: string; phone?: string; status: 'active' | 'inactive'; hasLogin: boolean }

export function PersonForm({ initial, canManage = true }: { initial?: Initial; canManage?: boolean }) {
  const [state, action] = useActionState(initial ? updatePersonAction.bind(null, initial.id) : createPersonAction, null)
  const disabled = !!initial && !canManage
  return (
    <form action={action} className="card space-y-3 p-4">
      <div>
        <label className="label" htmlFor="name">Nome</label>
        <input id="name" name="name" className="field" defaultValue={initial?.name} required disabled={disabled} placeholder="Ex.: Pr. Marcelo Milazzo" />
        <FieldError state={state} name="name" />
      </div>
      <div>
        <label className="label" htmlFor="email">E-mail (login)</label>
        <input id="email" name="email" type="email" className="field" defaultValue={initial?.email} disabled={disabled} />
        <FieldError state={state} name="email" />
      </div>
      <div>
        <label className="label" htmlFor="phone">WhatsApp</label>
        <input id="phone" name="phone" inputMode="tel" className="field" defaultValue={initial?.phone} disabled={disabled} />
      </div>
      {!disabled && (
        <div>
          <label className="label" htmlFor="password">{initial?.hasLogin ? 'Nova senha (deixe vazio para manter)' : 'Senha inicial (opcional)'}</label>
          <input id="password" name="password" type="password" autoComplete="new-password" className="field" minLength={8} />
          <FieldError state={state} name="password" />
        </div>
      )}
      {initial && !disabled && (
        <div>
          <label className="label" htmlFor="status">Situação</label>
          <select id="status" name="status" className="field" defaultValue={initial.status}>
            <option value="active">Ativa</option>
            <option value="inactive">Inativa (não acessa e não aparece para escalar)</option>
          </select>
        </div>
      )}
      <FormMessage state={state} />
      {!disabled && <SubmitButton className="w-full">{initial ? 'Salvar dados' : 'Cadastrar'}</SubmitButton>}
    </form>
  )
}
