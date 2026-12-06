'use client'

import { useActionState } from 'react'
import { FieldError, FormMessage, SubmitButton } from '@/components/ui/Form'
import { acceptInviteAction } from '@/app/entrar/actions'

export function InviteForm({ token, email }: { token: string; email: string }) {
  const [state, action] = useActionState(acceptInviteAction, null)
  return (
    <form action={action} className="card space-y-4 p-5">
      <input type="hidden" name="token" value={token} />
      <div>
        <label className="label" htmlFor="email">Seu e-mail</label>
        <input id="email" name="email" type="email" defaultValue={email} autoComplete="email" className="field" required />
        <FieldError state={state} name="email" />
      </div>
      <div>
        <label className="label" htmlFor="password">Crie uma senha</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} className="field" required />
        <FieldError state={state} name="password" />
      </div>
      <div>
        <label className="label" htmlFor="confirm">Confirme a senha</label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" className="field" required />
        <FieldError state={state} name="confirm" />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="w-full" pendingText="Criando…">Criar acesso</SubmitButton>
    </form>
  )
}
