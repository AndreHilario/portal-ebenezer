'use client'

import { useActionState } from 'react'
import { FormMessage, SubmitButton } from '@/components/ui/Form'
import { loginAction } from './actions'

export function LoginForm() {
  const [state, action] = useActionState(loginAction, null)
  return (
    <form action={action} className="card space-y-4 p-5">
      <div>
        <label className="label" htmlFor="email">E-mail</label>
        <input id="email" name="email" type="email" autoComplete="email" inputMode="email" className="field" required />
      </div>
      <div>
        <label className="label" htmlFor="password">Senha</label>
        <input id="password" name="password" type="password" autoComplete="current-password" className="field" required />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="w-full" pendingText="Entrando…">Entrar</SubmitButton>
    </form>
  )
}
