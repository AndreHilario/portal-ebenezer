import 'server-only'
import { env } from '@/env'
import { hashPassword, safeEqual, verifyPassword } from '../auth/crypto'
import { getTenant, setPrefsCookie, setThemeCookie, startSession } from '../context'
import { db } from './base'
import type { PersonPreferences } from '../domain/types'
import { PERSONAS } from '@/mocks/personas'

/**
 * Login por e-mail + senha.
 * 1) Super admin definido no .env (SUPERADMIN_EMAIL / SUPERADMIN_PASSWORD).
 * 2) Pessoa cadastrada na igreja atual, com senha definida.
 */
export async function login(email: string, password: string): Promise<'superadmin' | 'person' | null> {
  const e = email.trim().toLowerCase()
  if (e === env.SUPERADMIN_EMAIL.toLowerCase() && safeEqual(password, env.SUPERADMIN_PASSWORD)) {
    await startSession({ kind: 'superadmin', email: env.SUPERADMIN_EMAIL })
    return 'superadmin'
  }
  const tenant = await getTenant()
  const person = await db().findPersonByEmail(tenant.id, e)
  if (!person || person.status !== 'active' || !verifyPassword(password, person.passwordHash)) return null
  await startSession({ kind: 'person', personId: person.id, tenantId: tenant.id })
  await applyAccountPrefs(person) // aparência e acessibilidade acompanham a conta
  return 'person'
}

export async function inviteInfo(token: string) {
  const tenant = await getTenant()
  const p = await db().findPersonByToken('invite', token)
  if (!p || p.tenantId !== tenant.id) return null
  return { name: p.name, email: p.email }
}

/** Aceita o convite: define e-mail (se faltar) e senha, e já entra. */
export async function acceptInvite(token: string, email: string, password: string) {
  const tenant = await getTenant()
  const p = await db().findPersonByToken('invite', token)
  if (!p || p.tenantId !== tenant.id) throw new Error('Convite inválido ou já utilizado.')
  const e = email.trim().toLowerCase()
  const other = await db().findPersonByEmail(tenant.id, e)
  if (other && other.id !== p.id) throw new Error('Este e-mail já está em uso por outra pessoa.')
  await db().update(tenant.id, 'people', p.id, { email: e, passwordHash: hashPassword(password), inviteToken: undefined })
  await startSession({ kind: 'person', personId: p.id, tenantId: tenant.id })
}

/** Personas de demonstração: só existem no modo mock. */
export function demoPersonas() {
  return env.DATA_SOURCE === 'mock' ? PERSONAS : []
}

/** Entrar como persona (modo mock): mesma sessão de um login normal, sem digitar senha. */
export async function loginAsPersona(personId: string): Promise<boolean> {
  if (env.DATA_SOURCE !== 'mock' || !PERSONAS.some((p) => p.personId === personId)) return false
  const tenant = await getTenant()
  const person = await db().get(tenant.id, 'people', personId)
  if (!person || person.status !== 'active') return false
  await startSession({ kind: 'person', personId: person.id, tenantId: tenant.id })
  await applyAccountPrefs(person)
  return true
}

async function applyAccountPrefs(person: { appearance?: 'light' | 'dark' | 'system'; preferences?: PersonPreferences }) {
  if (person.appearance) await setThemeCookie(person.appearance)
  if (person.preferences) await setPrefsCookie(person.preferences)
}
