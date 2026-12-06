'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { endSession } from '@/server/context'
import { acceptInvite, login, loginAsPersona } from '@/server/services/auth'
import { fail, type ActionResult } from '@/server/services/base'
import { zodErrors } from '@/server/zod-errors'

export async function loginAction(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const email = String(form.get('email') ?? '')
  const password = String(form.get('password') ?? '')
  if (!email || !password) return fail('Informe e-mail e senha.')
  const who = await login(email, password)
  if (!who) return fail('E-mail ou senha incorretos.')
  redirect(who === 'superadmin' ? '/admin' : '/app')
}

export async function personaLoginAction(form: FormData) {
  const ok = await loginAsPersona(String(form.get('personId') ?? ''))
  redirect(ok ? '/app' : '/entrar')
}

export async function logoutAction() {
  await endSession()
  redirect('/')
}

const inviteSchema = z
  .object({
    token: z.string().min(10),
    email: z.string().trim().toLowerCase().email('E-mail inválido'),
    password: z.string().min(8, 'A senha precisa de 8+ caracteres'),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'As senhas não conferem' })

export async function acceptInviteAction(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  const parsed = inviteSchema.safeParse(Object.fromEntries(form))
  if (!parsed.success) return fail('Confira os campos.', zodErrors(parsed.error))
  try {
    await acceptInvite(parsed.data.token, parsed.data.email, parsed.data.password)
  } catch (e) {
    return fail((e as Error).message)
  }
  redirect('/app')
}
