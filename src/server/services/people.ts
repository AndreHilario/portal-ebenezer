import 'server-only'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { assertCan, can, ledMinistryIds } from '../domain/permissions'
import type { ID, Link, Person, Role } from '../domain/types'
import { hashPassword, newToken } from '../auth/crypto'
import { audit, ctx, db, now } from './base'

export const personInput = z.object({
  name: z.string().trim().min(2, 'Informe o nome'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('E-mail inválido')
    .optional()
    .or(z.literal('').transform(() => undefined)),
  phone: z.string().trim().max(30).optional(),
  password: z
    .string()
    .min(8, 'A senha precisa de 8+ caracteres')
    .optional()
    .or(z.literal('').transform(() => undefined)),
})

export type PersonView = Person & { roles: { role: Role; ministryId?: ID }[]; links: Link[] }

export async function listPeople(): Promise<PersonView[]> {
  const c = await ctx()
  assertCan(c.actor, 'people.view')
  const [people, roles, links] = await Promise.all([
    db().list(c.tenant.id, 'people'),
    db().list(c.tenant.id, 'roles'),
    db().list(c.tenant.id, 'links'),
  ])
  return people
    .map((p) => ({
      ...p,
      passwordHash: p.passwordHash ? 'set' : undefined,
      roles: roles.filter((r) => r.personId === p.id),
      links: links.filter((l) => l.personId === p.id),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
}

export async function getPerson(id: ID): Promise<PersonView | null> {
  const all = await listPeople()
  return all.find((p) => p.id === id) ?? null
}

async function assertEmailFree(tenantId: ID, email: string | undefined, exceptId?: ID) {
  if (!email) return
  const other = await db().findPersonByEmail(tenantId, email)
  if (other && other.id !== exceptId) throw new Error('Já existe uma pessoa com este e-mail.')
}

export async function createPerson(input: z.infer<typeof personInput>): Promise<Person> {
  const c = await ctx()
  // admin cria qualquer pessoa; líder cria pessoas para vincular à sua equipe
  if (!can(c.actor, 'people.manage') && ledMinistryIds(c.actor).length === 0) assertCan(c.actor, 'people.manage')
  await assertEmailFree(c.tenant.id, input.email)
  const p = await db().insert(c.tenant.id, 'people', {
    name: input.name,
    email: input.email,
    phone: input.phone || undefined,
    passwordHash: input.password ? hashPassword(input.password) : undefined,
    inviteToken: input.password ? undefined : newToken(),
    icsToken: randomUUID().replace(/-/g, ''),
    status: 'active',
    reminders: { dayBefore: true, hoursBefore: true },
    createdAt: now().toISOString(),
  })
  await audit(c, 'create', 'person', p.id)
  return p
}

export async function updatePerson(id: ID, input: z.infer<typeof personInput> & { status?: 'active' | 'inactive' }) {
  const c = await ctx()
  assertCan(c.actor, 'people.manage')
  await assertEmailFree(c.tenant.id, input.email, id)
  const patch: Partial<Person> = { name: input.name, email: input.email, phone: input.phone || undefined }
  if (input.password) {
    patch.passwordHash = hashPassword(input.password)
    patch.inviteToken = undefined
  }
  if (input.status) patch.status = input.status
  await db().update(c.tenant.id, 'people', id, patch)
  await audit(c, 'update', 'person', id)
}

/** Gera (ou renova) o link de convite para a pessoa criar a própria senha. */
export async function regenerateInvite(id: ID): Promise<string> {
  const c = await ctx()
  assertCan(c.actor, 'people.manage')
  const token = newToken()
  await db().update(c.tenant.id, 'people', id, { inviteToken: token })
  await audit(c, 'invite', 'person', id)
  return token
}

export async function setRoles(personId: ID, input: { admin: boolean; leaderOf: ID[] }) {
  const c = await ctx()
  assertCan(c.actor, 'roles.manage')
  await db().removeWhere(c.tenant.id, 'roles', (r) => r.personId === personId)
  if (input.admin) await db().insert(c.tenant.id, 'roles', { personId, role: 'church_admin' })
  for (const ministryId of input.leaderOf) await db().insert(c.tenant.id, 'roles', { personId, role: 'ministry_leader', ministryId })
  await audit(c, 'roles', 'person', personId)
}

/**
 * Substitui os vínculos da pessoa com um ministério.
 * entries: uma por categoria (ou sem categoria), com as funções.
 */
export async function setMinistryLinks(personId: ID, ministryId: ID, entries: { categoryId?: ID; functionIds: ID[] }[]) {
  const c = await ctx()
  assertCan(c.actor, 'people.link', { ministryId })
  await db().removeWhere(c.tenant.id, 'links', (l) => l.personId === personId && l.ministryId === ministryId)
  for (const e of entries) {
    if (!e.functionIds.length && !e.categoryId) continue
    await db().insert(c.tenant.id, 'links', { personId, ministryId, categoryId: e.categoryId, functionIds: e.functionIds })
  }
  await audit(c, 'links', 'person', personId)
}

export async function deletePerson(id: ID) {
  const c = await ctx()
  assertCan(c.actor, 'people.manage')
  const t = c.tenant.id
  // remove das escalas (vira célula vazia) e de todos os vínculos
  const schedules = await db().list(t, 'schedules', (s) => s.cells.some((x) => x.personId === id))
  for (const s of schedules) {
    await db().update(t, 'schedules', s.id, { cells: s.cells.filter((x) => x.personId !== id) })
  }
  for (const table of ['roles', 'links', 'favorites', 'reminderToggles', 'notifications'] as const) {
    await db().removeWhere(t, table, (r) => (r as { personId: ID }).personId === id)
  }
  await db().remove(t, 'people', id)
  await audit(c, 'delete', 'person', id)
}
