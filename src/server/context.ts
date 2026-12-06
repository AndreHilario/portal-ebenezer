import 'server-only'
import { cache } from 'react'
import { cookies, headers } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { env } from '@/env'
import { container } from './container'
import { sign, unsign } from './auth/crypto'
import { type Action, type Actor, type Scope, can } from './domain/permissions'
import type { Tenant } from './domain/types'
import { PREFS_COOKIE, THEME_COOKIE, THEME_COOKIE_MAX_AGE, decodePrefs, encodePrefs, resolveThemeMode, type ThemeMode } from '@/lib/appearance'
import type { PersonPreferences } from './domain/types'

export const SESSION_COOKIE = 'pe_session'
const MAX_AGE = 60 * 60 * 24 * 60 // 60 dias

type SessionPayload = { k: 'sa'; e: string; iat: number } | { k: 'p'; pid: string; tid: string; iat: number }

export const getTenant = cache(async (): Promise<Tenant> => {
  const h = await headers()
  const slug = h.get('x-tenant-slug') || env.DEFAULT_TENANT_SLUG
  const tenant = await container().db.tenants.bySlug(slug)
  if (!tenant) notFound()
  return tenant
})

export const getActor = cache(async (): Promise<Actor | null> => {
  const jar = await cookies()
  const s = unsign<SessionPayload>(jar.get(SESSION_COOKIE)?.value, env.SESSION_SECRET)
  if (!s) return null
  if (s.k === 'sa') {
    if (s.e.toLowerCase() !== env.SUPERADMIN_EMAIL.toLowerCase()) return null
    return { kind: 'superadmin', name: env.SUPERADMIN_NAME, email: env.SUPERADMIN_EMAIL }
  }
  const tenant = await getTenant()
  if (s.tid !== tenant.id) return null // sessão de outra igreja não vale aqui
  const { db } = container()
  const person = await db.get(tenant.id, 'people', s.pid)
  if (!person || person.status !== 'active') return null
  const roles = await db.list(tenant.id, 'roles', (r) => r.personId === person.id)
  return { kind: 'person', person, roles }
})

export async function startSession(payload: { kind: 'superadmin'; email: string } | { kind: 'person'; personId: string; tenantId: string }) {
  const jar = await cookies()
  const body: SessionPayload =
    payload.kind === 'superadmin'
      ? { k: 'sa', e: payload.email, iat: Date.now() }
      : { k: 'p', pid: payload.personId, tid: payload.tenantId, iat: Date.now() }
  jar.set(SESSION_COOKIE, sign(body, env.SESSION_SECRET), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MAX_AGE,
  })
}

export async function endSession() {
  const jar = await cookies()
  jar.delete(SESSION_COOKIE)
}

/** Exige login; redireciona para /entrar. */
export async function requireActor(): Promise<Actor> {
  const actor = await getActor()
  if (!actor) redirect('/entrar')
  return actor
}

/** Exige login de membro (pessoa cadastrada). O super admin vai para o admin. */
export async function requireMember() {
  const actor = await requireActor()
  if (actor.kind !== 'person') redirect('/admin')
  return actor
}

export async function requireCan(action: Action, scope?: Scope): Promise<Actor> {
  const actor = await requireActor()
  if (!can(actor, action, scope)) redirect('/app?erro=permissao')
  return actor
}

export function today(tenant: Tenant): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: tenant.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(container().clock.now())
}

export function currentMonth(tenant: Tenant): string {
  return today(tenant).slice(0, 7)
}

/** Aparência escolhida neste navegador (cookie), com padrão claro. */
export async function getThemeMode(): Promise<ThemeMode> {
  return resolveThemeMode((await cookies()).get(THEME_COOKIE)?.value)
}

export async function setThemeCookie(mode: ThemeMode) {
  const jar = await cookies()
  jar.set(THEME_COOKIE, mode, { path: '/', maxAge: THEME_COOKIE_MAX_AGE, sameSite: 'lax' })
}

/** Tamanho do texto e opções de acessibilidade deste navegador (cookie). */
export async function getUiPrefs(): Promise<PersonPreferences> {
  return decodePrefs((await cookies()).get(PREFS_COOKIE)?.value)
}

export async function setPrefsCookie(prefs: PersonPreferences) {
  const jar = await cookies()
  jar.set(PREFS_COOKIE, encodePrefs(prefs), { path: '/', maxAge: THEME_COOKIE_MAX_AGE, sameSite: 'lax' })
}
