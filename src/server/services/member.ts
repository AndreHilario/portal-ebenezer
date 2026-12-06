import 'server-only'
import type { ID } from '../domain/types'
import { ctx, db, now } from './base'
import { getUiPrefs, setPrefsCookie, setThemeCookie } from '../context'
import type { ThemeMode } from '@/lib/appearance'
import type { PersonPreferences } from '../domain/types'

async function me() {
  const c = await ctx()
  if (c.actor?.kind !== 'person') throw new Error('Entre com sua conta de membro')
  return { c, personId: c.actor.person.id }
}

export async function notifyPeople(tenantId: ID, personIds: ID[], n: { title: string; body: string; href?: string }) {
  const createdAt = now().toISOString()
  for (const personId of personIds) await db().insert(tenantId, 'notifications', { personId, ...n, createdAt })
}

export async function myFavorites(): Promise<Set<string>> {
  const { c, personId } = await me()
  return new Set((await db().list(c.tenant.id, 'favorites', (f) => f.personId === personId)).map((f) => f.key))
}

export async function myReminderKeys(): Promise<Set<string>> {
  const { c, personId } = await me()
  return new Set((await db().list(c.tenant.id, 'reminderToggles', (f) => f.personId === personId)).map((f) => f.key))
}

export async function toggleFavorite(key: string): Promise<boolean> {
  const { c, personId } = await me()
  const existing = await db().find(c.tenant.id, 'favorites', (f) => f.personId === personId && f.key === key)
  if (existing) {
    await db().remove(c.tenant.id, 'favorites', existing.id)
    return false
  }
  await db().insert(c.tenant.id, 'favorites', { personId, key })
  return true
}

/**
 * Lembrete por item: todo item começa com lembrete LIGADO; um registro em
 * reminderToggles significa "desligado para este item". Retorna true se ficou desligado.
 * (Quando lembrar — 1 dia antes / horas antes — fica nas preferências da pessoa.)
 */
export async function toggleReminder(key: string): Promise<boolean> {
  const { c, personId } = await me()
  const existing = await db().find(c.tenant.id, 'reminderToggles', (f) => f.personId === personId && f.key === key)
  if (existing) {
    await db().remove(c.tenant.id, 'reminderToggles', existing.id)
    return false
  }
  await db().insert(c.tenant.id, 'reminderToggles', { personId, key })
  return true
}

export async function myNotifications() {
  const { c, personId } = await me()
  return (await db().list(c.tenant.id, 'notifications', (n) => n.personId === personId)).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  )
}

export async function unreadCount(): Promise<number> {
  const c = await ctx()
  if (c.actor?.kind !== 'person') return 0
  const id = c.actor.person.id
  return (await db().list(c.tenant.id, 'notifications', (n) => n.personId === id && !n.readAt)).length
}

export async function markAllRead() {
  const { c, personId } = await me()
  const list = await db().list(c.tenant.id, 'notifications', (n) => n.personId === personId && !n.readAt)
  const at = now().toISOString()
  for (const n of list) await db().update(c.tenant.id, 'notifications', n.id, { readAt: at })
}

export async function setReminderPrefs(prefs: { dayBefore: boolean; hoursBefore: boolean }) {
  const { c, personId } = await me()
  await db().update(c.tenant.id, 'people', personId, { reminders: prefs })
}

export async function updateMyPhone(phone: string) {
  const { c, personId } = await me()
  await db().update(c.tenant.id, 'people', personId, { phone: phone.trim() || undefined })
}

/**
 * Salva a aparência: sempre no navegador (cookie) e, se for um membro logado, também na conta.
 * O super admin (definido no .env) não tem cadastro, então fica só no navegador.
 */
export async function setAppearance(mode: ThemeMode) {
  await setThemeCookie(mode)
  const c = await ctx()
  if (c.actor?.kind === 'person') await db().update(c.tenant.id, 'people', c.actor.person.id, { appearance: mode })
}

/**
 * Salva tamanho do texto e opções de acessibilidade: no navegador (cookie) e, para membros, na conta.
 */
export async function setPreferences(patch: Partial<PersonPreferences>) {
  const next = { ...(await getUiPrefs()), ...patch }
  await setPrefsCookie(next)
  const c = await ctx()
  if (c.actor?.kind === 'person') await db().update(c.tenant.id, 'people', c.actor.person.id, { preferences: next })
  return next
}
