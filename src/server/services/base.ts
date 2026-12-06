import 'server-only'
import { container } from '../container'
import { getActor, getTenant } from '../context'
import { actorName, type Actor } from '../domain/permissions'
import type { Tenant } from '../domain/types'

export type Ctx = { tenant: Tenant; actor: Actor | null }

export async function ctx(): Promise<Ctx> {
  const [tenant, actor] = await Promise.all([getTenant(), getActor()])
  return { tenant, actor }
}

export const db = () => container().db
export const now = () => container().clock.now()

export async function audit(c: Ctx, action: string, entity: string, entityId: string) {
  await db().insert(c.tenant.id, 'audit', {
    actor: c.actor ? actorName(c.actor) : 'anônimo',
    action,
    entity,
    entityId,
    at: now().toISOString(),
  })
}

/** Resultado padrão de Server Actions (para useActionState). */
export type ActionResult = { ok: boolean; message?: string; errors?: Record<string, string> }

export const fail = (message: string, errors?: Record<string, string>): ActionResult => ({ ok: false, message, errors })
export const done = (message?: string): ActionResult => ({ ok: true, message })
